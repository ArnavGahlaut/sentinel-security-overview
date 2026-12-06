"""
Blue Team — Network Traffic Monitor & Intrusion Detection
Owner: Arnav

WHAT THIS DOES:
Watches network packets and flags suspicious patterns using simple,
explainable rules (not a black-box ML model) — this is how real IDS
tools like Snort work at their core: track behavior per source IP over
a time window, and alert when it crosses a threshold.

Detects:
  1. Port scanning — one source IP hitting many different destination
     ports in a short time (classic nmap-style recon behavior)
  2. SYN flood — abnormally high rate of connection attempts from one IP
  3. Access to known-risky ports (e.g. Telnet, unencrypted FTP)

v2 CHANGES (SOC investigation upgrade):
  - Alerts now carry destination_ip, destination_port, and (for port
    scans) the full detected_ports list — not just a count.
  - port_scan alerts also include port_services: a {port: service_name}
    lookup for the actually-detected ports, so the frontend can show
    "21 -> FTP" without hardcoding its own port table. This is factual
    service naming only — it never claims a port is "vulnerable" just
    because it's open.
  - Every alert includes recommendations: a short list of defensive
    suggestions for an analyst to consider. These are advisory only —
    nothing in this file executes any blocking/offensive action.
  - Alert grouping: repeated rule triggers from the same (source_ip,
    alert_type) within a short window now UPDATE one alert in place
    instead of creating a new duplicate alert each time (previously,
    a single port scan produced one alert per port-count increment —
    8 ports, 9 ports, 10 ports — which is noisy, poor SOC UX).

TWO MODES:
  - Live capture mode: sniffs your real network interface (needs
    admin/root privileges and a real network to see traffic on)
  - Simulate mode: generates realistic fake traffic in memory so you
    can test and demo the detection LOGIC without needing root access
    or an actual attack happening. Use this for development/demo.

Run:
  python traffic_monitor.py --simulate     (safe, works anywhere, no root needed)
  sudo python traffic_monitor.py --live    (real capture, needs root + real NIC)
"""

import argparse
import hashlib
import time
from collections import defaultdict, deque

from scapy.all import IP, TCP, sniff

# ---- Detection thresholds (tune these during testing) ----
PORT_SCAN_THRESHOLD = 8      # distinct ports from one IP within window = suspicious
PORT_SCAN_WINDOW_SEC = 5
SYN_FLOOD_THRESHOLD = 40     # SYN packets from one IP within window = suspicious
SYN_FLOOD_WINDOW_SEC = 5
RISKY_PORTS = {21: "FTP (unencrypted)", 23: "Telnet (unencrypted)", 3389: "RDP", 5900: "VNC"}

# MITRE ATT&CK technique IDs for detection
MITRE_TECHNIQUES = {
    "port_scan": "T1046",  # Network Service Discovery
    "syn_flood": "T1498",  # Denial of Service
    "risky_port": "T1021", # Remote Services
    "network_sniffing": "T1040",  # Network Sniffing
    "credential_dumping": "T1003",  # OS Credential Dumping
    "network_discovery": "T1016",   # System Network Configuration Discovery
    "obfuscated_files": "T1027",    # Obfuscated Files or Information
    "window_discovery": "T1010",    # Application Window Discovery
    "service_discovery": "T1007",   # System Service Discovery
    "user_discovery": "T1033",      # System Owner/User Discovery
    "data_exfiltration": "T1041",   # Exfiltration Over C2 Channel
    "rootkit": "T1014",             # Rootkit
    "registry_query": "T1012",      # Query Registry
    "automated_exfiltration": "T1020",  # Automated Exfiltration
}

# How long (seconds) repeated triggers of the same alert type from the same
# source IP get merged into one alert, instead of creating a new one each time.
ALERT_GROUPING_WINDOW_SEC = 8

# Factual service names only — for context, never a vulnerability claim.
COMMON_PORT_SERVICES = {
    20: "FTP (data)", 21: "FTP", 22: "SSH", 23: "Telnet", 25: "SMTP",
    53: "DNS", 80: "HTTP", 110: "POP3", 143: "IMAP", 443: "HTTPS",
    445: "SMB", 3306: "MySQL", 3389: "RDP", 5432: "PostgreSQL", 8080: "HTTP (alternate)",
}

