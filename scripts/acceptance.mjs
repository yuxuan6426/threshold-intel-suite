import assert from 'node:assert/strict';
import './check-evidence.mjs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditTargetDifferentiation } from '../src/kernel/audit-engine.mjs';
import { addGrowthEntry, initGrowthInbox, revertGrowthEntry } from '../src/kernel/growth-ledger.mjs';
import { verifyHarnessLinks } from '../src/kernel/harness-linker.mjs';
import { assertPublicTree } from '../src/kernel/manifest-guard.mjs';
import { runCellPulse } from '../src/kernel/pulse-engine.mjs';
import { verifyUpstreamReceipt } from '../src/kernel/receipt-contract.mjs';
import { readJsonOrDefault, writeJson } from '../src/kernel/workspace-pointer.mjs';
import { auditDomainVariant, CELL_META } from '../src/domain.mjs';
import { exportCellDeliverable } from './export.mjs';
import { runDomainAudit } from './pulse.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const storePath = join(root, 'examples/store.json');
const store = await readJsonOrDefault(storePath);
const variantNames = ['primary-zh-CN', 'primary-en', 'secondary-zh-CN', 'secondary-en'];
const loaded = [];

// Verify thin SKILL.md constraint
const skillLines = (await readFile(join(root, 'skills', CELL_META.slug, 'SKILL.md'), 'utf8')).trim().split(/\r?\n/u);
assert.ok(skillLines.length <= 14, 'SKILL.md must remain a pure thin forwarding stub (<=14 lines).');

for (const name of variantNames) {
  const variant = await readJsonOrDefault(join(root, 'examples/variants', name + '.json'));
  assert.deepEqual(auditDomainVariant(variant, store), [], `Variant ${name} should pass audit.`);
  loaded.push({ name, variant });
}
assert.deepEqual(auditTargetDifferentiation(loaded), [], 'Baseline variants must be differentiated across targets.');

const sandbox = await mkdtemp(join(tmpdir(), 'cell-accept-'));
try {
  const fakeHarnesses = [
    { id: 'antigravity', skillRoot: join(sandbox, 'harnesses/agy') },
    { id: 'codex', skillRoot: join(sandbox, 'harnesses/codex') },
  ];
  const pointerFile = join(sandbox, '.pointer');
  const tempWorkspace = join(sandbox, 'ws');
  await writeJson(join(tempWorkspace, 'examples/store.json'), store);
  for (const name of variantNames) {
    await writeJson(join(tempWorkspace, 'examples/variants', name + '.json'), loaded.find((x) => x.name === name).variant);
  }

  // Stage raw excerpt + duplicate in inbox, then let Pulse Auto-Dream consolidate & heal links
  const inboxPath = join(tempWorkspace, 'private/growth-inbox.json');
  await initGrowthInbox({ inboxPath, slug: CELL_META.slug });
  await addGrowthEntry({ inboxPath, slug: CELL_META.slug, id: 'raw-1', source: 'session-a', excerpt: 'Auto-synthesized milestone' });
  await addGrowthEntry({ inboxPath, slug: CELL_META.slug, id: 'raw-dup', source: 'session-a', excerpt: 'Auto-synthesized milestone' });

  const pulseOut = await runCellPulse({
    ...CELL_META,
    workspaceRoot: tempWorkspace,
    pointerFile,
    harnesses: fakeHarnesses,
    auditRunner: runDomainAudit,
    trigger: 'acceptance',
  });
  assert.equal(pulseOut.summary.auditPassed, true);
  assert.deepEqual(pulseOut.summary.dream.mergedIds, ['raw-1']);
  assert.deepEqual(pulseOut.summary.dream.deduplicatedIds, ['raw-dup']);

  const linkState = await verifyHarnessLinks({ ...CELL_META, workspaceRoot: tempWorkspace, harnesses: fakeHarnesses });
  assert.equal(linkState.ok, true);
  for (const h of fakeHarnesses) {
    const filesInStubDir = await readdir(join(h.skillRoot, CELL_META.slug));
    assert.deepEqual(filesInStubDir, ['SKILL.md']);
  }

  await revertGrowthEntry({ inboxPath, storePath: join(tempWorkspace, 'private/store.json'), slug: CELL_META.slug, id: 'raw-1' });
  const reverted = await readJsonOrDefault(join(tempWorkspace, 'private/store.json'));
  assert.ok(!reverted.facts.some((f) => f.id === 'captured-milestones'));

  const outHtml = join(sandbox, 'out/primary.html');
  const exp = await exportCellDeliverable({
    storePath,
    variantPath: join(root, 'examples/variants/primary-zh-CN.json'),
    outHtmlPath: outHtml,
    workspaceRoot: sandbox,
  });
  assert.equal((await verifyUpstreamReceipt(exp.receiptPath, { workspaceRoot: sandbox })).ok, true);
  await writeFile(exp.htmlPath, 'tampered', 'utf8');
  assert.equal((await verifyUpstreamReceipt(exp.receiptPath, { workspaceRoot: sandbox })).ok, false);

  const leakTree = join(sandbox, 'leak');
  await writeJson(join(leakTree, 'private/secret.json'), { secret: true });
  await assert.rejects(() => assertPublicTree(leakTree, []));
} finally {
  await rm(sandbox, { recursive: true, force: true });
}

await writeJson(join(root, 'out/acceptance/report.json'), {
  schemaVersion: 1,
  cell: CELL_META.slug,
  verifiedAt: new Date().toISOString(),
  checks: {
    auditGateLifecycle: true,
    thinLinkAndPulseLifecycle: true,
    receiptVerification: true,
    releaseManifestGuard: true,
  },
});
console.log('全部验收通过 · ' + CELL_META.slug);
