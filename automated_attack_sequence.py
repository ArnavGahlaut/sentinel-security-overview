"""
Automated Red Team Attack Sequence - 15 Attacks
Run: python automated_attack_sequence.py
"""

import sys
import os
import time
from datetime import datetime

# Add local-red-team to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'local-red-team'))

try:
    from red_team_attacker import RedTeamAttacker
    SCAPY_AVAILABLE = True
except ImportError:
    SCAPY_AVAILABLE = False
    print("⚠️  Scapy not available - attacks will be simulated")

def print_banner():
    print("""
    ╔══════════════════════════════════════════════════════════╗
    ║     SENTINEL AI - Automated Attack Sequence              ║
    ║     15 Different Attacks Will Execute                    ║
    ╚══════════════════════════════════════════════════════════╝
    """)

def print_attack_header(num, name):
    print(f"\n{'='*60}")
    print(f"🔴 Attack {num}/15: {name}")
    print(f"Time: {datetime.now().strftime('%H:%M:%S')}")
    print(f"{'='*60}")

def run_attack_sequence():
    if not SCAPY_AVAILABLE:
        print("❌ Scapy not installed! Install with: pip install scapy")
        return

    print_banner()

    # Initialize attacker
    attacker = RedTeamAttacker(target_ip="127.0.0.1")

    # Attack 1: Port Scan (20-50)
    print_attack_header(1, "Port Scan - Low Range (20-50)")
    try:
        result = attacker.nmap_style_port_scan(port_range=(20, 50), delay=0.05)
        print(f"✅ Scanned {result['scanned']} ports, {len(result['open_ports'])} open")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 2: Port Scan (51-80)
    print_attack_header(2, "Port Scan - Mid Range (51-80)")
    try:
        result = attacker.nmap_style_port_scan(port_range=(51, 80), delay=0.05)
        print(f"✅ Scanned {result['scanned']} ports, {len(result['open_ports'])} open")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 3: Port Scan (81-100)
    print_attack_header(3, "Port Scan - High Range (81-100)")
    try:
        result = attacker.nmap_style_port_scan(port_range=(81, 100), delay=0.05)
        print(f"✅ Scanned {result['scanned']} ports, {len(result['open_ports'])} open")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 4: Risky Port Probe - FTP
    print_attack_header(4, "Risky Port Probe - FTP (21)")
    try:
        result = attacker.risky_port_probe(ports=[21])
        print(f"✅ Probed FTP port: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 5: Risky Port Probe - Telnet
    print_attack_header(5, "Risky Port Probe - Telnet (23)")
    try:
        result = attacker.risky_port_probe(ports=[23])
        print(f"✅ Probed Telnet port: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 6: Risky Port Probe - RDP
    print_attack_header(6, "Risky Port Probe - RDP (3389)")
    try:
        result = attacker.risky_port_probe(ports=[3389])
        print(f"✅ Probed RDP port: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 7: SYN Flood - Port 80
    print_attack_header(7, "SYN Flood Attack - HTTP (Port 80)")
    try:
        result = attacker.syn_flood_attack(target_port=80, packet_count=30, delay=0.01)
        print(f"✅ Sent {result['packets_sent']} SYN packets to port 80")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 8: SYN Flood - Port 443
    print_attack_header(8, "SYN Flood Attack - HTTPS (Port 443)")
    try:
        result = attacker.syn_flood_attack(target_port=443, packet_count=30, delay=0.01)
        print(f"✅ Sent {result['packets_sent']} SYN packets to port 443")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 9: SYN Flood - Port 22
    print_attack_header(9, "SYN Flood Attack - SSH (Port 22)")
    try:
        result = attacker.syn_flood_attack(target_port=22, packet_count=30, delay=0.01)
        print(f"✅ Sent {result['packets_sent']} SYN packets to port 22")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 10: Combined Probe - Web Ports
    print_attack_header(10, "Combined Probe - Web Services (80, 443, 8080)")
    try:
        result = attacker.risky_port_probe(ports=[80, 443, 8080])
        print(f"✅ Probed web ports: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 11: Combined Probe - Database Ports
    print_attack_header(11, "Combined Probe - Database Services (3306, 5432, 1433)")
    try:
        result = attacker.risky_port_probe(ports=[3306, 5432, 1433])
        print(f"✅ Probed database ports: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 12: Port Scan - Common Services (20-25)
    print_attack_header(12, "Targeted Scan - Common Services (20-25)")
    try:
        result = attacker.nmap_style_port_scan(port_range=(20, 25), delay=0.1)
        print(f"✅ Scanned {result['scanned']} ports, {len(result['open_ports'])} open")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 13: SYN Flood - Port 25 (SMTP)
    print_attack_header(13, "SYN Flood Attack - SMTP (Port 25)")
    try:
        result = attacker.syn_flood_attack(target_port=25, packet_count=20, delay=0.01)
        print(f"✅ Sent {result['packets_sent']} SYN packets to port 25")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 14: Combined Probe - Remote Access
    print_attack_header(14, "Combined Probe - Remote Access (22, 23, 3389, 5900)")
    try:
        result = attacker.risky_port_probe(ports=[22, 23, 3389, 5900])
        print(f"✅ Probed remote access ports: {result['probed_ports']}")
    except Exception as e:
        print(f"❌ Failed: {e}")
    time.sleep(2)

    # Attack 15: Full Attack Chain (Grand Finale)
    print_attack_header(15, "Full Attack Chain (Scan + Probe + Flood)")
    try:
        result = attacker.full_attack_chain()
        print(f"✅ Attack Chain Complete:")
        print(f"   - Scanned: {result['scan']['scanned']} ports")
        print(f"   - Open: {len(result['scan']['open_ports'])} ports")
        print(f"   - Probed: {len(result['probe']['probed_ports'])} risky ports")
        print(f"   - Flooded: {result['flood']['packets_sent']} packets")
    except Exception as e:
        print(f"❌ Failed: {e}")

    # Summary
    print(f"\n{'#'*60}")
    print(f"🔴 ATTACK SEQUENCE COMPLETE")
    print(f"{'#'*60}")
    print(f"Total Attacks: 15")
    print(f"Target: 127.0.0.1")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"\n📊 Attack Log:")
    for i, log in enumerate(attacker.get_attack_log()[-15:], 1):
        print(f"  {i}. [{log['timestamp']}] {log['attack_type']}")

    print(f"\n🛡️  Blue Team Detection:")
    print(f"   Check Dashboard: http://localhost:8080/blue-team/threats")
    print(f"   Blue Team should detect multiple alerts!")
    print(f"{'#'*60}\n")

if __name__ == "__main__":
    run_attack_sequence()
