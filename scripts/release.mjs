import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPublicTree, readPublicFile, writePublicFile } from '../src/kernel/manifest-guard.mjs';
import { sha256Bytes } from '../src/kernel/receipt-contract.mjs';
import { createZipArchive, extractZipArchive } from '../src/kernel/zip-archive.mjs';
import { sourceFiles, staticFiles } from './public-files.mjs';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const output = join(root, 'out', 'release');
await mkdir(output, { recursive: true });

const { name: pkgName, version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
if (!/^\d+\.\d+\.\d+$/u.test(version)) throw new Error('Expected semver release version.');
const tag = 'v' + version;
const folder = await mkdtemp(join(output, tag + '-'));
const stagedWorkspace = join(folder, 'workspace');
await mkdir(stagedWorkspace);

for (const file of sourceFiles) {
  await writePublicFile(stagedWorkspace, file, await readPublicFile(root, file));
}

const sums = [];
for (const [kind, tree, manifest] of [['workspace', stagedWorkspace, sourceFiles], ['static', join(root, 'dist'), staticFiles]]) {
  await assertPublicTree(tree, manifest);
  const entries = Object.fromEntries(await Promise.all(
    [...manifest].sort().map(async (file) => [file, await readPublicFile(tree, file)]),
  ));
  const zipBytes = createZipArchive(entries);
  const extracted = extractZipArchive(zipBytes);
  if (Object.keys(extracted).length !== manifest.length || manifest.some((f) => !extracted[f] || !entries[f].equals(extracted[f]))) {
    throw new Error('Archive round-trip integrity check failed: ' + kind);
  }
  const filename = `${pkgName}-${kind}-${tag}.zip`;
  await writeFile(join(folder, filename), zipBytes);
  sums.push(`${sha256Bytes(zipBytes)}  ${filename}`);
}

await writeFile(join(folder, 'SHA256SUMS.txt'), sums.join('\n') + '\n', 'utf8');
console.log(folder);
