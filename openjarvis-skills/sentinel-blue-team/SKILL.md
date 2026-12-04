---
name: sentinel-blue-team
description: Check live Sentinel AI Blue Team data - current threats/intrusion alerts, phishing URL scans, running the attack simulation, backend health, and opening the Blue Team dashboard. Use when the user asks "any threats right now?", "scan this URL", "run the simulation", or "show me the dashboard".
license: MIT
compatibility: Needs python3 (standard library only) and the Sentinel Flask Blue Team backend reachable (default http://127.0.0.1:5001).
metadata:
  author: sentinel-ai
  version: "1.0"
---

# Sentinel Blue Team

Wraps the four existing Flask endpoints. It never invents results: if the
backend is unreachable the script prints a JSON object with `"reachable": false`
and you must tell the user plainly that Blue Team is not reachable.

## Commands

Run from this skill's folder. Every command prints one JSON document.

| User asks | Command | Endpoint |
|---|---|---|
| "is Blue Team up?" | `python3 scripts/blue_team.py health` | `GET /health` |
| "any threats right now?" | `python3 scripts/blue_team.py threats` | `GET /detect-intrusion` |
| "scan this URL" | `python3 scripts/blue_team.py scan-url <url>` | `POST /scan-url` |
| "run the simulation" | `python3 scripts/blue_team.py simulate` | `POST /simulate` |
| "show me the dashboard" | `python3 scripts/blue_team.py dashboard [threats\|traffic\|phishing]` | none (returns a link) |

## How to answer

- Summarize ONLY fields present in the JSON (`threat_detected`, `alert_count`,
  `severity`, `alerts[].type/message/source_ip`, `is_phishing`, `risk_score`).
- If `reachable` is false, say the Blue Team backend can't be reached and show
  the `error` text. Do not guess alerts.
- `simulate` generates test alerts; after it, run `threats` and report them.
- For "show me details", run `dashboard` and give the user the returned `url`.

## Configuration (environment variables)

- `SENTINEL_API_URL` - Flask base URL (default `http://127.0.0.1:5001`)
- `SENTINEL_DASHBOARD_URL` - where the React dashboard runs (default `http://localhost:5174`)
