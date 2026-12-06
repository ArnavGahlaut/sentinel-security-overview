"""
Test Red Team API - Trigger attacks manually
Run: python test_red_team.py
"""

import requests
import json
import time

RED_TEAM_API = "http://localhost:5002"

def test_port_scan():
    """Test port scanning attack"""
    print("\n" + "="*60)
    print("🔴 Testing Port Scan Attack")
    print("="*60)

    response = requests.post(
        f"{RED_TEAM_API}/scan",
        json={
            "target_ip": "127.0.0.1",
            "port_start": 20,
            "port_end": 100
        }
    )

    result = response.json()
    print(f"Status: {result.get('status')}")
    print(f"Mode: {result.get('mode')}")
    print(f"Scanned: {result['result']['scanned']} ports")
    print(f"Open: {len(result['result']['open_ports'])} ports")
    print(f"Open ports: {result['result']['open_ports']}")

    return result

def test_syn_flood():
    """Test SYN flood attack"""
    print("\n" + "="*60)
    print("🔴 Testing SYN Flood Attack")
    print("="*60)

    response = requests.post(
        f"{RED_TEAM_API}/flood",
        json={
            "target_ip": "127.0.0.1",
            "target_port": 80,
            "packet_count": 50
        }
    )

    result = response.json()
    print(f"Status: {result.get('status')}")
    print(f"Mode: {result.get('mode')}")
    print(f"Packets sent: {result['result']['packets_sent']}")
    print(f"Target port: {result['result']['target_port']}")

    return result

def test_risky_probe():
    """Test risky port probe"""
    print("\n" + "="*60)
    print("🔴 Testing Risky Port Probe")
    print("="*60)

    response = requests.post(
        f"{RED_TEAM_API}/probe",
        json={
            "target_ip": "127.0.0.1",
            "ports": [21, 23, 3389]
        }
    )

    result = response.json()
    print(f"Status: {result.get('status')}")
    print(f"Mode: {result.get('mode')}")
    print(f"Probed ports: {result['result']['probed_ports']}")

    return result

def test_full_attack_chain():
    """Test full attack chain"""
    print("\n" + "="*60)
    print("🔴 Testing Full Attack Chain")
    print("="*60)

    response = requests.post(
        f"{RED_TEAM_API}/attack-chain",
        json={
            "target_ip": "127.0.0.1"
        }
    )

    result = response.json()
    print(f"Status: {result.get('status')}")
    print(f"Mode: {result.get('mode')}")
    print(f"\nScan Results:")
    print(f"  - Scanned: {result['result']['scan']['scanned']} ports")
    print(f"  - Open: {len(result['result']['scan']['open_ports'])} ports")
    print(f"\nProbe Results:")
    print(f"  - Risky ports: {result['result']['probe']['probed_ports']}")
    print(f"\nFlood Results:")
    print(f"  - Packets sent: {result['result']['flood']['packets_sent']}")
    print(f"  - Target port: {result['result']['flood']['target_port']}")

    return result

def get_attack_history():
    """Get attack history"""
    print("\n" + "="*60)
    print("📊 Attack History")
    print("="*60)

    response = requests.get(f"{RED_TEAM_API}/history")
    result = response.json()

    print(f"Total attacks: {result['total_attacks']}")
    print("\nRecent attacks:")
    for attack in result['attacks'][-5:]:
        print(f"  [{attack['timestamp']}] {attack['type']} → {attack['target']}")

    return result

def check_blue_team_alerts():
    """Check if Blue Team detected the attacks"""
    print("\n" + "="*60)
    print("🛡️  Blue Team Detection Status")
    print("="*60)

    try:
        response = requests.get("http://localhost:5001/detect-intrusion")
        result = response.json()

        print(f"Threat detected: {result.get('threat_detected')}")
        print(f"Alert count: {result.get('alert_count')}")
        print(f"Severity: {result.get('severity')}")

        if result.get('alerts'):
            print(f"\nRecent alerts:")
            for alert in result['alerts'][-5:]:
                print(f"  [{alert['severity'].upper()}] {alert['type']} from {alert['source_ip']}")

        return result
    except Exception as e:
        print(f"❌ Blue Team not reachable: {e}")
        return None

if __name__ == "__main__":
    print("""
    ╔══════════════════════════════════════════════════════════╗
    ║     SENTINEL AI - Red Team Attack Tester                 ║
    ║     Testing Red Team API endpoints                       ║
    ╚══════════════════════════════════════════════════════════╝
    """)

    try:
        # Test individual attacks
        print("\n[1/5] Testing Port Scan...")
        test_port_scan()
        time.sleep(2)

        print("\n[2/5] Testing SYN Flood...")
        test_syn_flood()
        time.sleep(2)

        print("\n[3/5] Testing Risky Port Probe...")
        test_risky_probe()
        time.sleep(2)

        print("\n[4/5] Testing Full Attack Chain...")
        test_full_attack_chain()
        time.sleep(2)

        print("\n[5/5] Getting Attack History...")
        get_attack_history()

        # Check Blue Team detection
        time.sleep(2)
        check_blue_team_alerts()

        print("\n" + "="*60)
        print("✅ All tests completed!")
        print("="*60)
        print("\nNow check:")
        print("  - Dashboard: http://localhost:8080/overview")
        print("  - Blue Team Threats: http://localhost:8080/blue-team/threats")
        print("  - AI Assistant: http://localhost:8080/assistant")
        print("="*60 + "\n")

    except requests.exceptions.ConnectionError:
        print("\n❌ Error: Red Team API not running!")
        print("Start it with: python red_team_api.py")
    except Exception as e:
        print(f"\n❌ Error: {e}")
