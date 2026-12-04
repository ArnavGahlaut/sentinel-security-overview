#!/usr/bin/env python3
"""Read-only Atomic Red Team catalog lookup. Nothing is executed."""
import csv
import io
import json
import sys
import urllib.request

BASE = "https://raw.githubusercontent.com/redcanaryco/atomic-red-team/master/atomics"
SIGNALS = {
    "discovery": "port_scan alert (scanning / enumeration of ports and services)",
    "initial-access": "risky_port alert if an exposed service is probed",
    "command-and-control": "unusual outbound traffic; risky_port alert",
    "impact": "syn_flood alert if it floods a service",
}


def fetch(url):
    with urllib.request.urlopen(url, timeout=15) as r:
        return r.read().decode()


def load():
    rows = list(csv.reader(io.StringIO(fetch(f"{BASE}/Indexes/Indexes-CSV/index.csv"))))
    out = {}
    for r in rows[1:]:
        if len(r) < 5:
            continue
        tactic, tid, name, num, test = r[0], r[1], r[2], r[3], r[4]
        t = out.setdefault(tid, {"id": tid, "name": name, "tactics": [], "tests": []})
        if tactic and tactic not in t["tactics"]:
            t["tactics"].append(tactic)
        if test:
            t["tests"].append({"number": num, "name": test})
    return out


def main(argv):
    try:
        cat = load()
    except Exception as e:
        print(json.dumps({"error": f"Could not fetch the Atomic Red Team catalog: {e}"}))
        return 1
    cmd = argv[1] if len(argv) > 1 else ""
    if cmd == "explain" and len(argv) > 2:
        t = cat.get(argv[2].upper())
        if not t:
            print(json.dumps({"error": f"{argv[2]} not found in catalog"}))
            return 1
        t["expected_blue_team_signal"] = [SIGNALS[x] for x in t["tactics"] if x in SIGNALS] or [
            "No specific Blue Team rule is known for this tactic"
        ]
        t["source"] = f"https://github.com/redcanaryco/atomic-red-team/blob/master/atomics/{t['id']}/{t['id']}.md"
        print(json.dumps(t, indent=2))
        return 0
    if cmd == "search":
        args = argv[2:]
        tactic = None
        if "--tactic" in args:
            i = args.index("--tactic")
            tactic = args[i + 1].lower() if i + 1 < len(args) else None
            args = args[:i] + args[i + 2:]
        q = " ".join(args).lower()
        hits = [
            {"id": t["id"], "name": t["name"], "tactics": t["tactics"]}
            for t in cat.values()
            if (not q or q in t["id"].lower() or q in t["name"].lower())
            and (not tactic or tactic in t["tactics"])
        ]
        print(json.dumps({"count": len(hits), "techniques": hits[:25]}, indent=2))
        return 0
    print(json.dumps({"error": "usage: catalog.py search <text> [--tactic X] | explain <T-ID>"}))
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
