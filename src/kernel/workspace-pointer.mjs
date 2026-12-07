import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

export function slugToEnvVar(slug) {
  return String(slug).trim().replace(/[^a-zA-Z0-9]+/gu, '_').toUpperCase() + '_WORKSPACE';
}

export function defaultPointerPath(slug, home = homedir()) {
  return join(home, `.${String(slug).trim()}-workspace`);
}

export async function readJsonOrDefault(path, fallback) {
  try {
    const raw = await readFile(path, 'utf8');
    return JSON.parse(raw.replace(/^\uFEFF/u, ''));
  } catch (error) {
    if (error.code === 'ENOENT' && fallback !== undefined) {
      return typeof fallback === 'function' ? fallback() : fallback;
    }
    throw error;
  }
}

export async function writeJson(path, value) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value, null, 2) + '\n', 'utf8');
}

export async function resolveWorkspaceRoot({
  slug,
  workspace,
  envVar = slug ? slugToEnvVar(slug) : undefined,
  pointerFile = slug ? defaultPointerPath(slug) : undefined,
  fallbackRoot,
} = {}) {
  if (workspace) return resolve(workspace);
  if (envVar && process.env[envVar]?.trim()) return resolve(process.env[envVar].trim());
  if (pointerFile) {
    try {
      const saved = (await readFile(pointerFile, 'utf8')).trim();
      if (saved) return resolve(saved);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (!fallbackRoot) throw new Error('Unable to resolve workspace root: provide --workspace or fallbackRoot.');
  return resolve(fallbackRoot);
}

export async function linkWorkspace({ slug, workspace, pointerFile } = {}) {
  if (!workspace) throw new Error('Workspace directory is required for linkWorkspace.');
  const target = resolve(workspace);
  const pointer = resolve(pointerFile || defaultPointerPath(slug));
  await mkdir(dirname(pointer), { recursive: true });
  await writeFile(pointer, target + '\n', 'utf8');
  return { workspace: target, pointerFile: pointer };
}
