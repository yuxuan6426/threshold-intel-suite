# Suite Pulse & Auto-Dream Contract (threshold-intel-suite)

Running `npm run pulse` (standalone or driven by Master Heartbeat) automatically:
1. Heals single-file forwarding `SKILL.md` stubs across Harnesses;
2. Prunes expired temporary files under `private/.intake/` and `out/.tmp/`;
3. Deduplicates `private/growth-inbox.json`, synthesizes structured patches for raw excerpts, and merges into `private/store.json` with `previousSnapshot` backups;
4. Runs `audit` gates and emits `private/pulse/latest-pulse.receipt.json`.