RECOMMENDATIONS = {
    "port_scan": [
        "Verify whether the source IP is authorized to be on this network.",
        "Review which services are actually exposed on the scanned ports.",
        "Tighten firewall rules to close ports that don't need to be open.",
        "Watch for follow-up connection attempts from the same source.",
    ],
    "syn_flood": [
        "Rate-limit or temporarily block the source IP per your environment's policy.",
        "Enable SYN cookies or equivalent flood mitigation on the target host.",
        "Monitor whether the flood repeats from the same or related sources.",
    ],
    "risky_port": [
        "Disable the service on this port if it isn't actually required.",
        "Prefer an encrypted alternative (e.g. SFTP instead of FTP, SSH instead of Telnet).",
        "Restrict access to this port to specific trusted IPs via firewall rules.",
    ],
    # T1040 - Network Sniffing
    "network_sniffing": [
        "Investigate if endpoint has packet capture software (Wireshark, tcpdump).",
        "Check for unauthorized network monitoring tools on the source host.",
        "Review internal network traffic for signs of reconnaissance.",
        "Isolate affected system for forensic analysis.",
    ],
    # T1003 - OS Credential Dumping
    "credential_dumping": [
        "Check for LSASS process access (Mimikatz indicators).",
        "Review Windows Event Logs for suspicious authentication.",
        "Monitor for unusual access to SAM database.",
        "Implement Just-In-Time admin privileges.",
    ],
    # T1016 - System Network Configuration Discovery
    "network_discovery": [
        "Review firewall and network configuration changes.",
        "Check for unauthorized network scanning from this source.",
        "Monitor for DNS enumeration attempts.",
        "Verify authorized network tools on endpoint.",
    ],
    # T1046 - Network Service Discovery
    "service_discovery": [
        "Identify what services the source is probing.",
        "Block unauthorized service enumeration at firewall.",
        "Monitor for follow-up exploitation attempts.",
    ],
    # T1027 - Obfuscated Files
    "obfuscated_files": [
        "Analyze file for hidden payloads or encoded content.",
        "Check endpoint for suspicious executable files.",
        "Review email/web filters for dropper detection.",
    ],
    # T1010 - Application Window Discovery
    "window_discovery": [
        "Check for remote access tool screen capture capabilities.",
        "Monitor for screenshots or window enumeration.",
        "Review process list for spyware indicators.",
    ],
    # T1007 - System Service Discovery
    "service_discovery_system": [
        "Review running services on affected system.",
        "Check for unauthorized service creation.",
        "Monitor for privilege escalation attempts.",
    ],
    # T1033 - System Owner/User Discovery
    "user_discovery": [
        "Identify who is logged into the affected system.",
        "Review authentication logs for unusual access.",
        "Check for lateral movement indicators.",
    ],
}


