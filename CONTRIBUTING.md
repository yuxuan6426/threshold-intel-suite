# Contributing to Threshold Intelligence Suite

Thank you for your interest in contributing to **Threshold Intelligence Suite (ASC v1.1)**.

## Guidelines

1. **Zero External Dependencies in Kernel**: Keep `src/kernel/` and core CLI scripts strictly on Node.js `>=22.13.0` built-in ESM modules.
2. **Cleanroom & Privacy First**: Never commit raw government tables, personal identifiers, bare catalog codes from private datasets, or API keys (`.env`, `BOCHA_API_KEY`, `OPENDEV_API_KEY`).
3. **Thin-Link Compliance**: Keep `skills/threshold-intel-suite/SKILL.md` at `<=14` lines; place detailed specifications in `references/{zh-CN,en}/` or stage sub-skill files under `skills/<stage>/SKILL.md`.
4. **Verification Before PR**: Run the built-in suite checks before opening a pull request:

```bash
npm run audit
npm run acceptance
npm run build
```

## Pull Request Checklist

- [ ] Code and docs align with both `README.md` and `README.en.md` where applicable.
- [ ] No raw datasets, credentials, or workstation-specific absolute paths are introduced.
- [ ] `npm run audit` and `npm run acceptance` pass cleanly.
