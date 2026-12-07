import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { linkWorkspace, resolveWorkspaceRoot } from '../src/kernel/workspace-pointer.mjs';
import {
  addGrowthEntry,
  initGrowthInbox,
  listGrowthEntries,
  mergeGrowthEntry,
  parseFactJsonArg,
  rejectGrowthEntry,
  revertGrowthEntry,
} from '../src/kernel/growth-ledger.mjs';

const SLUG = "threshold-intel-suite";
const repoRoot = fileURLToPath(new URL('../', import.meta.url));

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    workspace: { type: 'string' },
    inbox: { type: 'string' },
    store: { type: 'string' },
    pointer: { type: 'string' },
    id: { type: 'string' },
    source: { type: 'string' },
    excerpt: { type: 'string' },
    status: { type: 'string' },
    'fact-json': { type: 'string' },
    force: { type: 'boolean', default: false },
    help: { type: 'boolean', short: 'h' },
  },
});

const cmd = positionals[0];
if (values.help || !cmd) {
  console.log('npm run growth -- <init|link-workspace|add|list|merge|revert|reject>');
  process.exit(values.help ? 0 : 1);
}

const workspace = await resolveWorkspaceRoot({ slug: SLUG, workspace: values.workspace, pointerFile: values.pointer, fallbackRoot: repoRoot });
const inboxPath = resolve(values.inbox || join(workspace, 'private', 'growth-inbox.json'));
const storePath = resolve(values.store || join(workspace, 'private', 'store.json'));
const seedStorePath = join(workspace, 'examples', 'store.json');

if (cmd === 'init') {
  const res = await initGrowthInbox({ inboxPath, slug: SLUG });
  console.log((res.created ? '已初始化  ' : '已存在  ') + res.inboxPath);
} else if (cmd === 'link-workspace') {
  const res = await linkWorkspace({ slug: SLUG, workspace: values.workspace || repoRoot, pointerFile: values.pointer });
  console.log('已绑定工作区锚点  ' + res.workspace + ' -> ' + res.pointerFile);
} else if (cmd === 'add') {
  const factPatch = await parseFactJsonArg(values['fact-json']);
  const entry = await addGrowthEntry({ inboxPath, slug: SLUG, id: values.id, source: values.source, excerpt: values.excerpt, factPatch });
  console.log(`已收录  ${entry.id} (${entry.status}) · ${entry.capturedAt}`);
} else if (cmd === 'list') {
  const items = await listGrowthEntries({ inboxPath, slug: SLUG, status: values.status });
  if (!items.length) console.log('暂无收录条目。');
  for (const item of items) console.log(`[${item.status}] ${item.id} · ${item.capturedAt} · ${item.source} — ${item.excerpt}`);
} else if (cmd === 'merge') {
  const factPatch = await parseFactJsonArg(values['fact-json']);
  const res = await mergeGrowthEntry({ inboxPath, storePath, seedStorePath, slug: SLUG, id: values.id, factPatch, force: values.force });
  console.log(`已合并  ${res.entry.id} -> ${res.storePath} (factId=${res.mergedFactId})`);
} else if (cmd === 'revert') {
  const removed = await revertGrowthEntry({ inboxPath, storePath, slug: SLUG, id: values.id });
  console.log(`已回滚  ${removed.id} (原状态=${removed.status})`);
} else if (cmd === 'reject') {
  const entry = await rejectGrowthEntry({ inboxPath, slug: SLUG, id: values.id });
  console.log(`已否决  ${entry.id}`);
} else {
  throw new Error('未知子命令：' + cmd);
}
