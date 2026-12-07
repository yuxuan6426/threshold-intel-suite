import { stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { auditTargetDifferentiation } from '../src/kernel/audit-engine.mjs';
import { defaultHarnessRoots } from '../src/kernel/harness-linker.mjs';
import { runCellPulse } from '../src/kernel/pulse-engine.mjs';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { auditDomainVariant, CELL_META } from '../src/domain.mjs';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));

export async function runDomainAudit({ workspaceRoot = repoRoot, storePath, seedStorePath } = {}) {
  const effectiveStore = (await stat(storePath).then((s) => s.isFile()).catch(() => false))
    ? storePath
    : seedStorePath || join(workspaceRoot, 'examples/store.json');
  const store = await readJsonOrDefault(effectiveStore);
  const names = ['primary-zh-CN', 'primary-en', 'secondary-zh-CN', 'secondary-en'];
  const loaded = [];
  const issues = [];
  for (const name of names) {
    const variant = await readJsonOrDefault(join(workspaceRoot, 'examples/variants', name + '.json'));
    for (const f of auditDomainVariant(variant, store)) issues.push(`${name}: ${f.rule}`);
    loaded.push({ name, variant });
  }
  issues.push(...auditTargetDifferentiation(loaded));
  return { ok: issues.length === 0, issues };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { values } = parseArgs({
    options: {
      trigger: { type: 'string', default: 'manual' },
      'skip-harnesses': { type: 'boolean', default: false },
      pointer: { type: 'string' },
      json: { type: 'boolean', default: false },
    },
  });

  const out = await runCellPulse({
    ...CELL_META,
    version: '1.0.0',
    workspaceRoot: repoRoot,
    pointerFile: values.pointer,
    harnesses: values['skip-harnesses'] ? [] : defaultHarnessRoots(),
    autoHealLinks: !values['skip-harnesses'],
    autoDream: true,
    auditRunner: runDomainAudit,
    trigger: values.trigger,
  });

  if (values.json) console.log(JSON.stringify(out.summary));
  else console.log(`Pulse [${out.summary.status}] · merged=${out.summary.dream.mergedIds.length} -> ${out.receiptPath}`);
  if (!out.summary.auditPassed) process.exitCode = 1;
}
