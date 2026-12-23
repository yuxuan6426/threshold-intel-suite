# From a public case to a production project

[中文](../zh-CN/workflow.md) · [Branch maintenance](../../docs/ARCHITECTURE.md)

## Public checkout

Run `node scripts/case-lab.mjs brief harbor en` and follow the [case guide](evidence.md). Run `node scripts/build.mjs`, then open `dist/index.html` or use the loopback preview with `node scripts/serve.mjs`.

Keep the suite website on this repository’s own `gh-pages` branch. From `main`, run `node scripts/check-site.mjs ../threshold-site` against a separate site checkout. Review both languages and the public files before a fast-forward publication.

## Separate newspaper production

Run `node scripts/pipeline.mjs status`. Select a production project with `--project-root DIR` or place the suite under `<project>/suites/threshold-intel-suite`. A standalone public checkout normally reports `productionReady: false` and lists missing private scripts. Readiness checks files. Verify interpreters, permissions and input versions separately.

| Command | Additional production requirements |
| --- | --- |
| ingest | Authorized data and `scripts/refresh.py`. Defaults to offline input. `--online` accesses external services |
| model | `scripts/mine_hzdata.py` and an authorized baseline. With `--with-matlab` the optional recomputation uses temporary inputs when available. Check the log for baseline fallback |
| synthesize | Local edition records. Online refresh needs `refresh_bocha_seed.py` and a configured news provider. The first edition has 25 question cards |
| build-cleanroom | `build.py`, `fonts.py`, `audit_numbers.py` and `audit_cleanroom.py` in the production project. Check numeric references and both the rendered and copied directories |

`run` executes the stages. Select `--publish-target` only to publish. Keep raw tables, private records and credentials within the authorized environment.

## Publication options

- Pages accepts only `gh-pages` and defaults to the separate threshold-cockpit repository. A new site receives the template license. Subsequent updates stage only the 20 approved reader paths on the current site history. Metadata-only timestamp changes in built_at or snapshot.verified_at are ignored. Other files remain in place.
- When a reader has a versioned guide, update changed data, guide and citations together following the [edition instructions](https://github.com/yuxuan6426/threshold-cockpit/blob/main/docs/edition.md). The production adapter rejects an uncoordinated data update.
- `--target local-dir --out-dir DIR` needs a fresh directory or the previous verified output. Manual or linked files stop the copy.
- `--target tencent-cloud` prepares the SCF bundle and can deploy when EdgeOne is installed. Use an approved account and target.
- `--dry-run` still builds and audits the local project. It skips remote operations, destination updates and publication state writes. Inspect the real branch separately. `--force` cannot force-push or skip the manifest.

The Windows scheduled runner is for a nested production installation. It can refresh online data, invoke MATLAB and publish. Public checks do not register tasks.
