import unittest
from types import SimpleNamespace
from unittest.mock import patch

from run_lab import AUTHORIZED_TARGET, execute, validate_target


class LabRunnerTests(unittest.TestCase):
    def test_confirmed_owned_laptop_is_allowed(self):
        self.assertEqual(validate_target("192.168.29.74"), "192.168.29.74")

    def test_other_targets_are_rejected(self):
        for target in ("192.168.29.75", "8.8.8.8", "127.0.0.1", "example.com"):
            with self.subTest(target=target), self.assertRaises(ValueError):
                validate_target(target)

    def test_scan_uses_original_attacker_and_bounded_ports(self):
        calls = []
        class Attacker:
            def __init__(self, target_ip):
                calls.append(target_ip)
            def nmap_style_port_scan(self, port_range, delay):
                calls.append((port_range, delay))
                return {"scanned": 81, "open_ports": [22], "closed": 80}
        module = SimpleNamespace(send=lambda *a, **kw: None, sr1=lambda *a, **kw: None, RedTeamAttacker=Attacker)
        self.assertEqual(execute(AUTHORIZED_TARGET, "scan", module)["open_ports"], [22])
        self.assertEqual(calls, ["192.168.29.74", ((20, 100), 0.1)])

    def test_original_swallowed_packet_error_still_fails(self):
        def fail(*args, **kwargs):
            raise PermissionError("raw socket permission denied")
        module = SimpleNamespace(send=fail, sr1=fail)
        class Attacker:
            def __init__(self, target_ip):
                self.target = target_ip
            def nmap_style_port_scan(self, **kwargs):
                try:
                    module.sr1(SimpleNamespace(dst=self.target))
                except PermissionError:
                    pass
                return {"scanned": 0}
        module.RedTeamAttacker = Attacker
        with self.assertRaisesRegex(RuntimeError, "no successful run claimed"):
            execute(AUTHORIZED_TARGET, "scan", module)
        self.assertIs(module.sr1, fail)

    def test_flood_mode_is_not_exposed(self):
        module = SimpleNamespace(send=lambda *a: None, sr1=lambda *a: None, RedTeamAttacker=lambda **kw: None)
        with self.assertRaisesRegex(ValueError, "flooding is not enabled"):
            execute(AUTHORIZED_TARGET, "syn-flood", module)


if __name__ == "__main__":
    unittest.main()