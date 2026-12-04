# Red Team laptop setup

- [x] Package the existing GitHub attacker with a bounded, authorized local runner.
- [x] Prefill the confirmed target and expose the runner download on Red Team.
- [x] Test target restrictions, runner failures, and the download flow.
- [ ] Verify actual packets and Blue Team detection on the user's laptops: blocked by lack of access to the user's private network and laptop capture setup.
- [ ] Direct dashboard execution: blocked by the absent Flask executor endpoint; existing-endpoints-only project rule prevents inventing one.