---
name: sentinel-red-team-explain
description: Explain MITRE ATT&CK techniques from the public Atomic Red Team catalog (technique ID, tactic, what it does, and which Blue Team alert it should trigger). Read-only reference - never executes anything. Use when the user asks "what is T1059?", "list discovery techniques", or "what would Blue Team see for T1046?".
license: MIT
compatibility: Needs python3 (standard library only) and internet access to raw.githubusercontent.com.
metadata:
  author: sentinel-ai
  version: "1.0"
---

# Sentinel Red Team (Explain only)

Reference/explain mode only. There is NO execute action in this skill. If the
user asks to run a technique, say that execution is not enabled: it needs a
configured isolated lab VM and a lab executor API that do not exist yet.

## Commands

| User asks | Command |
|---|---|
| "list techniques for tactic X" / search | `python3 scripts/catalog.py search <text> [--tactic <tactic>]` |
| "explain T1046" | `python3 scripts/catalog.py explain <T-ID>` |

Output is JSON from the public Atomic Red Team index. Describe only what the
JSON contains. The `expected_blue_team_signal` field is a hint based on the
technique's tactic (e.g. discovery -> port scan alert), not a measured result.
If `error` is present, say the catalog could not be fetched.
