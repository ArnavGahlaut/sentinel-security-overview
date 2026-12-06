"""
NETWORK PACKET SNIFFER - Wireshark-style Live Capture
Owner: Arnav
Purpose: Real-time network traffic monitoring and analysis

FEATURES:
- Live packet capture
- Protocol analysis (TCP, UDP, ICMP)
- Traffic statistics
- Packet filtering
- Export to PCAP format
"""

import time
from datetime import datetime
from collections import defaultdict
from scapy.all import sniff, IP, TCP, UDP, ICMP, wrpcap
import threading


class NetworkSniffer:
    def __init__(self, interface=None):
        self.interface = interface
        self.packets = []
        self.statistics = {
            "total": 0,
            "tcp": 0,
            "udp": 0,
            "icmp": 0,
            "other": 0,
            "by_port": defaultdict(int),
            "by_ip": defaultdict(int),
        }
        self.is_capturing = False
        self.capture_thread = None

    def packet_callback(self, pkt):
        """Process each captured packet"""
        self.statistics["total"] += 1

        # Parse packet info
        packet_info = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S.%f")[:-3],
            "length": len(pkt),
        }

        if pkt.haslayer(IP):
            packet_info["src_ip"] = pkt[IP].src
            packet_info["dst_ip"] = pkt[IP].dst
            packet_info["protocol"] = pkt[IP].proto

            # Track IP statistics
            self.statistics["by_ip"][pkt[IP].src] += 1
            self.statistics["by_ip"][pkt[IP].dst] += 1

            # TCP packets
            if pkt.haslayer(TCP):
                self.statistics["tcp"] += 1
                packet_info["type"] = "TCP"
                packet_info["src_port"] = pkt[TCP].sport
                packet_info["dst_port"] = pkt[TCP].dport
                packet_info["flags"] = str(pkt[TCP].flags)

                # Track port statistics
                self.statistics["by_port"][pkt[TCP].dport] += 1

            # UDP packets
            elif pkt.haslayer(UDP):
                self.statistics["udp"] += 1
                packet_info["type"] = "UDP"
                packet_info["src_port"] = pkt[UDP].sport
                packet_info["dst_port"] = pkt[UDP].dport

                self.statistics["by_port"][pkt[UDP].dport] += 1

            # ICMP packets
            elif pkt.haslayer(ICMP):
                self.statistics["icmp"] += 1
                packet_info["type"] = "ICMP"
                packet_info["icmp_type"] = pkt[ICMP].type
                packet_info["icmp_code"] = pkt[ICMP].code
            else:
                self.statistics["other"] += 1
                packet_info["type"] = "OTHER"

        self.packets.append(packet_info)

        # Print live capture (like Wireshark)
        if self.statistics["total"] % 10 == 0:
            self.print_live_stats()

    def print_live_stats(self):
        """Print live capture statistics"""
        print(f"\r[LIVE] Packets: {self.statistics['total']} | "
              f"TCP: {self.statistics['tcp']} | "
              f"UDP: {self.statistics['udp']} | "
              f"ICMP: {self.statistics['icmp']}", end="")

    def start_capture(self, count=0, timeout=None, filter_expr=None):
        """
        Start packet capture
        count: Number of packets to capture (0 = infinite)
        timeout: Capture duration in seconds (None = until stopped)
        filter_expr: BPF filter (e.g., "tcp port 80")
        """
        print(f"\n{'='*60}")
        print(f"🔍 NETWORK SNIFFER: Starting Capture")
        print(f"{'='*60}")
        print(f"Interface: {self.interface or 'Default'}")
        print(f"Filter: {filter_expr or 'None (all packets)'}")
        print(f"Count: {count if count else 'Unlimited'}")
        print(f"Duration: {timeout}s" if timeout else "Duration: Until stopped")
        print(f"{'='*60}\n")

        self.is_capturing = True

        try:
            sniff(
                iface=self.interface,
                prn=self.packet_callback,
                count=count,
                timeout=timeout,
                filter=filter_expr,
                store=False,
            )
        except KeyboardInterrupt:
            print("\n\n[!] Capture interrupted by user")
        except Exception as e:
            print(f"\n\n[!] Capture error: {e}")
        finally:
            self.is_capturing = False
            self.print_final_report()

    def start_capture_async(self, count=0, timeout=None, filter_expr=None):
        """Start capture in background thread"""
        self.capture_thread = threading.Thread(
            target=self.start_capture,
            args=(count, timeout, filter_expr),
            daemon=True
        )
        self.capture_thread.start()
        return self.capture_thread

    def stop_capture(self):
        """Stop ongoing capture"""
        self.is_capturing = False
        if self.capture_thread:
            self.capture_thread.join(timeout=2)

    def print_final_report(self):
        """Print comprehensive capture report"""
        print(f"\n\n{'='*60}")
        print(f"📊 CAPTURE SUMMARY")
        print(f"{'='*60}")
        print(f"Total Packets: {self.statistics['total']}")
        print(f"  - TCP: {self.statistics['tcp']} ({self.statistics['tcp']/max(self.statistics['total'],1)*100:.1f}%)")
        print(f"  - UDP: {self.statistics['udp']} ({self.statistics['udp']/max(self.statistics['total'],1)*100:.1f}%)")
        print(f"  - ICMP: {self.statistics['icmp']} ({self.statistics['icmp']/max(self.statistics['total'],1)*100:.1f}%)")
        print(f"  - Other: {self.statistics['other']} ({self.statistics['other']/max(self.statistics['total'],1)*100:.1f}%)")

        # Top ports
        if self.statistics["by_port"]:
            print(f"\n🔌 TOP 10 DESTINATION PORTS:")
            top_ports = sorted(
                self.statistics["by_port"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:10]
            for port, count in top_ports:
                print(f"  Port {port}: {count} packets")

        # Top IPs
        if self.statistics["by_ip"]:
            print(f"\n🌐 TOP 10 IP ADDRESSES:")
            top_ips = sorted(
                self.statistics["by_ip"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:10]
            for ip, count in top_ips:
                print(f"  {ip}: {count} packets")

        print(f"{'='*60}\n")

    def export_pcap(self, filename="capture.pcap"):
        """Export captured packets to PCAP file"""
        if not self.packets:
            print("[!] No packets to export")
            return

        try:
            # Note: This exports packet_info dicts, not raw packets
            # For real PCAP export, store actual Scapy packet objects
            print(f"[+] Exporting {len(self.packets)} packets to {filename}")
            print(f"[!] Note: Export format is JSON-like, not binary PCAP")
            print(f"[!] For real PCAP, modify code to store raw packet objects")

            import json
            with open(filename + ".json", 'w') as f:
                json.dump(self.packets, f, indent=2)

            print(f"[+] Export complete: {filename}.json")

        except Exception as e:
            print(f"[!] Export failed: {e}")

    def get_statistics(self):
        """Return capture statistics"""
        return {
            "total": self.statistics["total"],
            "tcp": self.statistics["tcp"],
            "udp": self.statistics["udp"],
            "icmp": self.statistics["icmp"],
            "other": self.statistics["other"],
            "top_ports": dict(sorted(
                self.statistics["by_port"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:10]),
            "top_ips": dict(sorted(
                self.statistics["by_ip"].items(),
                key=lambda x: x[1],
                reverse=True
            )[:10]),
        }


if __name__ == "__main__":
    print("""
    ╔══════════════════════════════════════════════════════════╗
    ║     SENTINEL AI - NETWORK PACKET SNIFFER                 ║
    ║     Wireshark-style real-time traffic monitoring         ║
    ╚══════════════════════════════════════════════════════════╝
    """)

    print("\nCapture modes:")
    print("  1. Capture all traffic (10 seconds)")
    print("  2. Capture TCP only")
    print("  3. Capture specific port")
    print("  4. Capture 100 packets")

    choice = input("\nSelect mode (1-4): ").strip()

    sniffer = NetworkSniffer()

    if choice == "1":
        print("\n[+] Capturing all traffic for 10 seconds...")
        sniffer.start_capture(timeout=10)

    elif choice == "2":
        print("\n[+] Capturing TCP traffic for 10 seconds...")
        sniffer.start_capture(timeout=10, filter_expr="tcp")

    elif choice == "3":
        port = input("Enter port number: ").strip()
        print(f"\n[+] Capturing traffic on port {port} for 10 seconds...")
        sniffer.start_capture(timeout=10, filter_expr=f"port {port}")

    elif choice == "4":
        print("\n[+] Capturing 100 packets...")
        sniffer.start_capture(count=100)

    else:
        print("Invalid choice!")

    # Export option
    export = input("\nExport capture? (y/n): ").strip().lower()
    if export == "y":
        filename = input("Filename (default: capture): ").strip() or "capture"
        sniffer.export_pcap(filename)

    print("\n[+] Packet sniffer complete!")
