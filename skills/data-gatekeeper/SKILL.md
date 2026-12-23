---
name: data-gatekeeper
description: "Audit open-data catalogs, filter truncated preview slices, asterisk-masked values, jurisdiction mismatches, permission conflicts, and personal-data fields before downstream modeling."
license: Apache-2.0
---

# Data Gatekeeper (`ingest` Stage)

This stage needs an authorized production project. See [separate prerequisites](../../references/en/workflow.md) or use the [standalone example](../../references/en/evidence.md).

Stage 1 sub-skill of **Threshold Intelligence Suite (ASC v1.1)**. Transforms raw, noisy open-data catalogs into a verified local vault without leaking source payloads outside the workstation.

## Capabilities

1. **Full Catalog Census**: Paginates open-data catalog endpoints, deduplicates table codes, and records cryptographic fetch receipts (`receipt.json`).
2. **Six-Stage Filtering Funnel**: Separates unconditional open tables, flags permission-conflict entries, and distinguishes complete-population tables (`dataCount <= previewLimit`) from truncated preview slices.
3. **Five Automated Trap Interceptors**:
   - Asterisk-masked numerical strings (e.g., `6**6`)
   - Jurisdiction / region title mismatches
   - Cumulative sign inversions
   - Empty or placeholder-only records
   - Metadata description year drift
4. **Personal-Data Boundary**: Excludes any table or column matching natural-person identifier rules before downstream analytics.

## Inputs & Outputs

| Direction | Artifact | Scope |
| --- | --- | --- |
| Input | Open-data catalog API / frozen local snapshot | Workstation-only |
| Output | Deduplicated catalog ledger, fetch receipt, filtered detail pool, trap-interception log | Local vault (`.local/` / `data/`) |

## Execution Entry

```bash
npm run pipeline -- ingest            # Offline verification against local vault
npm run pipeline -- ingest --online   # Probe upstream catalog & refresh required details
```
