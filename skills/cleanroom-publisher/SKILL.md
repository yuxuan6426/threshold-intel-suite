---
name: cleanroom-publisher
description: "Compile multi-layout static digital newspapers, enforce mechanical number-traceability and zero-exfiltration cleanroom gates, and publish only on effective content changes."
license: Apache-2.0
---

# Cleanroom Publisher (`build-cleanroom` & `publish` Stage)

Stage 4 sub-skill of **Threshold Intelligence Suite (ASC v1.1)**. Compiles one verified dataset into three switchable web layouts, passes dual mechanical audits, and deploys cleanroom static artifacts.

## Capabilities

1. **One-Data, Three-Layout Compilation**:
   - **Deep Digital Newspaper** (default editorial front page, interactive charts, regional quick-lookup, Q&A drawer)
   - **1+11 Command Screen** (polar radar firewall theater, real-time interception ticker, `?screen=1` compact masthead)
   - **Paper Reading & Print Edition** (high-contrast white-paper typography, print-ready layout)
2. **Mechanical Number-Traceability Gate**: Scans every rendered number in HTML/JSON outputs against the verified empirical bundle, journal CSVs, and structural allowlist.
3. **Zero-Exfiltration Cleanroom Gate**: Enforces a strict static file whitelist and blocks raw tables (`*.csv`, `*.jsonl`), source scripts (`*.py`, `*.m`), bare catalog codes, download attributes, and API keys.
4. **Effective-Change Gate & Multi-Target Delivery**: Hashes semantic output (excluding build timestamps) and publishes only on real content changes to GitHub Pages, Tencent Cloud SCF/EdgeOne, or a local directory.

## Production entry

Start with `node scripts/pipeline.mjs status`. Review [the production workflow](../../references/en/workflow.md). With an authorized, separate project, `npm run cleanroom` prepares a local build. Online services and remote publication require the intended account and target.

- This stage publishes the separate reader. Its GitHub destination is always `gh-pages`. Preserve history and all unrelated assets. The 20-file manifest covers only the reader payload.
- Keep the published guide and citations aligned with the edition. Use the reader repository's edition check for coordinated changes.
- `--dry-run` exercises local production preparation. Check the live branch separately before publication. The Tencent target can deploy when EdgeOne is installed.
- Maintain the suite's own product in its separate [site branch](../../docs/ARCHITECTURE.md).
