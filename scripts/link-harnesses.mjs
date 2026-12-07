import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { defaultHarnessRoots, mountHarnessLinks } from '../src/kernel/harness-linker.mjs';
import { linkWorkspace } from '../src/kernel/workspace-pointer.mjs';
import { CELL_META } from '../src/domain.mjs';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const { values } = parseArgs({
  options: {
    'antigravity-dir': { type: 'string' },
    'codex-dir': { type: 'string' },
    'claude-dir': { type: 'string' },
    pointer: { type: 'string' },
  },
});

const defaults = defaultHarnessRoots();
const harnesses = [
  { id: 'antigravity', skillRoot: values['antigravity-dir'] || defaults[0].skillRoot },
  { id: 'codex', skillRoot: values['codex-dir'] || defaults[1].skillRoot },
  { id: 'claude-code', skillRoot: values['claude-dir'] || defaults[2].skillRoot },
];

await linkWorkspace({ slug: CELL_META.slug, workspace: repoRoot, pointerFile: values.pointer });
const res = await mountHarnessLinks({ ...CELL_META, workspaceRoot: repoRoot, harnesses, cleanLegacyCopies: true });
for (const m of res.mounted) {
  console.log(`Mounted thin link [${m.harness}] -> ${m.skillFile}`);
}
