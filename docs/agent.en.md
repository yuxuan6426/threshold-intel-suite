# threshold-intel-suite · Lookup and reuse

[简体中文](agent.md) · [README](../README.en.md) · [Pages](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en) · [JSON](../agent.json)

Qingjia, Lanwan, Nanfan Province, the figures, laws and example.org references are fictional. The lab uses examples/trade-evidence-case.json and the variations in src/kernel/scenarios.mjs. The page and CLI share the calculation code.

Run these from the repository root. Lookup reads task metadata and the selected file. It does not run the example commands. Node.js 22.13+

```sh
node tools/reuse.mjs list
node tools/reuse.mjs search harbor
node tools/reuse.mjs show harbor
```

Read one JSON object on success (exit 0). Empty search results are valid. Invalid input or unknown IDs return 2. Missing or stale sources return 1. Errors go to stderr. Cite `source.path` and `source.line` from your checkout.

## harbor · 25% vs 21 percentage points

Compute the amount and percentage change, then subtract the two reported growth rates.

```sh
node tools/reuse.mjs show harbor
```

Qingjia’s all-market readings are 120 and 150 million yuan. The reported year-on-year rates are 4% and 25%. [`examples/trade-evidence-case.json`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L44)

Up 30 million yuan or 25%. Reported growth rose 21 percentage points.

Verify at the root

```sh
node scripts/case-lab.mjs show harbor
```


## lanwan · Why Lanwan has no growth figure

Look for both first-half values for Lanwan. List the missing periods.

```sh
node tools/reuse.mjs show lanwan
```

The catalogue names both ports. Only Qingjia has all-market observations. [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L86)

Lanwan is missing-pair. The 2025-H1 and 2026-H1 values for all markets are absent.

Verify at the root

```sh
node scripts/case-lab.mjs brief harbor en
```


## orders · Find the denominator for 14%

Recalculate Lanwan’s share. Include the market, period and denominator locator.

```sh
node tools/reuse.mjs show orders
```

Lanwan has 14 million yuan of covered orders out of 100 million in the same market. [`examples/trade-evidence-case.json`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L144)

In 2026-H1 the fictional market share is 14 ÷ 100 = 14%. The locator is 蓝湾模拟市场订单合计.

Verify at the root

```sh
node scripts/case-lab.mjs brief harbor
```


## revised · When coverage changes

Explain why equal units alone do not justify a comparison.

```sh
node tools/reuse.mjs show revised
```

The new period covers direct sales. The base covers all markets. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L24)

The result is scope-review. Obtain two readings on the same basis before reporting growth.

Verify at the root

```sh
node scripts/case-lab.mjs show revised
```


## zero · What a zero base permits

Report the defined change and identify the fields to leave empty.

```sh
node tools/reuse.mjs show zero
```

Set Qingjia’s first value to zero and keep 150 million yuan in the second period. [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L77)

The difference is 150 million yuan. Both growth and the reported rate difference are null.

Verify at the root

```sh
node scripts/case-lab.mjs show zero
```


## missing · One period missing

List the missing observations for each port.

```sh
node tools/reuse.mjs show missing
```

Keep only Qingjia’s observation for 2025-H1. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L32)

Qingjia is missing-period for 2026-H1. Lanwan still needs both readings.

Verify at the root

```sh
node scripts/case-lab.mjs show missing
```


## no-denominator · Amount without a total

State the amount still supported and what is needed to publish a share.

```sh
node tools/reuse.mjs show no-denominator
```

Keep Lanwan’s covered amount and remove the denominator and its reference. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L34)

Keep 14 million yuan. Share is null until a matching total and its source can be cited.

Verify at the root

```sh
node scripts/case-lab.mjs show no-denominator
```


## one-city · One city with complete records

Identify the cities with adequate records for the policy section.

```sh
node tools/reuse.mjs show one-city
```

Lanwan has incomplete order records for this policy. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L36)

Only Qingjia qualifies. Lanwan remains a gap.

Verify at the root

```sh
node scripts/case-lab.mjs show one-city
```


## province · Province-level evidence

Report the provincial amount and share at their original geographic level.

```sh
node tools/reuse.mjs show province
```

Replace the city rows with a separate fictional provincial observation. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L39)

Nanfan Province has 33 ÷ 300 = 11%. This cannot be allocated to individual ports.

Verify at the root

```sh
node scripts/case-lab.mjs show province
```


## checklist · When only the policy is available

List the checks and missing records for a business reviewer.

```sh
node tools/reuse.mjs show checklist
```

Keep the fictional policy and actions. Remove the order details. [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L44)

Checklist only. Match orders to product types and buyer markets, then obtain joint coverage.

Verify at the root

```sh
node scripts/case-lab.mjs brief checklist en
```


## inactive · On the policy end date

Apply the example’s date convention and identify the selected policy.

```sh
node tools/reuse.mjs show inactive
```

The end date equals the date under review. [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L104)

The end date is exclusive. The selected policy is null under this example’s convention.

Verify at the root

```sh
node scripts/case-lab.mjs show inactive
```


## receipt · Check both outputs

Inspect the verification command and list the files it checks.

```sh
node tools/reuse.mjs show receipt
```

An export produces two artifacts and a receipt.json file. [`scripts/evidence.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/scripts/evidence.mjs#L22)

Use --verify on the result directory to check byte counts and SHA-256 for evidence.json and decision-brief.md.

Verify at the root

```sh
node scripts/evidence.mjs --help
```

## Scope and maintenance

Label the case fictional. Distinguish amounts, growth rates and percentage points. State scope, unit and periods. Leave missing values blank. The lab runs in your browser. Source links receive a format check. Receipts compare file bytes. Confirm the original documents, scope and effective dates yourself. Producing the newspaper requires separate authorized data and production scripts.

Run node scripts/audit.mjs, node scripts/acceptance.mjs, node scripts/build.mjs and node --test. Keep the source on main and publish the product from the root of this repository’s gh-pages. See docs/ARCHITECTURE.md.

The software uses Apache-2.0 with attribution to Skill Cell Kit. The newspaper and its data retain their respective terms.
