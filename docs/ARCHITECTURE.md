# Threshold Intelligence Suite

[中文工作流](../references/zh-CN/workflow.md) · [English workflow](../references/en/workflow.md) · [Verification](../VERIFICATION.md)

## The public tools

```mermaid
flowchart LR
    Q[Question and observations] --> P[Candidate tables]
    Q --> O[Period pairs and policy coverage]
    P --> R[Evidence with gaps and sources]
    O --> R
    R --> H[JSON and Markdown]
    H --> V[Local receipt]
    S[Fact store] --> E[Editorial view]
    S --> C[Reviewer view]
    E --> D[Static examples]
    C --> D
```

- `src/kernel/evidence-planner.mjs` matches periods, candidate metadata and table references. `evidence-analysis.mjs` works with the supplied observations and emits citation-ready text. `evidence-case.mjs` adds the Node.js fingerprint. A candidate match cannot fill a missing reading.
- `scripts/case-lab.mjs` exposes nine deterministic examples. `browser` emits only the pure modules and a fictional case. The page uses Web Crypto on the same serialized result as Node.js. The browser can combine scenarios and save the exact input.
- `scripts/evidence.mjs` creates a result, a brief and a receipt in an empty directory. `--verify` checks the two outputs. A trusted copy of the receipt and the original documents are needed for independent review.
- `examples/store.json` and the four `examples/variants/` files teach audience-specific editing. These are hand-edited examples of the original fictional case. They stay unchanged while the interactive lab is edited.
- `scripts/build.mjs` writes those four views and their JSON to `dist/`. The example preview server reads only the paths in `staticFiles`. Source distribution files are explicitly listed in [public-files.mjs](../scripts/public-files.mjs).
- The ASC v1.1 entry is a short [forwarder](../skills/threshold-intel-suite/SKILL.md). Installation, local growth records and scheduled production are separate operations. See [setup](../INSTALL_PROMPT.md) and [workspace maintenance](../references/en/pulse.md).

## Two repositories, two site branches

| Repository | Development | Published from |
| --- | --- | --- |
| [threshold-intel-suite](https://github.com/yuxuan6426/threshold-intel-suite) | `main` contains the public tools, examples, skills and tests | [gh-pages](https://github.com/yuxuan6426/threshold-intel-suite/tree/gh-pages) serves the [evidence lab](https://yuxuan6426.github.io/threshold-intel-suite/) |
| [threshold-cockpit](https://github.com/yuxuan6426/threshold-cockpit) | `main` contains the reader, edition checks and public snapshots | [gh-pages](https://github.com/yuxuan6426/threshold-cockpit/tree/gh-pages) serves the [newspaper and guide](https://yuxuan6426.github.io/threshold-cockpit/guide/) |

### Update the suite product

Keep a separate checkout of this repository’s `gh-pages` at `../threshold-site`. Edit the site’s HTML, CSS, JavaScript and localized text in that checkout. Use LF for public text files. Keep a clean working tree and inspect changes before committing.

1. In `main`, run [the public checks](../VERIFICATION.md). Review `agent.json` anchors after changing data or source lines.
2. Copy `agent.json`, `llms.txt`, `llms-full.txt`, `LICENSE` and `NOTICE` to the site root. Set `case.json` to the reviewed fictional example. Copy the verified `dist/` files into `samples/`. Keep `.nojekyll` empty.
3. Update the assignment `window.ENTRIES` in `entries.js` using the tasks array in `agent.json`. Preserve the localized `window.COURSE` metadata in `course.js`. Replace its trailing `window.ThresholdEvidence` assignment with stdout from `node scripts/case-lab.mjs browser`.
4. From the source directory run `node scripts/check-site.mjs ../threshold-site`. It reads the two trees without checking out a branch, publishing or deleting files. It compares the example payloads, task records, browser code and root manifest.
5. Check both languages at the project prefix on desktop and mobile. Verify example revisions, downloads, local input clearing and sample links. Update the existing site history with an ordinary fast-forward push to `gh-pages`. Confirm Pages serves its root and that the deployed revision matches the reviewed commit.

### Production adapter for the newspaper

This is a separate workflow with a private project root. The four stages are ingestion, modeling, synthesis and audited rendering. The example configuration documents a snapshot with four reports and 25 Q&A cards. Its 20-file list applies to the core newspaper payload. The reader’s guide, license and machine-readable entry points are maintained alongside that payload.

`scripts/publication.mjs` stages only the listed paths from the existing site tree. An initial empty branch also receives the template license. A data change to a guided edition requires a coordinated update in the reader repository, including its own consistency check. See the [reader maintenance guide](https://github.com/yuxuan6426/threshold-cockpit/blob/main/docs/edition.md).
