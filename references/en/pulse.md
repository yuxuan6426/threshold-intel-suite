# Workspace maintenance

`npm run pulse` writes local state. Use [the public case](evidence.md) for calculations and read [installation](../../INSTALL_PROMPT.md) before mounting any host.

1. Check all selected forwarding stubs. Empty slots and relocations of recognized stubs are supported. A custom install or extra file stops the mount.
2. Update the pointer. Even with `--skip-harnesses`, select a suitable pointer with `--pointer`.
3. Prune expired temporary files in `private/.intake/` and `out/.tmp/`. The default lifetime is seven days. Store permanent records elsewhere.
4. Consolidate the private inbox with snapshot history and check the variants. Inspect `private/pulse/latest-pulse.json`, `latest-pulse.receipt.json`, auditPassed and the exit code.
