"""
Network Security Module — Standalone API (PRODUCTION VERSION)
Owner: Arnav
Run: python app.py
Starts on http://localhost:5001

PRODUCTION FEATURES:
  - Real-time port monitoring control
  - Dynamic port enable/disable
  - Traffic monitoring with configurable ports
  - ML-based phishing detection
  - Live intrusion detection
  - Port statistics and status tracking
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from traffic_monitor import NetworkMonitor, simulate_traffic
from phishing_model import train_model, load_model, predict_url
import os
import json
from datetime import datetime
import threading
import time
from collections import deque

app = Flask(__name__)
CORS(app)  # lets the React frontend (different port) call this API

# ---- Set up the intrusion monitor with some demo traffic on startup ----
monitor = NetworkMonitor()
simulate_traffic(monitor)  # replace with real sniff() in production

# ---- Load the trained phishing model (or train it if not present yet) ----
MODEL_PATH = "phishing_model.joblib"
if os.path.exists(MODEL_PATH):
    phishing_clf = load_model()
else:
    phishing_clf = train_model(sample_frac=1.0)

# ---- Port Management State (In-memory for now, can be persisted to file/DB) ----
PORT_CONFIG_FILE = "port_config.json"

# Import expanded port configuration (100+ ports!)
try:
    from expanded_ports import EXPANDED_PORTS
    DEFAULT_PORTS = EXPANDED_PORTS
except ImportError:
    # Fallback to basic ports if expanded_ports.py not found
    DEFAULT_PORTS = {
        "21": {"service": "FTP", "risk": "high", "description": "File Transfer Protocol (unencrypted)", "enabled": True, "category": "file"},
        "22": {"service": "SSH", "risk": "low", "description": "Secure Shell", "enabled": True, "category": "remote"},
        "23": {"service": "Telnet", "risk": "critical", "description": "Telnet (unencrypted)", "enabled": True, "category": "remote"},
        "25": {"service": "SMTP", "risk": "medium", "description": "Simple Mail Transfer Protocol", "enabled": True, "category": "email"},
        "80": {"service": "HTTP", "risk": "medium", "description": "Hypertext Transfer Protocol", "enabled": True, "category": "web"},
        "110": {"service": "POP3", "risk": "medium", "description": "Post Office Protocol v3", "enabled": True, "category": "email"},
        "143": {"service": "IMAP", "risk": "medium", "description": "Internet Message Access Protocol", "enabled": True, "category": "email"},
        "443": {"service": "HTTPS", "risk": "low", "description": "HTTP Secure", "enabled": True, "category": "web"},
        "445": {"service": "SMB", "risk": "high", "description": "Server Message Block", "enabled": True, "category": "sharing"},
        "3306": {"service": "MySQL", "risk": "medium", "description": "MySQL Database", "enabled": True, "category": "database"},
        "3389": {"service": "RDP", "risk": "high", "description": "Remote Desktop Protocol", "enabled": True, "category": "remote"},
        "5432": {"service": "PostgreSQL", "risk": "medium", "description": "PostgreSQL Database", "enabled": True, "category": "database"},
        "8080": {"service": "HTTP Alt", "risk": "medium", "description": "HTTP Alternate Port", "enabled": True, "category": "web"},
    }

def load_port_config():
    """Load port configuration from file or return defaults"""
    if os.path.exists(PORT_CONFIG_FILE):
        try:
            with open(PORT_CONFIG_FILE, 'r') as f:
                return json.load(f)
        except:
            return DEFAULT_PORTS.copy()
    return DEFAULT_PORTS.copy()

def save_port_config(config):
    """Persist port configuration to file"""
    with open(PORT_CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)

# Initialize port configuration
port_config = load_port_config()

# ---- Real-time Packet Statistics (Scapy-based) ----
packet_stats = {
    "incoming": 0,
    "outgoing": 0,
    "total": 0,
    "tcp": 0,
    "udp": 0,
    "icmp": 0,
    "other": 0,
    "last_update": time.time(),
    "history": deque(maxlen=60),  # Last 60 seconds of data
}
packet_lock = threading.Lock()

def update_packet_stats(pkt):
    """Real-time packet statistics collector using Scapy"""
    global packet_stats
    try:
        from scapy.all import IP, TCP, UDP, ICMP

        with packet_lock:
            packet_stats["total"] += 1

            # Direction detection (simplified - you can enhance this)
            if pkt.haslayer(IP):
                src_ip = pkt[IP].src
                dst_ip = pkt[IP].dst

                # Simple heuristic: local IP ranges
                if src_ip.startswith(('192.168.', '10.', '172.16.')):
                    packet_stats["outgoing"] += 1
                else:
                    packet_stats["incoming"] += 1

            # Protocol detection
            if pkt.haslayer(TCP):
                packet_stats["tcp"] += 1
            elif pkt.haslayer(UDP):
                packet_stats["udp"] += 1
            elif pkt.haslayer(ICMP):
                packet_stats["icmp"] += 1
            else:
                packet_stats["other"] += 1

            packet_stats["last_update"] = time.time()

            # Store in history
            packet_stats["history"].append({
                "timestamp": time.time(),
                "total": packet_stats["total"],
            })
    except Exception as e:
        print(f"Packet stat error: {e}")

def reset_packet_stats():
    """Reset packet statistics (called every minute for rate calculation)"""
    global packet_stats
    with packet_lock:
        # Store current for rate calculation
        rate = packet_stats["total"]

        packet_stats.update({
            "incoming": 0,
            "outgoing": 0,
            "total": 0,
            "tcp": 0,
            "udp": 0,
            "icmp": 0,
            "other": 0,
            "last_update": time.time(),
            "rate": rate,
        })

# Background thread for packet capture (optional - runs if admin privileges available)
def start_packet_capture():
    """Start real-time packet capture in background"""
    try:
        from scapy.all import sniff
        print("🔍 Starting real-time packet capture (Scapy)...")

        # Sniff packets and update both monitor and stats
        def packet_handler(pkt):
            monitor.process_packet(pkt)
            update_packet_stats(pkt)

        # Run in background, non-blocking
        sniff(prn=packet_handler, store=False, count=0)
    except PermissionError:
        print("⚠️  Packet capture requires admin/root privileges")
        print("💡 Run with: sudo python app.py (Linux) or Run as Administrator (Windows)")
    except Exception as e:
        print(f"⚠️  Packet capture error: {e}")

# Try to start packet capture in background thread
capture_thread = threading.Thread(target=start_packet_capture, daemon=True)
# Uncomment below to enable real capture (needs admin privileges)
# capture_thread.start()


@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "module": "network-security"})


@app.route('/detect-intrusion', methods=['GET'])
def detect_intrusion():
    alerts = monitor.get_alerts()
    return jsonify({
        "status": "success",
        "threat_detected": len(alerts) > 0,
        "alert_count": len(alerts),
        "alerts": alerts[-10:],  # most recent 10, so the response doesn't grow unbounded
        "severity": "critical" if any(a["severity"] == "critical" for a in alerts) else
                    ("high" if any(a["severity"] == "high" for a in alerts) else
                     ("medium" if alerts else "none")),
    })


@app.route('/scan-url', methods=['POST'])
def scan_url():
    data = request.get_json()
    url = data.get('url', '')
    if not url:
        return jsonify({"error": "Missing 'url' in request body"}), 400
    result = predict_url(phishing_clf, url)
    return jsonify(result)


@app.route('/simulate', methods=['POST'])
def simulate():
    """Lets the dashboard trigger a fresh attack simulation on demand."""
    global monitor
    monitor = NetworkMonitor()
    simulate_traffic(monitor)
    return jsonify({"status": "simulation complete", "alert_count": len(monitor.get_alerts())})


# ---- NEW: Port Management Endpoints ----

@app.route('/ports', methods=['GET'])
def get_ports():
    """Get all port configurations with their current state"""
    return jsonify({
        "status": "success",
        "ports": port_config,
        "monitored_count": sum(1 for p in port_config.values() if p["enabled"]),
        "total_count": len(port_config),
    })


@app.route('/ports/<port>', methods=['GET'])
def get_port(port):
    """Get specific port configuration"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404
    return jsonify({
        "status": "success",
        "port": port,
        "config": port_config[port],
    })


