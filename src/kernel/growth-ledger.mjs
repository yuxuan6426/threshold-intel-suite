import { resolve } from 'node:path';
import { normalizeCompare } from './audit-engine.mjs';
import { readJsonOrDefault, writeJson } from './workspace-pointer.mjs';

export const createDefaultInbox = (slug = 'skill-cell') => ({
  schemaVersion: 1,
  kind: 'growth-inbox',
  cell: slug,
  notes: '跨会话自生长收件箱：日常其他会话捕获的可核实增量先记入 intakeLog（pending + 原始出处与摘录），由脉搏（pulse）或手动 merge 自动去重、保存快照并合入主资产库，支持一键原子回滚。',
  intakeLog: [],
});

export async function initGrowthInbox({ inboxPath, slug = 'skill-cell' }) {
  const existing = await readJsonOrDefault(inboxPath, () => undefined);
  if (existing) return { inboxPath, created: false, inbox: existing };
  const inbox = createDefaultInbox(slug);
  await writeJson(inboxPath, inbox);
  return { inboxPath, created: true, inbox };
}

export async function addGrowthEntry({
  inboxPath,
  slug = 'skill-cell',
  id,
  source,
  excerpt,
  capturedAt = new Date().toISOString().slice(0, 10),
  factPatch,
}) {
  if (!id?.trim()) throw new Error('必须提供稳定条目 ID（--id）。');
  if (!source?.trim()) throw new Error('必须提供真实来源（--source）。');
  if (!excerpt?.trim()) throw new Error('必须提供原始摘录或忠实转述（--excerpt）。');
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  if (!Array.isArray(inbox.intakeLog)) inbox.intakeLog = [];
  const entry = {
    id: id.trim(),
    capturedAt,
    source: source.trim(),
    excerpt: excerpt.trim(),
    status: 'pending',
    ...(factPatch !== undefined ? { factPatch } : {}),
  };
  inbox.intakeLog.push(entry);
  await writeJson(inboxPath, inbox);
  return entry;
}

export async function listGrowthEntries({ inboxPath, slug = 'skill-cell', status }) {
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  const items = Array.isArray(inbox.intakeLog) ? inbox.intakeLog : [];
  return status ? items.filter((item) => item.status === status) : items;
}

export function synthesizeFactPatchFromEntry(entry) {
  const safeDetailId = String(entry.id).trim().replace(/[^a-zA-Z0-9_-]+/gu, '-');
  return {
    id: 'captured-milestones',
    category: 'captured',
    title: {
      'zh-CN': '跨会话自动沉淀记录',
      en: 'Captured Cross-Session Milestones',
    },
    subtitle: {
      'zh-CN': '脉搏（Pulse）做梦整理入库的可溯源增量',
      en: 'Traceable milestones consolidated via Pulse Auto-Dream',
    },
    badge: {
      'zh-CN': '自动沉淀',
      en: 'Auto-Dream',
    },
    details: [
      {
        id: safeDetailId,
        source: entry.source,
        capturedAt: entry.capturedAt,
        text: {
          'zh-CN': entry.excerpt,
          en: entry.excerpt,
        },
      },
    ],
  };
}

export async function mergeGrowthEntry({
  inboxPath,
  storePath,
  seedStorePath,
  slug = 'skill-cell',
  id,
  factPatch,
  force = false,
  autoVersionOnConflict = false,
}) {
  if (!id?.trim()) throw new Error('必须指定要合并的条目 ID（--id）。');
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  const entry = (inbox.intakeLog ?? []).findLast((item) => item.id === id.trim() && item.status === 'pending');
  if (!entry) throw new Error(`未找到待核条目「${id}」。`);
  const patch = factPatch ?? entry.factPatch;
  if (!patch || typeof patch !== 'object' || !patch.id) {
    throw new Error(`条目「${id}」缺少含稳定 id 的结构化事实补丁（请通过 --fact-json 提供，或执行 pulse 自动结构化合入）。`);
  }

  let store = await readJsonOrDefault(storePath, () => undefined);
  if (!store && seedStorePath) {
    store = await readJsonOrDefault(seedStorePath, () => undefined);
  }
  if (!store) {
    store = { schemaVersion: 1, kind: 'fact-store', cell: slug, facts: [] };
  }
  if (!Array.isArray(store.facts)) store.facts = [];

  const existingIndex = store.facts.findIndex((item) => item.id === patch.id);
  const previousSnapshot = existingIndex >= 0 ? structuredClone(store.facts[existingIndex]) : null;

  if (existingIndex >= 0 && !force) {
    const existing = store.facts[existingIndex];
    const incomingDetails = structuredClone(Array.isArray(patch.details) ? patch.details : []);
    const existingDetails = Array.isArray(existing.details) ? existing.details : [];
    const appendedDetails = [];

    for (const detail of incomingDetails) {
      const collision = existingDetails.find((cur) => cur.id === detail.id);
      if (!collision) {
        appendedDetails.push(detail);
        continue;
      }
      const curText = typeof collision.text === 'string' ? collision.text : (collision.text?.['zh-CN'] ?? collision.text?.en ?? '');
      const nextText = typeof detail.text === 'string' ? detail.text : (detail.text?.['zh-CN'] ?? detail.text?.en ?? '');
      if (normalizeCompare(curText) === normalizeCompare(nextText)) {
        continue; // Idempotent identical detail
      }
      if (!autoVersionOnConflict) {
        throw new Error(`事实「${patch.id}」的细节「${detail.id}」已存在，请确认冲突后使用 --force 或更换新 detailId。`);
      }
      const stamp = (entry.capturedAt || new Date().toISOString().slice(0, 10)).replace(/-/gu, '');
      let revIndex = 1;
      let candidateId = `${detail.id}-r${stamp}`;
      while (existingDetails.some((c) => c.id === candidateId) || appendedDetails.some((c) => c.id === candidateId)) {
        revIndex += 1;
        candidateId = `${detail.id}-r${stamp}-${revIndex}`;
      }
      appendedDetails.push({ ...detail, id: candidateId, supersedesDetailId: detail.id });
    }

    store.facts[existingIndex] = {
      ...existing,
      ...patch,
      details: [...existingDetails, ...appendedDetails],
    };
  } else if (existingIndex >= 0) {
    store.facts[existingIndex] = patch;
  } else {
    store.facts.push(patch);
  }

  entry.status = 'merged';
  entry.mergedAt = new Date().toISOString().slice(0, 10);
  entry.mergedFactId = patch.id;
  entry.previousSnapshot = previousSnapshot;
  await Promise.all([writeJson(storePath, store), writeJson(inboxPath, inbox)]);
  return { entry, mergedFactId: patch.id, storePath };
}

