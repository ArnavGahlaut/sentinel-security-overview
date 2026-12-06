"""
RED TEAM REST API - Flask Server
Owner: Arnav
Run: python red_team_api.py (requires admin/root privileges for packet operations)
Starts on http://localhost:5002

FEATURES:
- Port scanning endpoint
- SYN flood simulation
- Risky port probing
- Full attack chain execution
- Attack logs and status
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import threading
import time
from datetime import datetime
import sys
import os

# Add local-red-team to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'local-red-team'))

try:
    from red_team_attacker import RedTeamAttacker
    SCAPY_AVAILABLE = True
except ImportError:
    SCAPY_AVAILABLE = False
    print("⚠️  Scapy not available - Red Team will run in simulation mode")

app = Flask(__name__)
CORS(app)

# Global state
current_attacker = None
attack_running = False
attack_history = []
attack_lock = threading.Lock()


class SimulatedAttacker:
    """Fallback attacker when Scapy is not available"""
    def __init__(self, target_ip="127.0.0.1"):
        self.target_ip = target_ip
        self.attack_log = []

    def log_attack(self, attack_type, details):
        log_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "attack_type": attack_type,
            "target": self.target_ip,
            "details": details,
        }
        self.attack_log.append(log_entry)
        return log_entry

    def nmap_style_port_scan(self, port_range=(20, 100), delay=0.1):
        """Simulated port scan"""
        import random
        time.sleep(2)  # Simulate scanning time

        open_ports = random.sample(range(port_range[0], port_range[1] + 1),
                                   random.randint(5, 15))

        result = {
            "scanned": port_range[1] - port_range[0] + 1,
            "open_ports": open_ports,
            "closed": (port_range[1] - port_range[0] + 1) - len(open_ports),
        }

        self.log_attack("PORT_SCAN", f"Simulated scan of {result['scanned']} ports, {len(open_ports)} open")
        return result

    def syn_flood_attack(self, target_port=80, packet_count=50, delay=0.01):
        """Simulated SYN flood"""
        time.sleep(1)  # Simulate attack time

        result = {
            "packets_sent": packet_count,
            "target_port": target_port,
        }

        self.log_attack("SYN_FLOOD", f"Simulated {packet_count} SYN packets to port {target_port}")
        return result

    def risky_port_probe(self, ports=[21, 23, 3389]):
        """Simulated risky port probe"""
        time.sleep(1)

        result = {"probed_ports": ports}
        self.log_attack("RISKY_PORT_PROBE", f"Simulated probe of {len(ports)} risky ports: {ports}")
        return result

    def full_attack_chain(self):
        """Simulated full attack chain"""
        scan_result = self.nmap_style_port_scan(port_range=(20, 100), delay=0.05)
        time.sleep(0.5)

        probe_result = self.risky_port_probe()
        time.sleep(0.5)

        flood_result = self.syn_flood_attack(target_port=80, packet_count=50)

        return {
            "scan": scan_result,
            "probe": probe_result,
            "flood": flood_result,
            "total_attacks": len(self.attack_log),
        }

    def get_attack_log(self):
        return self.attack_log


class WiFiSimulatedAttacker:
    """WiFi attack simulator - no real Scapy needed"""
    def __init__(self, target_ssid="Sentinel_Network"):
        self.target_ssid = target_ssid
        self.attack_log = []

    def deauthentication_attack(self, packet_count=20):
        """Simulate deauth attack"""
        time.sleep(1)
        result = {
            "frames_sent": packet_count,
            "type": "deauthentication",
            "mitre_id": "T1547.009",
            "target_ssid": self.target_ssid,
        }
        self.attack_log.append(result)
        return result

    def wifi_sniffing(self, duration=10):
        """Simulate WiFi sniffing/packet capture"""
        time.sleep(duration / 2)  # Simulate sniffing
        result = {
            "duration_seconds": duration,
            "packets_captured": 500 + (duration * 10),
            "type": "wifi_sniffing",
            "mitre_id": "T1040",
            "interface": "monitor_mode",
        }
        self.attack_log.append(result)
        return result

    def evil_twin_attack(self, fake_ssid="Free_WiFi"):
        """Simulate evil twin / rogue AP"""
        time.sleep(1)
        result = {
            "fake_ssid": fake_ssid,
            "type": "evil_twin",
            "mitre_id": "T1563.002",
            "beacon_frames": 100,
            "status": "active",
        }
        self.attack_log.append(result)
        return result

    def probe_request_flood(self, packet_count=50):
        """Simulate probe request flood"""
        time.sleep(1)
        result = {
            "packets_sent": packet_count,
            "type": "probe_flood",
            "mitre_id": "T1592.002",
            "ssids_probed": ["HomeNetwork", "OfficeWiFi", "GuestNetwork"],
        }
        self.attack_log.append(result)
        return result

    def beacon_flood(self, ap_count=20):
        """Simulate beacon flood attack"""
        time.sleep(1)
        result = {
            "fake_aps": ap_count,
            "type": "beacon_flood",
            "mitre_id": "T1592",
            "frames_per_second": 100,
        }
        self.attack_log.append(result)
        return result

    def auth_dos_attack(self, packet_count=50):
        """Simulate WiFi authentication DoS"""
        time.sleep(1)
        result = {
            "auth_frames_sent": packet_count,
            "type": "auth_dos",
            "mitre_id": "T1498",
            "target": "AA:BB:CC:DD:EE:FF",
        }
        self.attack_log.append(result)
        return result


@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        "status": "ok",
        "module": "red-team-api",
        "scapy_available": SCAPY_AVAILABLE,
        "mode": "real" if SCAPY_AVAILABLE else "simulation"
    })


@app.route('/status', methods=['GET'])
def status():
    """Get current attack status"""
    with attack_lock:
        return jsonify({
            "status": "success",
            "attack_running": attack_running,
            "attack_count": len(attack_history),
            "latest_attacks": attack_history[-5:] if attack_history else [],
            "mode": "real" if SCAPY_AVAILABLE else "simulation"
        })


@app.route('/scan', methods=['POST'])
def port_scan():
    """Execute port scanning attack"""
    global current_attacker, attack_running

    data = request.get_json() or {}
    target_ip = data.get('target_ip', '127.0.0.1')
    port_start = data.get('port_start', 20)
    port_end = data.get('port_end', 100)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409

        attack_running = True

    try:
        # Initialize attacker
        if SCAPY_AVAILABLE:
            attacker = RedTeamAttacker(target_ip=target_ip)
        else:
            attacker = SimulatedAttacker(target_ip=target_ip)

        # Execute scan
        result = attacker.nmap_style_port_scan(port_range=(port_start, port_end), delay=0.1)

        # Log to history
        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "port_scan",
            "target": target_ip,
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "port_scan",
            "target": target_ip,
            "result": result,
            "mode": "real" if SCAPY_AVAILABLE else "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/flood', methods=['POST'])
def syn_flood():
    """Execute SYN flood attack"""
    global current_attacker, attack_running

    data = request.get_json() or {}
    target_ip = data.get('target_ip', '127.0.0.1')
    target_port = data.get('target_port', 80)
    packet_count = data.get('packet_count', 50)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409

        attack_running = True

    try:
        if SCAPY_AVAILABLE:
            attacker = RedTeamAttacker(target_ip=target_ip)
        else:
            attacker = SimulatedAttacker(target_ip=target_ip)

        result = attacker.syn_flood_attack(target_port=target_port, packet_count=packet_count, delay=0.01)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "syn_flood",
            "target": target_ip,
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "syn_flood",
            "target": target_ip,
            "result": result,
            "mode": "real" if SCAPY_AVAILABLE else "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/probe', methods=['POST'])
def risky_probe():
    """Execute risky port probing"""
    global current_attacker, attack_running

    data = request.get_json() or {}
    target_ip = data.get('target_ip', '127.0.0.1')
    ports = data.get('ports', [21, 23, 3389])

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409

        attack_running = True

    try:
        if SCAPY_AVAILABLE:
            attacker = RedTeamAttacker(target_ip=target_ip)
        else:
            attacker = SimulatedAttacker(target_ip=target_ip)

        result = attacker.risky_port_probe(ports=ports)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "risky_probe",
            "target": target_ip,
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "risky_probe",
            "target": target_ip,
            "result": result,
            "mode": "real" if SCAPY_AVAILABLE else "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/attack-chain', methods=['POST'])
def full_attack():
    """Execute full attack chain (scan -> probe -> flood)"""
    global current_attacker, attack_running

    data = request.get_json() or {}
    target_ip = data.get('target_ip', '127.0.0.1')

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409

        attack_running = True

    try:
        if SCAPY_AVAILABLE:
            attacker = RedTeamAttacker(target_ip=target_ip)
        else:
            attacker = SimulatedAttacker(target_ip=target_ip)

        result = attacker.full_attack_chain()

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "full_attack_chain",
            "target": target_ip,
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "full_attack_chain",
            "target": target_ip,
            "result": result,
            "mode": "real" if SCAPY_AVAILABLE else "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/history', methods=['GET'])
def get_history():
    """Get attack history"""
    return jsonify({
        "status": "success",
        "total_attacks": len(attack_history),
        "attacks": attack_history[-20:]  # Last 20 attacks
    })


@app.route('/clear-history', methods=['POST'])
def clear_history():
    """Clear attack history"""
    global attack_history
    attack_history = []
    return jsonify({
        "status": "success",
        "message": "Attack history cleared"
    })


@app.route('/wifi-deauth', methods=['POST'])
def wifi_deauth():
    """Execute WiFi deauthentication attack"""
    global attack_running

    data = request.get_json() or {}
    target_ssid = data.get('target_ssid', 'Sentinel_Network')
    packet_count = data.get('packet_count', 20)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker(target_ssid=target_ssid)
        result = attacker.deauthentication_attack(packet_count=packet_count)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "wifi_deauth",
            "target": target_ssid,
            "mitre_id": "T1547.009",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "wifi_deauth",
            "target": target_ssid,
            "mitre_id": "T1547.009",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/wifi-sniff', methods=['POST'])
def wifi_sniff():
    """Execute WiFi sniffing attack"""
    global attack_running

    data = request.get_json() or {}
    duration = data.get('duration', 10)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker()
        result = attacker.wifi_sniffing(duration=duration)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "wifi_sniffing",
            "target": "network_traffic",
            "mitre_id": "T1040",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "wifi_sniffing",
            "mitre_id": "T1040",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/wifi-evil-twin', methods=['POST'])
def wifi_evil_twin():
    """Execute Evil Twin / Rogue AP attack"""
    global attack_running

    data = request.get_json() or {}
    fake_ssid = data.get('fake_ssid', 'Free_WiFi_Hotspot')

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker()
        result = attacker.evil_twin_attack(fake_ssid=fake_ssid)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "evil_twin",
            "target": fake_ssid,
            "mitre_id": "T1563.002",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "evil_twin",
            "mitre_id": "T1563.002",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/wifi-probe-flood', methods=['POST'])
def wifi_probe_flood():
    """Execute WiFi probe request flood"""
    global attack_running

    data = request.get_json() or {}
    packet_count = data.get('packet_count', 50)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker()
        result = attacker.probe_request_flood(packet_count=packet_count)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "probe_flood",
            "target": "wireless_network",
            "mitre_id": "T1592.002",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "probe_flood",
            "mitre_id": "T1592.002",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/wifi-beacon-flood', methods=['POST'])
def wifi_beacon_flood():
    """Execute WiFi beacon flood attack"""
    global attack_running

    data = request.get_json() or {}
    ap_count = data.get('ap_count', 20)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker()
        result = attacker.beacon_flood(ap_count=ap_count)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "beacon_flood",
            "target": "wireless_spectrum",
            "mitre_id": "T1592",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "beacon_flood",
            "mitre_id": "T1592",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False


@app.route('/wifi-auth-dos', methods=['POST'])
def wifi_auth_dos():
    """Execute WiFi authentication DoS attack"""
    global attack_running

    data = request.get_json() or {}
    packet_count = data.get('packet_count', 50)

    with attack_lock:
        if attack_running:
            return jsonify({"error": "Another attack is already running"}), 409
        attack_running = True

    try:
        attacker = WiFiSimulatedAttacker()
        result = attacker.auth_dos_attack(packet_count=packet_count)

        attack_entry = {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "type": "auth_dos",
            "target": "AA:BB:CC:DD:EE:FF",
            "mitre_id": "T1498",
            "result": result
        }
        attack_history.append(attack_entry)

        return jsonify({
            "status": "success",
            "attack_type": "auth_dos",
            "mitre_id": "T1498",
            "result": result,
            "mode": "simulation"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "error": str(e)
        }), 500

    finally:
        with attack_lock:
            attack_running = False
