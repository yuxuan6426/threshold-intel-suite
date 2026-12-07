# Architecture & Cleanroom Security Blueprint

## 1. End-to-End Pipeline Architecture

Threshold Intelligence Suite separates **local heavy computation** from **public static publication** through a strict four-stage pipeline and dual mechanical audit gates.

```mermaid
flowchart LR
    subgraph Local["Local Workstation (Private Vault & Heavy Compute)"]
        A["Open-Data Catalog & Detail APIs"] --> B["Stage 1: data-gatekeeper<br/>6-Stage Funnel & 5 Trap Interceptors"]
        B --> C["Stage 2: multi-engine-modeler<br/>Isolated MATLAB + Python Panels"]
        C --> D["Stage 3: intel-synthesizer<br/>Bocha News + 24 Pre-Baked Q&A Cards"]
        D --> E["Stage 4: cleanroom-publisher<br/>3-Layout Static Compiler"]
    end

    subgraph Gates["Dual Mechanical Audit Gates"]
        E --> G1["Number Traceability Gate<br/>453 Rendered Figures Verified"]
        G1 --> G2["Zero-Exfiltration Gate<br/>20-File Static Whitelist"]
        G2 --> G3["Effective-Change Gate<br/>Semantic SHA-256 Diff"]
    end

    subgraph Public["Public Cleanroom Mirrors (Zero Raw Data)"]
        G3 -->|Changed| P1["GitHub Pages<br/>threshold-cockpit"]
        G3 -->|Changed| P2["Tencent Cloud<br/>SCF / EdgeOne / COS"]
        G3 -->|Unchanged| P3["No-Op Exit (0)"]
    end
```

## 2. Trust Boundaries

| Zone | Allowed Assets | Strictly Prohibited |
| --- | --- | --- |
| **Local Vault (`.local/`, `data/`)** | Raw catalog snapshots, detail JSON caches, MATLAB intermediate tables, `.env` API keys | Direct Git push to public repositories |
| **ASC Suite Microkernel (`src/kernel/`)** | Pure Node.js 22.13+ ESM modules, thin-link router, growth ledger, pulse self-healer, receipt signer | Third-party runtime npm dependencies |
| **Public Cleanroom (`threshold-cockpit`)** | 20 audited static web assets (HTML/CSS/JS/WOFF/JSON) + repo `README.md` & `LICENSE` | Raw CSV/JSONL tables, Python/MATLAB scripts, bare catalog table codes, API keys, `download` attributes |

## 3. ASC v1.1 Cross-Harness Thin-Link Design

Instead of copying full instruction manuals into each AI coding harness directory (which causes version drift), `npm run link-harnesses` mounts a single `<= 14`-line forwarding `SKILL.md` into:

- **Google Antigravity**: `~/.agents/skills/threshold-intel-suite/SKILL.md`
- **Codex**: `~/.codex/skills/threshold-intel-suite/SKILL.md`
- **Claude Code**: `~/.claude/skills/threshold-intel-suite/SKILL.md`

All authoritative specifications remain in `<SUITE_ROOT>/references/{zh-CN,en}/` and `<SUITE_ROOT>/AGENTS.md`. Running `npm run pulse` heals drifted symlinks/stubs, prunes stale caches, runs `npm run audit`, and consolidates `private/growth-inbox.json` into `private/store.json` with automatic `previousSnapshot` rollback protection.

## 4. Multi-Layout Compilation Contract

One verified empirical bundle (`cockpit-view.json` + `qa-presets.json` + `manifest.json`) compiles into three synchronized user-facing layouts with zero external CDN requests:

1. **Deep Digital Newspaper** (default): Editorial front page, interactive native SVG charts, regional quick-lookup matrix, four deep empirical reports, and expandable Q&A drawer.
2. **1+11 Command Screen**: Full-width polar radar firewall theater, real-time interception ticker, and `?screen=1` compact display masthead.
3. **Paper Reading & Print Edition**: High-contrast white-paper palette with print-optimized typography and self-hosted font subsets.
