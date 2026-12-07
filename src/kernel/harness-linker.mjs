import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { slugToEnvVar } from './workspace-pointer.mjs';

export function defaultHarnessRoots(home = homedir()) {
  return [
    { id: 'antigravity', skillRoot: join(home, '.agents', 'skills') },
    { id: 'codex', skillRoot: join(home, '.codex', 'skills') },
    { id: 'claude-code', skillRoot: join(home, '.claude', 'skills') },
  ];
}

export function renderThinSkillMarkdown({
  slug,
  titleZh,
  titleEn,
  description,
  license = 'Apache-2.0',
  workspaceRoot,
}) {
  const cleanSlug = String(slug).trim();
  const envVar = slugToEnvVar(cleanSlug);
  const normRoot = workspaceRoot ? resolve(workspaceRoot).replace(/\\/gu, '/') : `<${cleanSlug}-workspace>`;
  const heading = [titleZh, titleEn].filter(Boolean).join(' / ') || cleanSlug;

  return [
    '---',
    `name: ${cleanSlug}`,
    `description: ${JSON.stringify(String(description ?? '').trim())}`,
    `license: ${license}`,
    '---',
    '',
    `# ${heading}`,
    '',
    `1. Resolve suite workspace \`<CELL_ROOT>\` (\`--workspace\` -> \`${envVar}\` -> \`~/.${cleanSlug}-workspace\` -> \`${normRoot}\`).`,
    '2. Read `<CELL_ROOT>/AGENTS.md` and `<CELL_ROOT>/references/zh-CN/index.md` (or `<CELL_ROOT>/references/en/index.md` for English) before acting.',
    '',
  ].join('\n');
}

export async function mountHarnessLinks({
  slug,
  titleZh,
  titleEn,
  description,
  license = 'Apache-2.0',
  workspaceRoot,
  harnesses = defaultHarnessRoots(),
  cleanLegacyCopies = true,
}) {
  const cleanSlug = String(slug).trim();
  const expectedContent = renderThinSkillMarkdown({
    slug: cleanSlug,
    titleZh,
    titleEn,
    description,
    license,
    workspaceRoot,
  });

  const mounted = [];
  for (const harness of harnesses) {
    const dir = join(resolve(harness.skillRoot), cleanSlug);
    await mkdir(dir, { recursive: true });
    if (cleanLegacyCopies) {
      const existing = await readdir(dir, { withFileTypes: true });
      for (const entry of existing) {
        if (entry.name !== 'SKILL.md') {
          await rm(join(dir, entry.name), { recursive: true, force: true });
        }
      }
    }
    const skillFile = join(dir, 'SKILL.md');
    await writeFile(skillFile, expectedContent, 'utf8');
    mounted.push({ harness: harness.id, skillFile });
  }
  return { slug: cleanSlug, expectedContent, mounted };
}

export async function verifyHarnessLinks({
  slug,
  titleZh,
  titleEn,
  description,
  license = 'Apache-2.0',
  workspaceRoot,
  harnesses = defaultHarnessRoots(),
}) {
  const cleanSlug = String(slug).trim();
  const expectedContent = renderThinSkillMarkdown({
    slug: cleanSlug,
    titleZh,
    titleEn,
    description,
    license,
    workspaceRoot,
  });

  const results = [];
  for (const harness of harnesses) {
    const dir = join(resolve(harness.skillRoot), cleanSlug);
    const skillFile = join(dir, 'SKILL.md');
    try {
      const entries = await readdir(dir);
      const actual = await readFile(skillFile, 'utf8');
      const hasExtraFiles = entries.some((name) => name !== 'SKILL.md');
      const contentMatch = actual.replace(/\r\n/gu, '\n') === expectedContent.replace(/\r\n/gu, '\n');
      results.push({
        harness: harness.id,
        skillFile,
        status: contentMatch && !hasExtraFiles ? 'aligned' : 'drifted',
        hasExtraFiles,
      });
    } catch (error) {
      if (error.code === 'ENOENT') {
        results.push({ harness: harness.id, skillFile, status: 'missing', hasExtraFiles: false });
      } else {
        throw error;
      }
    }
  }
  return {
    ok: results.every((r) => r.status === 'aligned'),
    results,
  };
}
