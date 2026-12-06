"""
T1040 Network Sniffing Attack + Wireshark Detection
Run: python network_sniffing_attack.py
"""

import sys
import os
import time
import threading
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'local-red-team'))

try:
    from scapy.all import sniff, IP, TCP, UDP, Ether
    from red_team_attacker import RedTeamAttacker
    SCAPY_AVAILABLE = True
except ImportError:
    SCAPY_AVAILABLE = False
    print("⚠️  Scapy not available - network sniffing requires Scapy")

def packet_handler(packet):
    """Called for each captured packet"""
    try:
        if IP in packet:
            src_ip = packet[IP].src
            dst_ip = packet[IP].dst
            proto = "Unknown"

            if TCP in packet:
                proto = f"TCP/{packet[TCP].dport}"
            elif UDP in packet:
                proto = f"UDP/{packet[UDP].dport}"
            elif packet[IP].proto == 1:
                proto = "ICMP"

            print(f"📡 Sniffed: {src_ip} → {dst_ip} [{proto}]")
    except:
        pass

def run_sniffing_attack(duration=15):
    """Run network sniffing attack"""
    print("\n" + "="*60)
    print("📡 T1040 Network Sniffing Attack")
    print("MITRE ATT&CK: T1040 - Network Sniffing")
    print("Blue Team should detect Wireshark-like packet capture")
    print("="*60)

    if not SCAPY_AVAILABLE:
        print("❌ Scapy not installed! Install with: pip install scapy")
        return

    print(f"⏰ Starting packet capture for {duration} seconds...")
    print("📊 Capturing traffic on all interfaces...")

    # Start sniffing in background thread
    capture_thread = threading.Thread(
        target=lambda: sniff(prn=packet_handler, timeout=duration, store=0)
    )
    capture_thread.start()

    # Simulate some network traffic while sniffing
    print("\n🔄 Generating network traffic to capture...")

    attacker = RedTeamAttacker(target_ip="127.0.0.1")

    # Generate traffic that will be captured
    attacks = [
        ("Port Scan", lambda: attacker.nmap_style_port_scan(port_range=(80, 85), delay=0.1)),
        ("Risky Probe", lambda: attacker.risky_port_probe(ports=[22, 23, 3389])),
        ("SYN Flood", lambda: attacker.syn_flood_attack(target_port=443, packet_count=10, delay=0.05))
    ]

    for attack_name, attack_func in attacks:
        print(f"\n🎯 {attack_name} attack (traffic being captured)...")
        try:
            result = attack_func()
            print(f"✅ {attack_name}: {result.get('scanned', result.get('packets_sent', 'done'))}")
        except Exception as e:
            print(f"❌ {attack_name} failed: {e}")
        time.sleep(3)

    # Wait for sniffing to complete
    capture_thread.join()

    print(f"\n✅ Sniffing attack complete!")
    print(f"📡 Captured traffic for {duration} seconds")
    print(f"🎯 Blue Team should detect this as:")
    print(f"   [ALERT][HIGH] Network sniffing detected - T1040 attack")
    print(f"   Source: Internal network")
    print(f"   Attack Type: Network Sniffing")
    print(f"   MITRE ID: T1040")

