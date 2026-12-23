import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export function validatePublicRelativePath(file) {
  const parts = String(file).split('/');
  if (!parts.length || parts.some((part) => !part || part === '.' || part === '..' || /[\\:]/u.test(part))) {
    throw new Error('Invalid public manifest file path: ' + file);
  }
  return parts;
}

export async function readPublicFile(root, file) {
  const parts = validatePublicRelativePath(file);
  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const stat = await lstat(current);
    if (stat.isSymbolicLink()) {
      throw new Error('Symbolic links are forbidden in public manifests: ' + file);
    }
    if (index === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()) {
      throw new Error('Unexpected public file type: ' + file);
    }
  }
  return readFile(current);
}

export async function writePublicFile(root, file, bytes) {
  validatePublicRelativePath(file);
  const path = join(root, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes);
}

export async function assertPublicTree(root, manifest, { allowPartial = false } = {}) {
  const pending = new Set(manifest);
  async function walk(dir, prefix = '') {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) {
        throw new Error('Unexpected symbolic link in release tree: ' + prefix + entry.name);
      }
      const file = prefix + entry.name;
      if (entry.isDirectory() && manifest.some((name) => name.startsWith(file + '/'))) {
        await walk(join(dir, entry.name), file + '/');
      } else if (!entry.isFile() || (await lstat(join(dir, entry.name))).nlink !== 1 || !pending.delete(file)) {
        throw new Error('Unexpected unmanifested release entry: ' + file);
      }
    }
  }
  const rootStat = await lstat(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) {
    throw new Error('Invalid release root directory: ' + root);
  }
  await walk(root);
  if (!allowPartial && pending.size) {
    throw new Error('Missing declared release files: ' + [...pending].join(', '));
  }
}
