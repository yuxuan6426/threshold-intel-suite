<div align="center">

![Threshold Intelligence Suite Banner](assets/banner-1920x640.png)

# Threshold Intelligence Suite

**Multi-Engine Intelligence Automation & Multi-Layout Digital Newspaper Compiler Agent Skills Suite for High-Noise Open Data**

[![Spec](https://img.shields.io/badge/Spec-ASC%20v1.1-0F172A?style=flat-square)](docs/ARCHITECTURE.md)
[![Runtime](https://img.shields.io/badge/Node.js-%3E%3D22.13%20%7C%20Zero%20Deps-10B981?style=flat-square)](package.json)
[![Harnesses](https://img.shields.io/badge/Harnesses-Antigravity%20%7C%20Codex%20%7C%20Claude%20Code-2563EB?style=flat-square)](INSTALL_PROMPT.md)
[![License](https://img.shields.io/badge/License-Apache%202.0-B0131B?style=flat-square)](LICENSE)
[![Live Showcase](https://img.shields.io/badge/Live%20Showcase-THE%20THRESHOLD%20Newspaper-111827?style=flat-square)](https://yuxuan6426.github.io/threshold-cockpit/)

[简体中文](README.md) · **English** · [Live Showcase](https://yuxuan6426.github.io/threshold-cockpit/) · [Cleanroom Mirror Repo](https://github.com/yuxuan6426/threshold-cockpit) · [Architecture Blueprint](docs/ARCHITECTURE.md)

</div>

---

## Overview

**Threshold Intelligence Suite** is a standalone, zero-dependency Agent Skills suite built on the **ASC v1.1** (Agent Skill Cell) specification. Designed for high-noise government and enterprise open-data portals, it packages **catalog gatekeeping → isolated MATLAB & Python econometric recomputation → live industry news synthesis & Q&A pre-baking → multi-layout static newspaper compilation & effective-change publishing** into one repeatable, cross-harness pipeline.

- **One Verified Dataset, Three Switchable Layouts**: Compiles a single audited empirical bundle into a **Deep Digital Newspaper** (default), a **1+11 Radar Command Screen**, and a **White-Paper Reading / Print Edition**, with zero external CDN requests.
- **Local Heavy Compute, Zero-Exfiltration Public Delivery**: Raw source tables, detail caches, econometric scripts, and API keys never leave the local workstation. Every build passes **mechanical number-traceability verification** and a **strict cleanroom file whitelist** before publishing only on semantic content changes.
- **Cross-Harness Thin-Links & Self-Healing Pulse**: `npm run link-harnesses` mounts `<=14`-line forwarding `SKILL.md` stubs into Google Antigravity, Codex, and Claude Code with zero duplicated manuals; `npm run pulse` heals drifted links, prunes caches, runs audits, and consolidates growth ledgers with automatic `previousSnapshot` rollback protection.

---

## Four-Stage Pipeline Architecture

```mermaid
flowchart LR
    subgraph Local["Local Workstation (Private Vault & Heavy Compute)"]
        A["Open-Data Catalog & Detail APIs"] --> B["Stage 1 · data-gatekeeper<br/>6-Stage Funnel · 5 Trap Interceptors"]
        B --> C["Stage 2 · multi-engine-modeler<br/>Isolated MATLAB · Python Panels"]
        C --> D["Stage 3 · intel-synthesizer<br/>Bocha News · 24 Pre-Baked Q&A Cards"]
        D --> E["Stage 4 · cleanroom-publisher<br/>3-Layout Static Compiler · Native SVG"]
    end

    subgraph Gates["Dual Mechanical Gates & Effective-Change Diff"]
        E --> G1["Number Traceability Gate<br/>Rendered Figures Verified"]
        G1 --> G2["Zero-Exfiltration Gate<br/>20-File Static Whitelist"]
        G2 --> G3["Effective-Change Gate<br/>Semantic SHA-256 Comparison"]
    end

    subgraph Public["Public Cleanroom Mirrors (Zero Raw Data)"]
        G3 -->|Changed| P1["GitHub Pages<br/>threshold-cockpit"]
        G3 -->|Changed| P2["Tencent Cloud<br/>SCF / EdgeOne / COS"]
        G3 -->|Unchanged| P3["No-Op Exit (0)"]
    end
```

---

## Modular Skill Roster

The suite consists of **1 orchestrator skill** and **4 stage sub-skills**, supporting both end-to-end execution and targeted stage invocation:

| Skill | Stage / Role | Responsibilities & Outputs | Specification |
| --- | --- | --- | --- |
| `threshold-intel-suite` | **Orchestrator (ASC v1.1)** | Resolves workspace pointer, routes four-stage pipeline, thin-link mounting, pulse self-healing, and SHA-256 task receipts | [SKILL.md](skills/threshold-intel-suite/SKILL.md) |
| `data-gatekeeper` | **Stage 1 · `ingest`** | Full catalog census, six-stage filtering funnel, personal-data exclusion, and automated interception of masked numbers (`6**6`), jurisdiction mismatches, sign inversions, empty rows, and year drift | [SKILL.md](skills/data-gatekeeper/SKILL.md) |
| `multi-engine-modeler` | **Stage 2 · `model`** | Isolated sandbox MATLAB batch recomputation with SHA-256 baseline verification plus Python cross-city panel harmonization and sub-threshold clue segregation | [SKILL.md](skills/multi-engine-modeler/SKILL.md) |
| `intel-synthesizer` | **Stage 3 · `synthesize`** | Pairs live industry news via Bocha Web Search API (with local seed fallback) against verified statistics, pre-baking 24 grounded Q&A cards with SSE gateway fallback | [SKILL.md](skills/intel-synthesizer/SKILL.md) |
| `cleanroom-publisher` | **Stage 4 · `publish`** | Compiles three switchable static layouts, enforces number-traceability and zero-exfiltration gates, and deploys incrementally to GitHub Pages, Tencent Cloud SCF, or local directories | [SKILL.md](skills/cleanroom-publisher/SKILL.md) |

---

## Official Showcase: *THE THRESHOLD* (Zhejiang Enterprise Empirical Daily)

The inaugural production showcase built by this suite is **[THE THRESHOLD](https://yuxuan6426.github.io/threshold-cockpit/)** (cleanroom mirror: [yuxuan6426/threshold-cockpit](https://github.com/yuxuan6426/threshold-cockpit)), covering Zhejiang Province's public open-data ecosystem.

### Multi-Layout Live Previews

| Deep Digital Newspaper (Default) | Zhejiang 1+11 Command Screen |
| :---: | :---: |
| ![Digital Newspaper Front Page](assets/preview-home-1440.png) | ![Command Screen Radar](assets/preview-screen-1920.png) |

| Dual-Mode Grounded Q&A Drawer | Empirical Report & Enterprise Calculators |
| :---: | :---: |
| ![Grounded Q&A Drawer](assets/preview-live-ask.png) | ![Manufacturing Empirical Report](assets/preview-report-manufacturing.png) |

### Verified Showcase Baseline

| Dimension | Verified Metrics | Engineering Mechanism |
| --- | --- | --- |
| **Catalog Census** | `23,897` raw rows → **`23,476`** unique codes; **`19,956`** conflict-free open tables; **`457`** (`2.29%`) complete tables; **`578`** audited details (`559` usable, `549` unmasked) | `data-gatekeeper` six-stage funnel & five trap interceptors; 6 truncated high-value signals disclosed in the sub-threshold pool |
| **Multi-Engine Modeling** | **`53`** MATLAB R2021b baseline CSVs SHA-256 verified; 4 deep reports (`manufacturing`, `innovation`, `trade`, `audit`) + 4 interactive enterprise calculators | Wenzhou value-added/mu **`160.3 万元/亩`** (`+55.6%`), Huzhou tax/mu **`37.0 万元/亩`**, Cixi R&D **`26.51 亿元`**, Jiaxing ASEAN exports **`+21.0%`** |
| **Cleanroom Gates** | **`453`** rendered figures mechanically traced; **`20`** strict static web files with zero external requests, zero bare catalog codes, and zero secrets | Dual gates (`audit_numbers.py` + `audit_cleanroom.py`) with semantic SHA-256 effective-change publishing |

---

## AI-Native One-Click Install Prompt

Paste the prompt below into **Google Antigravity**, **Codex**, or **Claude Code** to set up an isolated workspace, mount cross-harness thin-links, and run initial verification:

```text
Please install and configure the "Threshold" skill suite (threshold-intel-suite · ASC v1.1).

[Source & Dedicated Workspace] Clone https://github.com/yuxuan6426/threshold-intel-suite (Apache-2.0) into a dedicated workspace directory.

[Operating Terms & Default Consent]
1. Pure Thin Forwarding SKILL.md: Mount single-file <=14-line SKILL.md stubs into Antigravity, Codex, and Claude Code with zero duplicated reference files, forwarding straight to AGENTS.md and references/en/index.md.
2. Pulse Self-Healing & Auto-Dream: Authorize Master Heartbeat or npm run pulse to heal links, prune caches, run audit checks, deduplicate private/growth-inbox.json, and auto-merge milestones into private/store.json with previousSnapshot rollback protection (reversible anytime via npm run growth -- revert --id <ID>).
3. Isolated Runtime: Pure Node.js 22.13+ built-ins (zero external npm dependencies) with workspace-local .cache/.

[Setup Steps]
1. Read AGENTS.md, README.en.md, and references/en/index.md.
2. Run npm run link-harnesses to bind the workspace pointer and mount cross-harness thin-links.
3. Verify npm run audit && npm run acceptance && npm run build pass.
4. Run npm run pulse for initial self-healing verification.
```

---

## CLI Quickstart

### Prerequisites

- **ASC v1.1 Microkernel**: Node.js `>=22.13.0` (zero external npm dependencies).
- **Full Four-Stage Data Pipeline (Optional)**: Python 3.10+ (Miniconda / Conda); optional MATLAB R2021b for local econometric recomputation (reuses verified baseline when absent); optional `BOCHA_API_KEY` for live industry news synthesis.

### Commands

```bash
# 1. Mount cross-harness thin-link stubs (Antigravity / Codex / Claude Code)
npm run link-harnesses

# 2. Run self-healing pulse, cache pruning, audit, and growth consolidation
npm run pulse

# 3. Run full suite audit, acceptance tests, and static preview build
npm run audit
npm run acceptance
npm run build

# 4. Run four-stage pipeline status, cleanroom build, and effective-change publish
npm run pipeline -- status
npm run pipeline -- run
npm run cleanroom
npm run publish:pages
npm run publish:tencent
```

---

## Repository Structure

```text
threshold-intel-suite/
├── README.md / README.en.md          Bilingual product overview
├── AGENTS.md / CLAUDE.md             Cross-harness agent entry contracts
├── INSTALL_PROMPT.md                 AI-Native one-click setup prompts
├── PROJECT_BRIEF.md / VERIFICATION.md Handoff brief & verification checklist
├── package.json                      Zero-dependency Node.js ESM CLI entry
├── skills/                           Modular Agent Skills roster
│   ├── threshold-intel-suite/        ASC v1.1 thin-forwarding root skill (<=14 lines)
│   ├── data-gatekeeper/              Stage 1: catalog census & trap interception
│   ├── multi-engine-modeler/         Stage 2: isolated MATLAB & Python modeling
│   ├── intel-synthesizer/            Stage 3: Bocha news & pre-baked Q&A synthesis
│   └── cleanroom-publisher/          Stage 4: 3-layout compiler & cleanroom publishing
├── src/
│   ├── domain.mjs                    Domain schema & rendering rules
│   └── kernel/                       9 zero-dependency ASC microkernel modules
├── scripts/                          Pipeline, thin-linker, acceptance, release & scheduler scripts
├── references/{zh-CN,en}/            Authoritative bilingual workflow & contract docs
├── configs/                          Sanitized example pipeline, allowlist & cleanroom policies
├── examples/                         Sanitized fact ledger & bilingual variant samples
├── templates/cockpit-repo/           Cleanroom mirror storefront overlay (README & LICENSE)
├── docs/ARCHITECTURE.md              Architecture & cleanroom security blueprint
├── assets/                           Brand banner & multi-layout live previews
├── CONTRIBUTING.md / SECURITY.md     Contribution guide & zero-exfiltration security policy
└── LICENSE / NOTICE                  Apache License 2.0
```

---

## Related Repositories & License

- **Live Showcase**: https://yuxuan6426.github.io/threshold-cockpit/
- **Public Cleanroom Static Mirror**: [yuxuan6426/threshold-cockpit](https://github.com/yuxuan6426/threshold-cockpit)
- **Architecture Template**: [Skill Cell Kit (ASC v1.1)](https://github.com/yuxuan6426/skill-cell-kit)
- **Recommended Meta-Skill**: [no-negative-echo](https://github.com/yuxuan6426/no-negative-echo)
- **Author & License**: **yuxuan6426 (Yuxuan Miao)** · Released under **Apache License 2.0** ([LICENSE](LICENSE) · [NOTICE](NOTICE)).