def combined_attack_sequence():
    """Run 20 different attacks with network sniffing"""
    print("""
    ╔══════════════════════════════════════════════════════════╗
    ║     SENTINEL AI - 20 Attack Sequence + Network Sniffing  ║
    ║     Includes Wireshark-like Packet Capture Detection     ║
    ╚══════════════════════════════════════════════════════════╝
    """)

    if not SCAPY_AVAILABLE:
        print("❌ Cannot run network sniffing without Scapy!")
        print("Install: pip install scapy")
        return

    attacks = [
        ("Port Scan Low", "port_scan", (20, 30)),
        ("Port Scan Mid", "port_scan", (31, 50)),
        ("Risky FTP", "risky_probe", [21]),
        ("Risky Telnet", "risky_probe", [23]),
        ("Risky RDP", "risky_probe", [3389]),
        ("SYN Flood HTTP", "syn_flood", (80, 30)),
        ("SYN Flood HTTPS", "syn_flood", (443, 25)),
        ("SYN Flood SSH", "syn_flood", (22, 20)),
        ("T1040 Network Sniffing", "sniffing", 15),
        ("Port Scan High", "port_scan", (51, 70)),
        ("Combined Web", "risky_probe", [80, 443, 8080]),
        ("Database Ports", "risky_probe", [3306, 5432, 1433]),
        ("SYN Flood SMTP", "syn_flood", (25, 15)),
        ("Remote Access", "risky_probe", [22, 23, 3389, 5900]),
        ("Port Scan Extended", "port_scan", (71, 100)),
        ("Risky VNC", "risky_probe", [5900]),
        ("SYN Flood DNS", "syn_flood", (53, 10)),
        ("Combined Attack", "full_chain", None),
        ("Network Sniffing 2", "sniffing", 10),
        ("Final Port Scan", "port_scan", (100, 120))
    ]

    attacker = RedTeamAttacker(target_ip="127.0.0.1")

    for i, (name, attack_type, params) in enumerate(attacks, 1):
        print(f"\n{'='*60}")
        print(f"🔴 Attack {i}/20: {name}")
        print(f"MITRE Technique: {attack_type}")
        print(f"{'='*60}")

        try:
            if attack_type == "port_scan":
                result = attacker.nmap_style_port_scan(
                    port_range=params, delay=0.05
                )
                print(f"✅ Scanned {result['scanned']} ports")
            elif attack_type == "risky_probe":
                result = attacker.risky_port_probe(ports=params)
                print(f"✅ Probed ports: {result['probed_ports']}")
            elif attack_type == "syn_flood":
                result = attacker.syn_flood_attack(
                    target_port=params[0],
                    packet_count=params[1],
                    delay=0.01
                )
                print(f"✅ Sent {result['packets_sent']} SYN packets")
            elif attack_type == "sniffing":
                print("📡 Starting network sniffing...")
                sniff_thread = threading.Thread(
                    target=lambda: sniff(
                        prn=lambda p: print(f"   📡 Packet: {p.summary()}") if random.random() < 0.1 else None,
                        timeout=params,
                        store=0
                    )
                )
                sniff_thread.start()
                print(f"✅ Network sniffing active for {params} seconds")
                time.sleep(params)
                sniff_thread.join()
            elif attack_type == "full_chain":
                result = attacker.full_attack_chain()
                print(f"✅ Full attack chain executed")
                print(f"   Scan: {result['scan']['scanned']} ports")
                print(f"   Flood: {result['flood']['packets_sent']} packets")
        except Exception as e:
            print(f"❌ Failed: {e}")

        time.sleep(1.5)

    print(f"\n{'#'*60}")
    print(f"🎯 20 ATTACKS COMPLETE!")
    print(f"{'#'*60}")
    print(f"Total Attacks: 20")
    print(f"Network Sniffing: 2 sessions (T1040)")
    print(f"Blue Team should detect:")
    print(f"   - Port scans (HIGH severity)")
    print(f"   - SYN floods (CRITICAL severity)")
    print(f"   - Network sniffing (CRITICAL severity)")
    print(f"   - Risky port access (MEDIUM severity)")
    print(f"{'#'*60}")
    print(f"\n🔧 Wireshark Detection:")
    print(f"   Blue Team's traffic_monitor.py should detect")
    print(f"   suspicious packet capture patterns!")
    print(f"   MITRE: T1040 - Network Sniffing")
    print(f"{'#'*60}")

if __name__ == "__main__":
    import random
    print("Network Sniffing Attack Script")
    print("Choose option:")
    print("1. T1040 Network Sniffing only")
    print("2. 20 Attacks including Network Sniffing")
    choice = input("Enter choice (1 or 2): ").strip()

    if choice == "1":
        run_sniffing_attack()
    elif choice == "2":
        combined_attack_sequence()
    else:
        print("Running default 20 attack sequence...")
        combined_attack_sequence()