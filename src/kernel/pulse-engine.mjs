import { lstat, mkdir, readdir, realpath, rmdir, stat, unlink } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { consolidateGrowthInbox, initGrowthInbox } from './growth-ledger.mjs';
import { defaultHarnessRoots, mountHarnessLinks, verifyHarnessLinks } from './harness-linker.mjs';
import { writeTaskReceipt } from './receipt-contract.mjs';
import { defaultPointerPath, linkWorkspace, readJsonOrDefault, writeJson } from './workspace-pointer.mjs';

async function pruneExpiredFiles(dirPath, maxAgeMs) {
  let removedCount = 0;
  const folder = await lstat(dirPath).catch(err => {
    if (err.code !== 'ENOENT') throw err;
  });
  if (!folder) return 0;
  if (!folder.isDirectory() || folder.isSymbolicLink() || await realpath(dirPath) !== dirPath) {
    throw new Error('Use a direct local cache directory.');
  }
  const entries = await readdir(dirPath, { withFileTypes: true }).catch((err) => {
    if (err.code === 'ENOENT') return [];
    throw err;
  });
  const now = Date.now();
  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      removedCount += await pruneExpiredFiles(fullPath, maxAgeMs);
      await rmdir(fullPath).catch(err => {
        if (!['ENOTEMPTY','ENOENT','EEXIST'].includes(err.code)) throw err;
      });
    } else if (entry.isFile()) {
      const info = await lstat(fullPath);
      if (info.isFile() && info.nlink === 1 && now - info.mtimeMs >= maxAgeMs) {
        await unlink(fullPath);
        removedCount += 1;
      }
    }
  }
  return removedCount;
}

export async function runCellPulse({
  slug,
  version = '1.1.0',
  titleZh,
  titleEn,
  description,
  license = 'Apache-2.0',
  workspaceRoot,
  storeFileName = 'store.json',
  seedStoreRelativePath = 'examples/store.json',
  pointerFile,
  harnesses = defaultHarnessRoots(),
  autoHealLinks = true,
  autoDream = true,
  ttlDays = 7,
  auditRunner,
  trigger = 'manual',
}) {
  if (!Number.isFinite(ttlDays) || ttlDays <= 0) throw new Error('Use a positive cache lifetime.');
  const root = resolve(workspaceRoot);
  const pulsedAt = new Date().toISOString();
  const healed = [];

  // 1. Resolve the pointer. Change it only after checking the selected installations.
  const effectivePointer = pointerFile ? resolve(pointerFile) : defaultPointerPath(slug);

  // 2. Verify / heal thin forwarding SKILL.md across Harnesses
  const linkCheck = await verifyHarnessLinks({
    slug,
    titleZh,
    titleEn,
    description,
    license,
    workspaceRoot: root,
    harnesses,
  });
  if (!linkCheck.ok && autoHealLinks) {
    const driftedHarnesses = harnesses.filter((h) =>
      linkCheck.results.some((r) => r.harness === h.id && r.status !== 'aligned'),
    );
    const mounted = await mountHarnessLinks({
      slug,
      titleZh,
      titleEn,
      description,
      license,
      workspaceRoot: root,
      harnesses: driftedHarnesses,
    });
    for (const item of mounted.mounted) {
      healed.push(`harness:${item.harness}`);
    }
  }

  await linkWorkspace({ slug, workspace: root, pointerFile: effectivePointer });

  // 3. Prune expired temporary intake / staging caches
  const maxAgeMs = Math.max(0, ttlDays) * 24 * 60 * 60 * 1000;
  const prunedFilesCount =
    (await pruneExpiredFiles(join(root, 'private', '.intake'), maxAgeMs)) +
    (await pruneExpiredFiles(join(root, 'out', '.tmp'), maxAgeMs));

  // 4. Reconcile new upstream seed facts into private store (non-destructive) + Auto-Dream consolidation
  const inboxPath = join(root, 'private', 'growth-inbox.json');
  const storePath = join(root, 'private', storeFileName);
  const seedStorePath = join(root, seedStoreRelativePath);
  await initGrowthInbox({ inboxPath, slug });

  const hasPrivateStoreBefore = await stat(storePath).then((s) => s.isFile()).catch(() => false);
  if (hasPrivateStoreBefore) {
    const [privStore, seedStore] = await Promise.all([
      readJsonOrDefault(storePath, () => undefined),
      readJsonOrDefault(seedStorePath, () => undefined),
    ]);
    if (privStore && Array.isArray(seedStore?.facts)) {
      if (!Array.isArray(privStore.facts)) privStore.facts = [];
      const privMap = new Map(privStore.facts.map((f) => [f.id, f]));
      let seedSynced = false;
      for (const seedFact of seedStore.facts) {
        if (!privMap.has(seedFact.id)) {
          privStore.facts.push(structuredClone(seedFact));
          seedSynced = true;
        }
      }
      if (seedSynced) {
        await writeJson(storePath, privStore);
        healed.push('seed-store-backfill');
      }
    }
  }

  const dream = autoDream
    ? await consolidateGrowthInbox({ inboxPath, storePath, seedStorePath, slug })
    : { scannedPending: 0, deduplicatedIds: [], mergedIds: [], synthesizedIds: [], revertCommands: [] };

  // 5. Run suite deterministic audit check
  let auditPassed = true;
  let auditIssues = [];
  if (typeof auditRunner === 'function') {
    const res = await auditRunner({ workspaceRoot: root, storePath, seedStorePath });
    auditPassed = res.ok;
    auditIssues = res.issues ?? [];
  }

  // 6. Write the report and file digests
  const pulseDir = join(root, 'private', 'pulse');
  await mkdir(pulseDir, { recursive: true });
  const status = !auditPassed
    ? 'degraded'
    : (healed.length > 0 || dream.mergedIds.length > 0 || dream.deduplicatedIds.length > 0 || prunedFilesCount > 0)
      ? 'healed-or-grown'
      : 'healthy';

  const summaryPath = join(pulseDir, 'latest-pulse.json');
  const receiptPath = join(pulseDir, 'latest-pulse.receipt.json');
  const summary = {
    schemaVersion: 1,
    kind: 'cell-pulse-summary',
    cell: slug,
    version,
    trigger,
    pulsedAt,
    status,
    healed,
    prunedFilesCount,
    auditPassed,
    auditIssues,
    dream,
  };
  await writeJson(summaryPath, summary);

  // Append compact history ring buffer (last 30 beats)
  const historyPath = join(pulseDir, 'pulse-history.json');
  const history = await readJsonOrDefault(historyPath, () => ({ runs: [] }));
  history.runs = [...(history.runs ?? []).slice(-29), summary];
  await writeJson(historyPath, history);

  const outputs = [summaryPath, inboxPath];
  const hasPrivateStore = await stat(storePath).then((s) => s.isFile()).catch(() => false);
  if (hasPrivateStore) outputs.push(storePath);

  const { receipt } = await writeTaskReceipt(receiptPath, {
    cell: slug,
    version,
    taskId: `pulse-${pulsedAt.replace(/[:.]/gu, '-')}`,
    workspaceRoot: root,
    inputs: [inboxPath],
    outputs,
    checks: {
      auditPassed,
      linksAligned: autoHealLinks ? true : linkCheck.ok,
      autoDreamCompleted: Boolean(autoDream),
    },
    createdAt: pulsedAt,
  });

  return { summary, summaryPath, receipt, receiptPath };
}