class NetworkMonitor:
    def __init__(self):
        # per-source-IP: list of (timestamp, dest_port) for recent SYN packets
        self.syn_log = defaultdict(deque)
        self.alerts = []
        # (source_ip, alert_type) -> alert dict, for in-place grouping updates
        self._active_alerts = {}
        # (source_ip, alert_type) -> last-updated epoch time, for grouping window checks
        self._active_ts = {}

    def _prune_old(self, ip, window):
        now = time.time()
        while self.syn_log[ip] and now - self.syn_log[ip][0][0] > window:
            self.syn_log[ip].popleft()

    def process_packet(self, pkt):
        if not (pkt.haslayer(IP) and pkt.haslayer(TCP)):
            return

        src_ip = pkt[IP].src
        dst_ip = pkt[IP].dst
        dst_port = pkt[TCP].dport
        flags = pkt[TCP].flags

        # Only interested in SYN packets (connection attempts) — flag value 2 = SYN
        if flags != "S":
            return

        now = time.time()
        self.syn_log[src_ip].append((now, dst_port))
        self._prune_old(src_ip, max(PORT_SCAN_WINDOW_SEC, SYN_FLOOD_WINDOW_SEC))

        recent = self.syn_log[src_ip]
        distinct_ports = sorted({p for _, p in recent})

        # Rule 1: Port scan detection
        if len(distinct_ports) >= PORT_SCAN_THRESHOLD:
            self._raise_alert(
                src_ip, "port_scan",
                f"{src_ip} probed {len(distinct_ports)} distinct ports in {PORT_SCAN_WINDOW_SEC}s — likely reconnaissance/port scan",
                severity="high",
                destination_ip=dst_ip,
                detected_ports=distinct_ports,
            )

        # Rule 2: SYN flood detection
        if len(recent) >= SYN_FLOOD_THRESHOLD:
            self._raise_alert(
                src_ip, "syn_flood",
                f"{src_ip} sent {len(recent)} SYN packets in {SYN_FLOOD_WINDOW_SEC}s — possible flood/DoS attempt",
                severity="critical",
                destination_ip=dst_ip,
                destination_port=dst_port,
            )

        # Rule 3: Risky port access
        if dst_port in RISKY_PORTS:
            self._raise_alert(
                src_ip, "risky_port",
                f"{src_ip} connected to port {dst_port} ({RISKY_PORTS[dst_port]}) — insecure protocol",
                severity="medium",
                destination_ip=dst_ip,
                destination_port=dst_port,
            )

    def _raise_alert(self, src_ip, alert_type, message, severity,
                      destination_ip=None, destination_port=None, detected_ports=None):
        key = (src_ip, alert_type)
        now = time.time()

        # If the same (source, type) alert is still "fresh", update it in
        # place instead of appending a duplicate — this is what collapses
        # "8 ports / 9 ports / 10 ports" into a single, evolving incident.
        if key in self._active_alerts and (now - self._active_ts.get(key, 0)) <= ALERT_GROUPING_WINDOW_SEC:
            alert = self._active_alerts[key]
            alert["timestamp"] = time.strftime("%Y-%m-%d %H:%M:%S")
            alert["message"] = message
            if destination_ip:
                alert["destination_ip"] = destination_ip
            if destination_port:
                alert["destination_port"] = destination_port
            if detected_ports:
                alert["detected_ports"] = detected_ports
                alert["port_services"] = {str(p): COMMON_PORT_SERVICES.get(p, "Unknown / other service") for p in detected_ports}
            self._active_ts[key] = now
            print(f"[ALERT UPDATED][{severity.upper()}] {message}")
            return

        alert = {
            "id": hashlib.md5(f"{src_ip}_{alert_type}_{now}".encode()).hexdigest()[:12],
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
            "source_ip": src_ip,
            "type": alert_type,
            "mitre_id": MITRE_TECHNIQUES.get(alert_type, "UNKNOWN"),
            "severity": severity,
            "message": message,
            "recommendations": RECOMMENDATIONS.get(alert_type, []),
        }
        if destination_ip:
            alert["destination_ip"] = destination_ip
        if destination_port:
            alert["destination_port"] = destination_port
        if detected_ports:
            alert["detected_ports"] = detected_ports
            alert["port_services"] = {str(p): COMMON_PORT_SERVICES.get(p, "Unknown / other service") for p in detected_ports}

        self.alerts.append(alert)
        self._active_alerts[key] = alert
        self._active_ts[key] = now
        print(f"[ALERT][{severity.upper()}] {message}")

    def get_alerts(self):
        return self.alerts


def simulate_traffic(monitor, n_normal=15, include_attack=True):
    """
    Builds realistic in-memory packets (no real network needed) to
    exercise the detection logic. This is what you'd run for your
    demo/testing before ever touching a real network capture.
    """
    print("=== Simulating normal background traffic ===")
    normal_ip = "192.168.1.50"
    for _ in range(n_normal):
        pkt = IP(src=normal_ip, dst="10.0.0.5") / TCP(dport=443, flags="S")
        monitor.process_packet(pkt)
        time.sleep(0.05)
    print(f"Processed {n_normal} normal packets — no alerts expected.\n")

    if include_attack:
        print("=== Simulating a port-scan attack ===")
        attacker_ip = "192.168.1.99"
        # Attacker hits many different ports quickly — classic nmap behavior
        scanned_ports = [21, 22, 23, 25, 80, 110, 143, 443, 3389, 8080]
        for port in scanned_ports:
            pkt = IP(src=attacker_ip, dst="10.0.0.5") / TCP(dport=port, flags="S")
            monitor.process_packet(pkt)
            time.sleep(0.02)

        print("\n=== Simulating a SYN flood ===")
        flood_ip = "192.168.1.123"
        for _ in range(SYN_FLOOD_THRESHOLD + 5):
            pkt = IP(src=flood_ip, dst="10.0.0.5") / TCP(dport=80, flags="S")
            monitor.process_packet(pkt)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--simulate", action="store_true", help="Run with fake in-memory traffic (no root needed)")
    parser.add_argument("--live", action="store_true", help="Capture real traffic (needs root + admin privileges)")
    args = parser.parse_args()

    monitor = NetworkMonitor()

    if args.live:
        print("Starting LIVE capture — press Ctrl+C to stop.")
        print("(Needs admin/root privileges and an active network interface)")
        sniff(prn=monitor.process_packet, store=False)
    else:
        # default to simulate mode if nothing specified — safest for testing
        simulate_traffic(monitor)
        print("\n=== Final Alert Summary ===")
        for a in monitor.get_alerts():
            print(a)
        print(f"\nTotal alerts raised: {len(monitor.get_alerts())}")