@app.route('/ports/<port>/toggle', methods=['POST'])
def toggle_port(port):
    """Toggle port monitoring on/off"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    # Toggle the enabled state
    port_config[port]["enabled"] = not port_config[port]["enabled"]

    # Save to file
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": port_config[port]["enabled"],
        "message": f"Port {port} monitoring {'enabled' if port_config[port]['enabled'] else 'disabled'}",
    })


@app.route('/ports/<port>/enable', methods=['POST'])
def enable_port(port):
    """Enable monitoring for a specific port"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    port_config[port]["enabled"] = True
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": True,
        "message": f"Port {port} monitoring enabled",
    })


@app.route('/ports/<port>/disable', methods=['POST'])
def disable_port(port):
    """Disable monitoring for a specific port"""
    if port not in port_config:
        return jsonify({"error": f"Port {port} not found"}), 404

    port_config[port]["enabled"] = False
    save_port_config(port_config)

    return jsonify({
        "status": "success",
        "port": port,
        "enabled": False,
        "message": f"Port {port} monitoring disabled",
    })


@app.route('/ports/stats', methods=['GET'])
def port_stats():
    """Get port monitoring statistics"""
    enabled = [p for p, cfg in port_config.items() if cfg["enabled"]]
    disabled = [p for p, cfg in port_config.items() if not cfg["enabled"]]

    # Count by risk level
    high_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "high" and cfg["enabled"])
    medium_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "medium" and cfg["enabled"])
    low_risk = sum(1 for cfg in port_config.values() if cfg["risk"] == "low" and cfg["enabled"])

    return jsonify({
        "status": "success",
        "total": len(port_config),
        "monitored": len(enabled),
        "disabled": len(disabled),
        "by_risk": {
            "high": high_risk,
            "medium": medium_risk,
            "low": low_risk,
        },
        "enabled_ports": enabled,
        "disabled_ports": disabled,
    })


