import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

export const PAGES_BRANCH = 'gh-pages';
const home = fileURLToPath(new URL('../', import.meta.url));
const policy = JSON.parse(readFileSync(join(home, 'configs/cleanroom-policy.example.json'), 'utf8'));
export const readerFiles = Object.freeze(policy.allowed_web_files.slice().sort());
const marker = '.nojekyll';
const required = readerFiles.filter(file => file !== marker);
const companion = ['guide/course.js', 'guide/entries.js', 'agent.json', 'llms.txt', 'llms-full.txt'];
if (readerFiles.length !== 20 || new Set(readerFiles).size !== 20 || required.length !== 19
    || required.some(file => !/^[\w-]+(?:\/[\w-]+)*\.(?:html|woff|txt|css|js|json)$/u.test(file))) {
  throw new Error('Review the reader manifest.');
}

export function checkTarget(target, repo, branch) {
  if (!['github-pages', 'local-dir', 'tencent-cloud'].includes(target)) throw new Error('Unknown publication target.');
  if (target !== 'github-pages') return;
  if (branch !== PAGES_BRANCH) throw new Error('GitHub Pages publishes only to gh-pages.');
  if (typeof repo !== 'string' || !repo.trim() || /[\r\n]/u.test(repo) || repo.startsWith('-')) {
    throw new Error('Specify a repository.');
  }
  const github = /^(?:https:\/\/github\.com\/|git@github\.com:)[\w.-]+\/[\w.-]+$/iu;
  if (!github.test(repo) && !isAbsolute(repo)) {
    throw new Error('Use a GitHub HTTPS or SSH address without credentials, or an absolute local repository path.');
  }
}

// A site may also have an independently maintained guide. It is never copied
// from the production directory. The list here applies only to reader payloads.
function inventory(root, allowed) {
  const found = [];
  function walk(path, prefix) {
    const info = lstatSync(path);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Expected an ordinary directory.');
    for (const name of readdirSync(path)) {
      const full = join(path, name);
      const entry = lstatSync(full);
      const rel = prefix + name;
      if (entry.isDirectory() && !entry.isSymbolicLink() && allowed.some(x => x.startsWith(rel + '/'))) {
        walk(full, rel + '/');
      } else if (entry.isFile() && entry.nlink === 1 && allowed.includes(rel)) {
        found.push(rel);
      } else throw new Error('Unmanaged or linked file in the selected directory. Choose a clean destination.');
    }
  }
  walk(root, '');
  return found.sort();
}

export function requireReader(dir, { published = false } = {}) {
  const found = inventory(dir, readerFiles);
  if (required.some(name => !found.includes(name)) || (published && !found.includes(marker))) {
    throw new Error('Missing reader files. Check the cleanroom manifest.');
  }
  if (found.includes(marker) && lstatSync(join(dir, marker)).size !== 0) throw new Error('Expected an empty .nojekyll.');
  const manifest = JSON.parse(readFileSync(join(dir, 'data/manifest.json'), 'utf8'));
  if (!manifest?.revision || !manifest.snapshot?.date || (published && manifest.static_only !== true)) {
    throw new Error('Check the published revision, snapshot and static mode.');
  }
  return manifest;
}

function stableManifest(input) {
  const manifest = JSON.parse(String(input));
  delete manifest.built_at;
  if (manifest.snapshot) delete manifest.snapshot.verified_at;
  return JSON.stringify(manifest);
}

