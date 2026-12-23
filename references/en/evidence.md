# From a case file to a brief

[中文](../zh-CN/evidence.md) · [Input example](../../examples/trade-evidence-case.json) · [Run the lab](https://yuxuan6426.github.io/threshold-intel-suite/?lang=en#lab)

Run at the repository root in Node.js 22.13 or later. The example uses the standard library offline.

```sh
node scripts/case-lab.mjs list
node scripts/case-lab.mjs input harbor
node scripts/case-lab.mjs show zero
node scripts/case-lab.mjs brief no-denominator en
node scripts/evidence.mjs --case examples/trade-evidence-case.json --out-dir out/port-a --lang en
node scripts/evidence.mjs --verify out/port-a
```

## Prepare an input

Copy the case file. For a real investigation remove `synthetic: true`, replace every fictional name, date, amount and reference, and review the original documents before citing them.

| Field | Meaning |
| --- | --- |
| `schemaVersion`, `question`, `asOf` | Use version 1, a concrete question and a review date in YYYY-MM-DD format |
| `periods` | Two distinct dates or period labels of the same grain, earlier first. For example, 2025-H1 and 2026-H1 |
| `intent.regions`, `intent.measures` | Supply both arrays to check all requested region and measure pairs, even when both readings are missing |
| `sources` | Unique id, title, kind, url, locator and verifiedOn. Check the original by the review date. The code checks link syntax only |
| `baseline` | One row per region, measure and period. Include scope, unit, nonnegative value and a source of kind statistics or attributed-statistics. Put 4 in optional yoy for a reported rate of 4% |
| `candidates` | Optional table metadata. Declare region, numeric fields, observed periods, row counts, coverage and HTTPS table links separately from observations |
| `policies` | An array, empty if absent. Use id, title, version, effectiveFrom, law sourceIds, actions, gaps and observations. The optional effectiveUntil date is exclusive in this model |
| `news`, `search` | Optional. News requires a known source. Reuse upstream to group syndicated stories. Review any search records before sharing |

## Check the findings

1. `plan.status` describes table discovery. Annual queries require full coverage. A candidate with `sourceLinkAvailable` has a qualifying link. The separate `baseline` describes actual observations.
2. For `comparable` pairs, subtract the earlier amount from the later one. Divide the change by a positive earlier amount and multiply by 100 for growth. With a zero base, growth is null. Subtract two published annual rates for a percentage-point change. The example rounds results to two decimals.
3. Reconcile units or scope for `scope-review`. Use `diagnosticRatio` only to investigate. `missing-period` means one row is missing. `missing-pair` means neither reading is present. Keep gaps distinct from observed zeros.
4. Group policy observations by level, period, market, policy scope, measure, unit and statistical scope. Use `coverage: "complete"` for joint coverage, with a statistics source. Shares require a positive denominator at least as large as the numerator, denominatorScope equal to scope, a statistics denominatorSource and denominatorLocator. Report only the amount when the total is missing.
5. The program prefers comparable cities, one city, province, then a checklist. Lower priority numbers break ties, then ID. The brief uses the leading group. Other groups remain in JSON. Covered orders alone do not establish losses.

## Hand off

- `input`, `show` and `brief` emit a fixture, result and Markdown respectively. List all nine scenario IDs with `list`. The browser supports combinations. Save case.json for a complete rerun.
- Export to a new or empty directory. `--lang en` translates the surrounding text while retaining original labels.
- `evidence.json` includes the result fingerprint, computed using sorted keys. The brief includes the same fingerprint and citations. The receipt check named `provenanceVerified` covers reference consistency. `--verify` checks both artifacts against the receipt by byte count and SHA-256. Keep the original input, verify sources separately and exchange receipts through a trusted channel.
- The browser reads one local JSON file up to 1 MiB without sending it elsewhere. It can download a brief and evidence file. Use the CLI for a receipt.
