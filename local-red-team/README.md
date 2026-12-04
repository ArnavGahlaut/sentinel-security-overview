# Sentinel Red Team — local laptop runner

Uses `RedTeamAttacker` from the user's existing GitHub repository, pinned to
revision `5a99b69b53d0b86c5906ec17e29a17fae4822942`. It is not a web executor.

## Confirmed scope

Only the owned target laptop **192.168.29.74** is allowed by `run_lab.py`.
Run on the other laptop, on the same private network. Do not run the original
`red_team_attacker.py` directly: its interactive entry point uses localhost and
includes unbounded-by-this-wrapper modes. The launcher exposes only the original
20–100 port scan or three-port probe, not SYN flood or full attack chain.

## Windows

Install Python 3 and Npcap (https://npcap.com/). Enable WinPcap-compatible mode
if your Scapy installation needs it. Extract this ZIP, open an Administrator
terminal in the extracted folder, and run:

```powershell
py -m pip install -r requirements.txt
py run_lab.py --target 192.168.29.74 --mode scan --authorized
```

## Linux

Extract the ZIP and open a terminal in the extracted folder:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
sudo .venv/bin/python run_lab.py --target 192.168.29.74 --mode scan --authorized
```

Use `--mode probe` for the original probe of ports 21, 23 and 3389.
Raw packet operations need appropriate system privileges. Corporate or shared
networks can prohibit scanning even when you own the target; use an isolated
test network and disconnect unrelated devices when possible.

## Actual results, not demo alerts

`red-team-result.json` contains the target, actual result, start/end UTC times,
and success/failure. A failed packet operation fails the run. No response is not
proof that a port is closed: it may be filtered or unreachable.

Keep Blue Team running on the target laptop with real traffic capture enabled.
Check the existing Threat Monitor separately for alerts. Detection is not
guaranteed: the GitHub Flask `/simulate` endpoint generates test traffic, and
`/detect-intrusion` must be wired to the actual captured traffic to report this
scan. This runner never invokes `/simulate` or fabricates detections.

Direct execution from the web dashboard is not connected: the existing Flask
API has no Red Team executor endpoint. This package does not add an endpoint or
send commands from a public web page into your LAN.