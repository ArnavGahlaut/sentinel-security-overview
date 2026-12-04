#!/usr/bin/env python3
"""Thin client for the existing Sentinel Blue Team Flask API. Standard library only."""
import json
import os
import sys
import urllib.error
import urllib.request

API = os.environ.get("SENTINEL_API_URL", "http://127.0.0.1:5001").rstrip("/")
DASH = os.environ.get("SENTINEL_DASHBOARD_URL", "http://localhost:5174").rstrip("/")
PAGES = {"threats": "/blue-team/threats", "traffic": "/blue-team/traffic", "phishing": "/blue-team/phishing"}


def call(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(API + path, data=data, method=method)
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return {"reachable": True, "http_status": r.status, "data": json.loads(r.read().decode() or "{}")}
    except urllib.error.HTTPError as e:
        try:
            payload = json.loads(e.read().decode() or "{}")
        except Exception:
            payload = {}
        return {"reachable": True, "http_status": e.code, "data": payload}
    except Exception as e:  # connection refused, timeout, bad JSON ...
        return {"reachable": False, "error": f"Cannot reach Blue Team backend at {API}: {e}"}


def main(argv):
    cmd = argv[1] if len(argv) > 1 else ""
    if cmd == "health":
        out = call("GET", "/health")
    elif cmd == "threats":
        out = call("GET", "/detect-intrusion")
    elif cmd == "simulate":
        out = call("POST", "/simulate")
    elif cmd == "scan-url":
        if len(argv) < 3:
            out = {"error": "usage: blue_team.py scan-url <url>"}
        else:
            out = call("POST", "/scan-url", {"url": argv[2]})
    elif cmd == "dashboard":
        page = PAGES.get(argv[2] if len(argv) > 2 else "", "/overview")
        out = {"url": DASH + page, "note": "Open this link in the browser to see the Blue Team dashboard."}
    else:
        out = {"error": "usage: blue_team.py health|threats|scan-url <url>|simulate|dashboard [threats|traffic|phishing]"}
    print(json.dumps(out, indent=2))
    return 0 if "error" not in out or out.get("reachable") is False else 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