export async function consolidateGrowthInbox({
  inboxPath,
  storePath,
  seedStorePath,
  slug = 'skill-cell',
}) {
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  const log = Array.isArray(inbox.intakeLog) ? inbox.intakeLog : [];
  const pendingItems = log.filter((item) => item.status === 'pending');

  if (pendingItems.length === 0) {
    return {
      scannedPending: 0,
      deduplicatedIds: [],
      mergedIds: [],
      synthesizedIds: [],
      revertCommands: [],
    };
  }

  // Build fingerprint set of already merged entries + deduplicate within current pending batch
  const seenSignatures = new Map();
  for (const item of log) {
    if (item.status === 'merged') {
      const sig = item.factPatch
        ? 'patch:' + JSON.stringify(item.factPatch)
        : 'raw:' + normalizeCompare(item.source) + '|' + normalizeCompare(item.excerpt);
      seenSignatures.set(sig, item.id);
    }
  }

  const deduplicatedIds = [];
  const synthesizedIds = [];
  for (const item of pendingItems) {
    const sig = item.factPatch
      ? 'patch:' + JSON.stringify(item.factPatch)
      : 'raw:' + normalizeCompare(item.source) + '|' + normalizeCompare(item.excerpt);
    if (seenSignatures.has(sig)) {
      item.status = 'deduplicated';
      item.duplicateOf = seenSignatures.get(sig);
      item.deduplicatedAt = new Date().toISOString().slice(0, 10);
      deduplicatedIds.push(item.id);
    } else {
      seenSignatures.set(sig, item.id);
      if (!item.factPatch) {
        item.factPatch = synthesizeFactPatchFromEntry(item);
        synthesizedIds.push(item.id);
      }
    }
  }
  await writeJson(inboxPath, inbox);

  const mergedIds = [];
  const revertCommands = [];
  const toMerge = pendingItems.filter((item) => item.status === 'pending');
  for (const item of toMerge) {
    await mergeGrowthEntry({
      inboxPath,
      storePath,
      seedStorePath,
      slug,
      id: item.id,
      factPatch: item.factPatch,
      autoVersionOnConflict: true,
    });
    mergedIds.push(item.id);
    revertCommands.push(`npm run growth -- --workspace "${resolve(storePath, '../..')}" revert --id ${item.id}`);
  }

  return {
    scannedPending: pendingItems.length,
    deduplicatedIds,
    mergedIds,
    synthesizedIds,
    revertCommands,
  };
}

export async function revertGrowthEntry({ inboxPath, storePath, slug = 'skill-cell', id }) {
  if (!id?.trim()) throw new Error('必须指定要撤销的条目 ID（--id）。');
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  const index = (inbox.intakeLog ?? []).findLastIndex((item) => item.id === id.trim());
  if (index === -1) throw new Error(`未找到收录条目「${id}」。`);
  const [removed] = inbox.intakeLog.splice(index, 1);

  if (removed.status === 'merged' && removed.mergedFactId && storePath) {
    const store = await readJsonOrDefault(storePath, () => ({ schemaVersion: 1, facts: [] }));
    if (!Array.isArray(store.facts)) store.facts = [];
    const factIndex = store.facts.findIndex((item) => item.id === removed.mergedFactId);
    if (removed.previousSnapshot === null) {
      if (factIndex >= 0) store.facts.splice(factIndex, 1);
    } else if (factIndex >= 0) {
      store.facts[factIndex] = removed.previousSnapshot;
    } else {
      store.facts.push(removed.previousSnapshot);
    }
    await writeJson(storePath, store);
  }
  await writeJson(inboxPath, inbox);
  return removed;
}

export async function rejectGrowthEntry({ inboxPath, slug = 'skill-cell', id }) {
  if (!id?.trim()) throw new Error('必须指定要否决的条目 ID（--id）。');
  const inbox = await readJsonOrDefault(inboxPath, () => createDefaultInbox(slug));
  const entry = (inbox.intakeLog ?? []).findLast((item) => item.id === id.trim());
  if (!entry) throw new Error(`未找到收录条目「${id}」。`);
  entry.status = 'rejected';
  await writeJson(inboxPath, inbox);
  return entry;
}

export async function parseFactJsonArg(value) {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (trimmed.startsWith('{')) return JSON.parse(trimmed);
  return readJsonOrDefault(resolve(trimmed));
}
