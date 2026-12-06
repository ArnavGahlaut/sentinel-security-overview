#!/usr/bin/env python3
"""Bounded launcher for the original GitHub attacker; runs on your laptop only."""
import argparse
from datetime import datetime, timezone
import ipaddress
import json
from pathlib import Path
import sys

AUTHORIZED_TARGET = "127.0.0.1"  # localhost for testing
SOURCE_REVISION = "5a99b69b53d0b86c5906ec17e29a17fae4822942"


def validate_target(target):
    address = ipaddress.IPv4Address(target)
    allowed_ranges = ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    if not any(address in ipaddress.IPv4Network(network) for network in allowed_ranges):
        raise ValueError("Only RFC1918 private IPv4 targets are allowed.")
    if str(address) != AUTHORIZED_TARGET:
        raise ValueError("This runner is scoped only to the confirmed laptop: " + AUTHORIZED_TARGET)
    return str(address)


def execute(target, mode, module):
    """Wrap upstream packet functions so swallowed errors cannot look like success."""
    validate_target(target)
    original_send, original_sr1 = module.send, module.sr1
    errors = []
    sends = 0

    def checked_call(function, packet, *args, **kwargs):
        nonlocal sends
        try:
            if str(packet.dst) != target:
                raise ValueError("Packet outside authorized target.")
            sends += 1
            if sends > 162:
                raise ValueError("Packet budget exceeded.")
            return function(packet, *args, **kwargs)
        except Exception as error:
            errors.append(str(error))
            raise

    module.send = lambda packet, *args, **kwargs: checked_call(original_send, packet, *args, **kwargs)
    module.sr1 = lambda packet, *args, **kwargs: checked_call(original_sr1, packet, *args, **kwargs)
    try:
        attacker = module.RedTeamAttacker(target_ip=target)
        if mode == "scan":
            result = attacker.nmap_style_port_scan(port_range=(20, 100), delay=0.1)
        elif mode == "probe":
            result = attacker.risky_port_probe(ports=[21, 23, 3389])
        else:
            raise ValueError("Only scan or probe is supported; flooding is not enabled.")
        if errors:
            raise RuntimeError("Packet operations failed; no successful run claimed: " + errors[0])
        return result
    finally:
        module.send, module.sr1 = original_send, original_sr1


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", default=AUTHORIZED_TARGET)
    parser.add_argument("--mode", choices=("scan", "probe"), default="scan")
    parser.add_argument("--authorized", action="store_true", help="Confirm permission to test this laptop")
    parser.add_argument("--output", default="red-team-result.json")
    args = parser.parse_args(argv)
    if not args.authorized:
        parser.error("Pass --authorized only if you own or have permission to test the target.")
    report = {
        "target": args.target,
        "mode": args.mode,
        "started_at": datetime.now(timezone.utc).isoformat(),
        "source_revision": SOURCE_REVISION,
        "blue_team_detection": "not_verified",
    }
    exit_code = 1
    try:
        target = validate_target(args.target)
        import red_team_attacker
        report["result"] = execute(target, args.mode, red_team_attacker)
        report["status"] = "completed"
        report["note"] = "No response does not prove a port is closed; it may be filtered. Blue Team detection is not verified."
        exit_code = 0
    except Exception as error:
        report["status"] = "failed"
        report["error"] = str(error)
    report["finished_at"] = datetime.now(timezone.utc).isoformat()
    Path(args.output).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return exit_code


if __name__ == "__main__":
    sys.exit(main())