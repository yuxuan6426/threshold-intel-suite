---
name: intel-synthesizer
description: "Pair live industry intelligence feeds with verified provincial statistical baselines and pre-bake grounded executive Q&A cards with dual-mode SSE fallback."
license: Apache-2.0
---

# Intel Synthesizer (`synthesize` Stage)

Stage 3 sub-skill of **Threshold Intelligence Suite (ASC v1.1)**. Bridges external real-time industry news with locally verified statistical panels to produce grounded executive intelligence.

## Capabilities

1. **Dual-Track Intelligence Pairing**: Fetches fresh regional and sector news via Bocha Web Search API (with local seed fallback on timeout or offline mode) and pairs each item with matching verified statistical evidence.
2. **Pre-Baked Executive Q&A Matrix**: Compiles 24 pre-verified Q&A analysis cards (`qa-presets.json`) linked directly to interactive chart panels, enabling instant, zero-hallucination responses on static hosting.
3. **Grounded Streaming Q&A Context**: Prepares curated, evidence-bounded context windows for local SSE LLM gateways with model allowlist enforcement and automatic preset fallback.
4. **No-Negative-Echo Editorial Discipline**: Enforces crisp, evidence-first executive writing free of unverified claims or defensive filler.

## Execution Entry

```bash
npm run pipeline -- synthesize           # Rebuild cards from local news seed
npm run pipeline -- synthesize --online  # Refresh live Bocha news + rebuild Q&A matrix
```