export function effectiveContentRevision(root) {
  requireReader(root, { published: true });
  const hash = createHash('sha256');
  for (const name of readerFiles) {
    const bytes = readFileSync(join(root, name));
    hash.update(name + '\0');
    hash.update(name === 'data/manifest.json' ? stableManifest(bytes) : bytes);
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function managedDirectory(root, paths) {
  const folder = resolve(root);
  if (!existsSync(folder)) mkdirSync(folder, { recursive: true });
  if (realpathSync(folder) !== folder) throw new Error('Choose a direct local path.');
  return inventory(folder, paths);
}

export function copyReader(source, destination, { prepared = false, replace = false, previous = '' } = {}) {
  const from = realpathSync(source);
  const to = resolve(destination);
  const manifest = requireReader(from, { published: prepared });
  if (from === to) throw new Error('Use a separate destination directory.');
  const contents = managedDirectory(to, readerFiles);
  if (contents.length && !replace) {
    if (!previous || effectiveContentRevision(to) !== previous) throw new Error('Local files changed. Use a new output directory.');
  }
  for (const file of required) {
    mkdirSync(dirname(join(to, file)), { recursive: true });
    copyFileSync(join(from, file), join(to, file));
  }
  writeFileSync(join(to, marker), '');
  if (!prepared) {
    manifest.static_only = true;
    writeFileSync(join(to, 'data/manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  }
  requireReader(to, { published: true });
  return { dest: to };
}

// The CLI owns only these 20 paths. git read-tree loads the parent into the
// index without placing, deleting or executing its other files on disk.
export function publishGithubPages({ directory, repo, branch = PAGES_BRANCH, dryRun = false, revision, name, email, trailers = [] }) {
  checkTarget('github-pages', repo, branch);
  if (effectiveContentRevision(directory) !== revision) throw new Error('Build changed after verification.');
  const temp = realpathSync(tmpdir());
  const staging = mkdtempSync(join(temp, 'threshold-pages-'));
  const ref = 'refs/heads/' + PAGES_BRANCH;
  const nullPath = process.platform === 'win32' ? 'NUL' : '/dev/null';
  const gitEnv = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR', 'GIT_OBJECT_DIRECTORY']) delete gitEnv[key];
  const git = args => {
    try {
      return execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.hooksPath=' + nullPath, ...args], {
        cwd: staging, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', windowsHide: true,
        env: gitEnv,
      }).trimEnd();
    } catch (error) {
      throw new Error('git ' + args[0] + ' failed (exit ' + (error.status ?? 'unknown') + '). Check the repository and branch state.');
    }
  };
  try {
    git(['init', '-b', PAGES_BRANCH]);
    git(['config', 'user.name', name]);
    git(['config', 'user.email', email]);
    const basedOnExistingBranch = !dryRun && !!git(['ls-remote', '--heads', repo, ref]);
    let existing = [];
    if (basedOnExistingBranch) {
      git(['fetch', '--no-tags', repo, ref]);
      git(['update-ref', 'HEAD', 'FETCH_HEAD']);
      git(['read-tree', 'HEAD']);
      existing = git(['ls-tree', '-r', '--name-only', 'HEAD']).split('\n');
    }
    const paths = [...readerFiles];
    for (const file of readerFiles) {
      const dest = join(staging, file);
      mkdirSync(dirname(dest), { recursive: true });
      copyFileSync(join(directory, file), dest);
    }
    if (!basedOnExistingBranch) {
      copyFileSync(join(home, 'templates/cockpit-repo/LICENSE'), join(staging, 'LICENSE'));
      paths.push('LICENSE');
    }
    git(['add', '--', ...paths]);
    const blobs = git(['hash-object', '--no-filters', '--', ...paths]).split('\n');
    const staged = new Map(git(['ls-files','--stage','--',...paths]).split('\n').map(line => {
      const [meta, file] = line.split('\t');
      return [file, meta.split(' ')[1]];
    }));
    if (blobs.length !== paths.length || paths.some((file,i) => staged.get(file) !== blobs[i])) {
      throw new Error('Staged content differs from the approved bytes.');
    }
    if (basedOnExistingBranch) {
      if (existing.includes('data/manifest.json')
          && stableManifest(git(['show', 'HEAD:data/manifest.json'])) === stableManifest(git(['show', ':data/manifest.json']))) {
        git(['reset', '-q', 'HEAD', '--', 'data/manifest.json']);
      }
      const diff = git(['diff', '--cached', '--name-only']).split('\n').filter(Boolean);
      if (diff.some(file => !readerFiles.includes(file))) throw new Error('Publication must stay within the reader manifest.');
      if (!diff.length) return { pushed: false, reason: 'already-current' };
      if (existing.includes('guide/course.js')) {
        // The public edition has versioned source, exercises and display data.
        // A data revision must go through its coordinated edition check.
        if (diff.some(file => file.startsWith('data/'))) throw new Error('Refresh the reader, guide and citations together. Run tools/edition.mjs check-pages in the reader repository.');
        git(['fetch', '--no-tags', repo, 'refs/heads/main']);
        const reviewed = [...readerFiles, 'LICENSE', ...companion.filter(x => !x.startsWith('guide/'))];
        if (reviewed.some(file => !existing.includes(file)) || git(['diff','--cached','--name-only','FETCH_HEAD','--',...reviewed])) {
          throw new Error('Reader sources and reviewed edition differ. Run tools/edition.mjs check-pages in the reader repository.');
        }
      }
    }
    const message = 'Publish Threshold intelligence cockpit (' + revision + ')\n\n' + trailers.join('\n');
    git(['commit', '-m', message]);
    if (dryRun) return { pushed: false, dryRun: true, branch, files: paths.length };
    git(['push', repo, 'HEAD:' + ref]);
    return { pushed: true, basedOnExistingBranch, commit: git(['rev-parse', 'HEAD']), branch };
  } finally {
    if (dirname(staging) === temp && realpathSync(staging) === staging && !lstatSync(staging).isSymbolicLink()) {
      rmSync(staging, { recursive: true, force: true });
    }
  }
}
