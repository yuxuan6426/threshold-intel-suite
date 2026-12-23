[简体中文](README.md) · [Product tour](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en) · [Source lookup](docs/agent.en.md) · [Agent](AGENTS.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/reuse/cover-en-dark.svg">
  <img src="docs/reuse/cover-en-light.svg" width="100%" alt="From figures to a brief · 120 → 150 (+25%)  |  4% → 25% (+21 pp)">
</picture>

# Threshold · From raw figures to a verifiable brief

Qingjia’s cargo value rose from 120 to 150 million yuan, up 25%. Its reported growth rate went from 4% to 25%, a rise of 21 percentage points. Follow the fictional figures to their source rows and produce a brief with citations.

[Run the lab](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en#lab) · [Read an editorial brief](https://yuxuan6426.github.io/threshold-intel-suite/samples/primary-en.html) · [Open the review checklist](https://yuxuan6426.github.io/threshold-intel-suite/samples/secondary-en.html) · [Read the newspaper](https://yuxuan6426.github.io/threshold-cockpit/)

## What can go into the brief?

| Question | Input | Supported statement |
| --- | --- | --- |
| What happened to cargo value in Qingjia? | All-market values for two first halves | Up 30 million yuan or 25% |
| How much faster did it grow? | Two reported year-on-year rates | 25% − 4% = 21 percentage points |
| Why is there also a 14% for Lanwan? | A market-specific orders row and its total | Covered orders are 14 / 100. Both all-market observations are missing |

Try a [zero base](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en&case=zero#lab) and a [missing total](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en&case=no-denominator#orders). See which amounts remain and which rates disappear. Ports, values, regulations and example URLs are fictional.

## Reproduce the brief locally

Run these commands from the repository root in Node.js 22.13 or later. There are no packages to install. Choose a new or empty output directory.

```sh
node scripts/case-lab.mjs list
node scripts/case-lab.mjs brief harbor en
node scripts/evidence.mjs --case examples/trade-evidence-case.json --out-dir out/port-a --lang en
node scripts/evidence.mjs --verify out/port-a
```

Read `evidence.json` in code or review `decision-brief.md` with a colleague. The `receipt.json` file records byte counts and SHA-256 for both outputs. See the [case format](references/en/evidence.md) to use your own material.

## Ask an agent

> Use a checkout of https://github.com/yuxuan6426/threshold-intel-suite. Read AGENTS.md, preserve local changes and run `node tools/reuse.mjs show harbor` at the root. Compute the amount and percentage change, then subtract the two reported growth rates. Cite the command and source lines. Identify anything unverified. Label the case fictional. Distinguish amounts, growth rates and percentage points. State scope, unit and periods. Leave missing values blank.

Local lookup requires Node.js 22.13+ and works offline.

```sh
node tools/reuse.mjs list
node tools/reuse.mjs show harbor
node scripts/case-lab.mjs show harbor
```

Up 30 million yuan or 25%. Reported growth rose 21 percentage points. [Inspect source](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L44)

[agent.json](agent.json) · [llms.txt](llms.txt) · [llms-full.txt](llms-full.txt) · [Tasks and checks](docs/agent.en.md)

## See the method in a newspaper

[The Threshold](https://yuxuan6426.github.io/threshold-cockpit/) is a separately published edition based on Zhejiang public data. Start with [two readings for Wenzhou](https://yuxuan6426.github.io/threshold-cockpit/guide/?lang=en&example=wenzhou#compare) to reproduce the change from 103.0 to 160.3 in 10,000 yuan per mu. Next [check the sampling denominators](https://yuxuan6426.github.io/threshold-cockpit/guide/?lang=en#scope). The inaugural edition covers four reports, twelve regions and 25 questions.

[![Open the newspaper front page](assets/preview-home-1440.png)](https://yuxuan6426.github.io/threshold-cockpit/)

[Screen view](assets/preview-screen-1920.png) · [Questions](assets/preview-live-ask.png) · [Manufacturing report](assets/preview-report-manufacturing.png) · [Reader source](https://github.com/yuxuan6426/threshold-cockpit)

## What to reuse

| Goal | Starting point |
| --- | --- |
| Turn a table into a checkable question | Copy the [example](examples/trade-evidence-case.json) and follow the [field guide](references/en/evidence.md) with material you can use |
| Hand off a finding | Export, verify and keep the input. Receipts check files. Read the original sources to confirm the claim |
| Address two audiences | Compare the [fact store](examples/store.json), [editorial brief](examples/variants/primary-en.json) and [review instructions](examples/variants/secondary-en.json). Run `node scripts/build.mjs` and open `dist/index.html` |
| Use the skill | Follow the [suite entry](skills/threshold-intel-suite/SKILL.md), [reference index](references/en/index.md) and optional [setup guide](INSTALL_PROMPT.md) |
| Maintain a separate newspaper project | Read the [workflow](references/en/workflow.md) and [branch guide](docs/ARCHITECTURE.md) |

The included examples need only Node.js. Newspaper production requires a separate authorized project, data and Python scripts. Stage references cover [ingestion](skills/data-gatekeeper/SKILL.md), [modeling](skills/multi-engine-modeler/SKILL.md), [synthesis](skills/intel-synthesizer/SKILL.md) and [publication](skills/cleanroom-publisher/SKILL.md). Use `node scripts/pipeline.mjs status` to list missing scripts.

## Maintenance and licensing

This repository keeps source, tests and examples on `main` and serves the product from its [gh-pages root](https://github.com/yuxuan6426/threshold-intel-suite/tree/gh-pages). The newspaper has its [own site branch](https://github.com/yuxuan6426/threshold-cockpit/tree/gh-pages). See [verification](VERIFICATION.md).

yuxuan6426 (Yuxuan Miao) · [Apache-2.0](LICENSE) · [NOTICE](NOTICE). Built with [Skill Cell Kit](https://github.com/yuxuan6426/skill-cell-kit). See [no-negative-echo](https://github.com/yuxuan6426/no-negative-echo) for editorial guidance.