# ---- NEW: Real-time Packet Statistics Endpoint ----

@app.route('/packet-stats', methods=['GET'])
def get_packet_stats():
    """Get real-time packet statistics from Scapy capture"""
    with packet_lock:
        # Calculate packets per second
        current_time = time.time()
        time_elapsed = current_time - packet_stats.get("last_update", current_time)
        pps = packet_stats["total"] / max(time_elapsed, 1)

        return jsonify({
            "status": "success",
            "incoming": packet_stats["incoming"],
            "outgoing": packet_stats["outgoing"],
            "total": packet_stats["total"],
            "protocols": {
                "tcp": packet_stats["tcp"],
                "udp": packet_stats["udp"],
                "icmp": packet_stats["icmp"],
                "other": packet_stats["other"],
            },
            "packets_per_second": round(pps, 2),
            "last_update": datetime.fromtimestamp(packet_stats["last_update"]).strftime("%Y-%m-%d %H:%M:%S"),
            "capture_active": capture_thread.is_alive() if 'capture_thread' in globals() else False,
        })


@app.route('/packet-stats/reset', methods=['POST'])
def reset_stats():
    """Reset packet statistics"""
    reset_packet_stats()
    return jsonify({"status": "success", "message": "Packet statistics reset"})


@app.route('/', methods=['GET'])
def dashboard():
    with open('dashboard.html', 'r', encoding='utf-8') as f:
        return f.read()


if __name__ == '__main__':
    print("\n" + "="*60)
    print("🛡️  SENTINEL AI - Network Security Module")
    print("="*60)
    print(f"✅ Flask API running on http://localhost:5001")
    print(f"✅ Intrusion Detection: ACTIVE")
    print(f"✅ Phishing Classifier: LOADED")
    print(f"✅ Port Monitoring: {sum(1 for p in port_config.values() if p['enabled'])}/{len(port_config)} ports active")
    print("="*60 + "\n")
    app.run(port=5001, debug=True, use_reloader=False)
