# Execution Workflow (Threshold)

1. **Verify Inputs & Store**: Validate any upstream `receipt.json` digests before reading `private/store.json`.
2. **Author Target Variant**: Create `variant.json` and run `npm run audit`.
3. **Export & Emit Receipt**: Run `npm run export` to produce the standalone deliverable and SHA-256 `.receipt.json`.
