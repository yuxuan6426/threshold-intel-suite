---
name: multi-engine-modeler
description: "Orchestrate isolated MATLAB and Python cross-table econometric recomputation with SHA-256 baseline verification and structured journal bundle generation."
license: Apache-2.0
---

# Multi-Engine Modeler (`model` Stage)

This stage needs an authorized production project. See [separate prerequisites](../../references/en/workflow.md) or use the [standalone example](../../references/en/evidence.md).

Stage 2 sub-skill of **Threshold Intelligence Suite (ASC v1.1)**. Runs deterministic, cross-city econometric modeling across MATLAB and Python engines in isolated temporary workspaces.

## Capabilities

1. **Isolated MATLAB Batch Execution**: Copies verified input tables into a temporary sandbox, runs headless MATLAB batch recomputation, and compares output CSVs byte-for-byte (SHA-256) against checked-in baseline hashes.
2. **Python Cross-Table Panel Mining**: Harmonizes multi-city statistical schemas, enforces consistent unit tracks (e.g., per-meter vs. per-kilogram), and builds regional health and industry panels.
3. **Sub-Threshold Clue Segregation**: Routes high-signal but incomplete (preview-truncated) observations into a transparent sub-threshold clue pool instead of extrapolating missing rows.
4. **Data-Driven Narrative Binding**: Exports `issue_bundle.json` with structured chart series and data-derived narrative fields so downstream reports cannot drift from computed figures.

## Runtime Resolution

- **Python**: Probes workspace Conda environment → Miniconda → `PATH`.
- **MATLAB**: Probes `MATLAB_EXE` → standard installation path → `PATH`; gracefully reuses verified baseline CSVs when MATLAB is unavailable.

## Execution Entry

```bash
npm run pipeline -- model                # Python panel mining on verified baseline
npm run pipeline -- model --with-matlab  # Full isolated MATLAB + Python recomputation
```
