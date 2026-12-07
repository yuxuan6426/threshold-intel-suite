import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { auditTargetDifferentiation } from '../src/kernel/audit-engine.mjs';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { auditDomainVariant } from '../src/domain.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({
  options: {
    store: { type: 'string' },
    variant: { type: 'string', multiple: true, default: [] },
    help: { type: 'boolean', short: 'h' },
  },
});

if (values.help) {
  console.log('npm run audit -- [--store <store.json>] [--variant <variant.json> ...]');
  process.exit(0);
}

const storePath = resolve(values.store || resolve(root, 'examples/store.json'));
const variantPaths = values.variant.length
  ? values.variant.map((p) => resolve(p))
  : [
      'examples/variants/primary-zh-CN.json',
      'examples/variants/primary-en.json',
      'examples/variants/secondary-zh-CN.json',
      'examples/variants/secondary-en.json',
    ].map((f) => resolve(root, f));

const store = await readJsonOrDefault(storePath);
const loaded = [];
let errors = 0;

for (const vp of variantPaths) {
  const variant = await readJsonOrDefault(vp);
  const name = basename(vp);
  loaded.push({ name, variant });
  const findings = auditDomainVariant(variant, store);
  if (findings.length) {
    errors += findings.length;
    for (const item of findings) {
      console.error(`失败  ${name} · ${item.path} · [${item.label}] 命中「${item.matched}」— ${item.hint}`);
    }
  } else {
    console.log(`通过  ${name} · 溯源完整 · 无防御性弱化与逐字照抄`);
  }
}

for (const diffIssue of auditTargetDifferentiation(loaded)) {
  errors += 1;
  console.error('失败  ' + diffIssue);
}

if (errors > 0) process.exitCode = 1;
