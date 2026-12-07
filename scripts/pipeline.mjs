#!/usr/bin/env node
/**
 * Threshold Intelligence Suite - 4-stage zero-exfiltration pipeline.
 *
 *   ingest -> model -> synthesize -> build-cleanroom -> publish
 *
 * Every path is resolved at runtime; no drive letters are hardcoded into the
 * project layout (only the documented tool fallbacks are probed).
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const SUITE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PROJECT_ROOT = resolve(SUITE_ROOT, '..', '..');
const LOCAL_DIR = join(PROJECT_ROOT, '.local');
const DOCS_DIR = join(PROJECT_ROOT, 'docs');
const CLEANROOM_DIR = join(LOCAL_DIR, 'cleanroom-dist');
const REPO_OVERLAY_DIR = join(SUITE_ROOT, 'templates', 'cockpit-repo');
const SCF_DIR = join(LOCAL_DIR, 'tencent-scf-bundle');
const PUBLISH_STATE = join(LOCAL_DIR, 'publish-state.json');
const MANIFEST_PATH = join(DOCS_DIR, 'data', 'manifest.json');

const DEFAULT_REPO = 'https://github.com/yuxuan6426/threshold-cockpit.git';
const DEFAULT_BRANCH = 'main';
const GIT_NAME = '缪雨轩';
const GIT_EMAIL = 'yuxuan6426@foxmail.com';
const DEFAULT_AGENT_HARNESS = 'scheduled automation';
const DEFAULT_AGENT_MODEL = 'not applicable (scheduled automation)';

function commitAgentTrailers() {
  const entries = [
    ['THRESHOLD_AGENT_HARNESS', process.env.THRESHOLD_AGENT_HARNESS || DEFAULT_AGENT_HARNESS],
    ['THRESHOLD_AGENT_MODEL', process.env.THRESHOLD_AGENT_MODEL || DEFAULT_AGENT_MODEL],
  ];
  for (const [name, value] of entries) {
    if (/[\r\n]/.test(value) || !value.trim()) {
      throw new Error(name + ' must be a non-empty single-line value');
    }
  }
  return entries.map(([name, value]) => name.endsWith('HARNESS')
    ? 'Agent-Harness: ' + value.trim()
    : 'Agent-Model: ' + value.trim());
}

const SCF_INDEX_JS = [
  "'use strict';",
  "const fs = require('fs');",
  "const path = require('path');",
  '',
  'const PUBLIC_DIR = path.join(__dirname, "public");',
  'const MIME = {',
  '  ".html": "text/html; charset=utf-8",',
  '  ".js": "application/javascript; charset=utf-8",',
  '  ".css": "text/css; charset=utf-8",',
  '  ".json": "application/json; charset=utf-8",',
  '  ".woff": "font/woff",',
  '  ".png": "image/png",',
  '  ".svg": "image/svg+xml",',
  '  ".txt": "text/plain; charset=utf-8",',
  '};',
  '',
  'exports.main_handler = async (event) => {',
  '  let pathname = "/";',
  '  if (event && typeof event === "object") {',
  '    pathname = event.path || (event.requestContext && event.requestContext.path) || "/";',
  '    if (event.queryString && event.queryString.path) pathname = event.queryString.path;',
  '  }',
  '  if (typeof pathname !== "string") return { statusCode: 400, body: "Bad Request" };',
  '  pathname = pathname.split(String.fromCharCode(92)).join("/");',
  '  let file = path.resolve(PUBLIC_DIR, "." + (pathname.startsWith("/") ? pathname : "/" + pathname));',
  '  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + path.sep)) return { statusCode: 403, body: "Forbidden" };',
  '  if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = path.join(file, "index.html");',
  '  if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return { statusCode: 404, body: "Not Found" };',
  '  const ext = path.extname(file).toLowerCase();',
  '  return {',
  '    statusCode: 200,',
  '    headers: { "Content-Type": MIME[ext] || "application/octet-stream" },',
  '    body: fs.readFileSync(file).toString("base64"),',
  '    isBase64Encoded: true,',
  '  };',
  '};',
  '',
].join('\n');

const SCF_SERVERLESS_YML = [
  'component: scf',
  'name: threshold-cockpit',
  '',
  'inputs:',
  '  name: threshold-cockpit',
  '  src: ./',
  '  handler: index.main_handler',
  '  runtime: Nodejs18.15',
  '  memorySize: 256',
  '  timeout: 30',
  '  region: ap-shanghai',
  '  events:',
  '    - apigw:',
  '        parameters:',
  '          endpoints:',
  '            - path: /',
  '              method: GET',
  '              enableCORS: true',
  '',
].join('\n');

function log(stage, message) {
  process.stdout.write('[' + stage + '] ' + message + '\n');
}

function resolvePython() {
  const candidates = [
    join(PROJECT_ROOT, '.conda', 'env', 'python.exe'),
    'C:/ProgramData/miniconda3/python.exe',
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return 'python';
}

function resolveMatlab() {
  const fromEnv = process.env.MATLAB_EXE;
  if (fromEnv && existsSync(fromEnv)) return fromEnv;
  const candidate = 'C:/Program Files/MATLAB/R2021b/bin/matlab.exe';
  if (existsSync(candidate)) return candidate;
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['matlab'], { encoding: 'utf8' });
  if (probe.status === 0 && probe.stdout && probe.stdout.trim()) {
    return probe.stdout.trim().split(/\r?\n/)[0];
  }
  return null;
}

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { cwd: PROJECT_ROOT, encoding: 'utf8', ...opts });
  if (res.error) throw new Error(cmd + ' could not start: ' + res.error.message);
  if (res.status !== 0) {
    throw new Error(
      cmd + ' ' + args.join(' ') + ' exited with ' + res.status + '\n' + (res.stdout || '') + '\n' + (res.stderr || ''),
    );
  }
  return (res.stdout || '').trim();
}

function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (_) {
    return fallback;
  }
}

function currentRevision() {
  const manifest = readJson(MANIFEST_PATH, {});
  return manifest.revision || '';
}

function effectiveContentRevision(root = CLEANROOM_DIR) {
  const hash = createHash('sha256');
  const visit = (dir, prefix = '') => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const relative = prefix ? prefix + '/' + name : name;
      const info = statSync(path);
      if (info.isDirectory()) visit(path, relative);
      else {
        const content = readFileSync(path);
        let stableContent = content;
        if (relative === 'data/manifest.json') {
          const manifest = JSON.parse(content.toString('utf8'));
          delete manifest.built_at;
          if (manifest.snapshot) delete manifest.snapshot.verified_at;
          stableContent = Buffer.from(JSON.stringify(manifest));
        }
        hash.update(relative + '\0');
        hash.update(stableContent);
        hash.update('\0');
      }
    }
  };
  visit(root);
  if (existsSync(REPO_OVERLAY_DIR)) {
    visit(REPO_OVERLAY_DIR, '__repo_overlay__');
  }
  return hash.digest('hex');
}

function readPublishState() {
  return readJson(PUBLISH_STATE, {});
}

function writePublishState(state) {
  mkdirSync(LOCAL_DIR, { recursive: true });
  writeFileSync(PUBLISH_STATE, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function writeTencentBundle() {
  rmSync(SCF_DIR, { recursive: true, force: true });
  mkdirSync(join(SCF_DIR, 'public'), { recursive: true });
  cpSync(CLEANROOM_DIR, join(SCF_DIR, 'public'), { recursive: true });
  writeFileSync(join(SCF_DIR, 'index.js'), SCF_INDEX_JS, 'utf8');
  writeFileSync(join(SCF_DIR, 'serverless.yml'), SCF_SERVERLESS_YML, 'utf8');
}

/* ------------------------------ stages ------------------------------ */

function status() {
  const pythonExe = resolvePython();
  const matlabExe = resolveMatlab();
  const pythonProbe = spawnSync(pythonExe, ['--version'], { encoding: 'utf8' });
  const summary = {
    suiteRoot: SUITE_ROOT,
    projectRoot: PROJECT_ROOT,
    pythonExe,
    pythonAvailable: pythonProbe.status === 0,
    matlabExe,
    matlabAvailable: Boolean(matlabExe),
    currentRevision: currentRevision(),
    publishState: readPublishState(),
  };
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  return summary;
}

function ingest(online) {
  const py = resolvePython();
  const args = ['scripts/refresh.py'];
  if (!online) args.push('--offline');
  args.push('--json');
  log('ingest', 'refreshing the local vault (' + (online ? 'online' : 'offline') + ')');
  return run(py, args);
}

function model(withMatlab) {
  const py = resolvePython();
  const matlabExe = resolveMatlab();
  if (withMatlab) {
    const source = join(PROJECT_ROOT, 'data', 'hzdata');
    const required = ['catalog/tables.jsonl', 'analysis/raw-details', 'analysis/enterprise/raw-details'];
    if (!matlabExe || !required.every((entry) => existsSync(join(source, entry)))) {
      log('model', 'MATLAB or restored input missing; using the checked-in MATLAB baseline');
    }
    else {
      log('model', 'running isolated MATLAB recomputation');
      mkdirSync(LOCAL_DIR, { recursive: true });
      const workspace = mkdtempSync(join(LOCAL_DIR, 'matlab-run-'));
      try {
        const input = join(workspace, 'hzdata');
        cpSync(source, input, { recursive: true });
        const matlabPath = input.replaceAll('\\', '/').replaceAll("'", "''");
        const batch = "addpath('scripts'); recompute_hzdata('" + matlabPath + "')";
        const wait = process.platform === 'win32' ? ['-wait'] : [];
        run(matlabExe, [...wait, '-batch', batch]);
        log('model', 'MATLAB verification passed');
      } finally {
        rmSync(workspace, { recursive: true, force: true });
      }
    }
  }
  log('model', 'mining the journal bundle');
  return run(py, ['scripts/mine_hzdata.py']);
}

function synthesize(online) {
  const py = resolvePython();
  log('synthesize', 'refreshing Bocha news matching and the 24 executive Q&A cards');
  if (online) log('synthesize', run(py, ['scripts/refresh_bocha_seed.py']));
  return run(py, ['scripts/mine_hzdata.py']);
}

function buildCleanroom() {
  const py = resolvePython();
  log('cleanroom', 'rendering the public command screen');
  const built = run(py, ['scripts/build.py']);
  log('cleanroom', 'packaging self-hosted font subsets');
  run(py, ['scripts/fonts.py']);

  rmSync(CLEANROOM_DIR, { recursive: true, force: true });
  mkdirSync(CLEANROOM_DIR, { recursive: true });
  cpSync(DOCS_DIR, CLEANROOM_DIR, { recursive: true });
  const publicManifestPath = join(CLEANROOM_DIR, 'data', 'manifest.json');
  const publicManifest = readJson(publicManifestPath, {});
  publicManifest.static_only = true;
  writeFileSync(publicManifestPath, JSON.stringify(publicManifest, null, 2) + '\n', 'utf8');
  log('cleanroom', 'copied docs/ to .local/cleanroom-dist/');

  log('cleanroom', 'number consistency gate');
  const numbers = run(py, ['scripts/audit_numbers.py']);
  log('cleanroom', 'zero-exfiltration gate (docs)');
  const docsGate = run(py, ['scripts/audit_cleanroom.py', DOCS_DIR]);
  log('cleanroom', 'zero-exfiltration gate (cleanroom-dist)');
  const distGate = run(py, ['scripts/audit_cleanroom.py', CLEANROOM_DIR]);
  writeTencentBundle();
  log('cleanroom', 'staged the audited Tencent SCF bundle');

  const summary = {
    status: 'ok',
    revision: currentRevision(),
    cleanroomDir: CLEANROOM_DIR,
    scfBundleDir: SCF_DIR,
    gates: { numbers, docs: docsGate, cleanroomDist: distGate },
    build: built,
  };
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
  return summary;
}

function publishGithubPages({ repo, branch, dryRun, revision }) {
  const staging = mkdtempSync(join(tmpdir(), 'threshold-pages-'));
  const ref = 'refs/heads/' + branch;
  const git = (args) => run('git', args, { cwd: staging });
  try {
    git(['init', '-b', branch]);
    git(['config', 'user.name', GIT_NAME]);
    git(['config', 'user.email', GIT_EMAIL]);
    const message = 'Publish Threshold intelligence cockpit (' + revision + ')\n\n' + commitAgentTrailers().join('\n');
    const hasRemoteBranch = !dryRun && Boolean(git(['ls-remote', '--heads', repo, ref]));
    if (hasRemoteBranch) {
      git(['fetch', '--no-tags', repo, ref]);
      // Read the public parent into the index without checking out any of its files.
      git(['update-ref', 'HEAD', 'FETCH_HEAD']);
      git(['read-tree', 'HEAD']);
    }

    cpSync(CLEANROOM_DIR, staging, { recursive: true });
    if (existsSync(REPO_OVERLAY_DIR)) {
      cpSync(REPO_OVERLAY_DIR, staging, { recursive: true });
    }
    writeFileSync(join(staging, '.nojekyll'), '', 'utf8');
    git(['add', '-A']);
    if (hasRemoteBranch && !git(['diff', '--cached', '--name-only'])) {
      return { pushed: false, reason: 'already-current' };
    }
    git(['commit', '-m', message]);
    if (dryRun) return { pushed: false, dryRun: true };
    git(['push', repo, 'HEAD:' + ref]);
    return { pushed: true, basedOnExistingBranch: hasRemoteBranch };
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

function publishTencentCloud({ revision }) {
  writeTencentBundle();
  const receipt = {
    status: 'ready-to-deploy',
    revision,
    bundleDir: SCF_DIR,
    publicDir: join(SCF_DIR, 'public'),
    handler: 'index.main_handler',
    commands: ['cd .local/tencent-scf-bundle && serverless deploy'],
  };
  writeFileSync(join(SCF_DIR, 'deploy-receipt.json'), JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  const edgeone = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['edgeone'], { encoding: 'utf8' });
  if (edgeone.status === 0) {
    log('publish', 'edgeone CLI detected - deploying');
    run('edgeone', ['deploy', join(SCF_DIR, 'public')]);
    receipt.status = 'deployed';
  }
  return receipt;
}

function publishLocalDir({ outDir }) {
  const dest = resolve(outDir);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  cpSync(CLEANROOM_DIR, dest, { recursive: true });
  return { dest };
}

function publish(values) {
  const target = values.target || 'github-pages';
  const repo = values.repo || DEFAULT_REPO;
  const branch = values.branch || DEFAULT_BRANCH;
  const destination = target === 'github-pages'
    ? repo + '#' + branch
    : target === 'local-dir'
      ? resolve(values['out-dir'] || join(LOCAL_DIR, 'published'))
      : target;
  const targetKey = target + ':' + destination;
  const state = readPublishState();
  const previous = (state[targetKey] || {}).lastRevision || '';

  // Rebuild first: manifest revisions omit presentation-only changes.
  buildCleanroom();
  const revision = effectiveContentRevision();
  if (previous === revision && !values.force && !values['dry-run']) {
    const noop = { published: false, reason: 'no-effective-change', revision };
    process.stdout.write(JSON.stringify(noop) + '\n');
    return noop;
  }

  let detail = {};
  if (target === 'github-pages') {
    detail = publishGithubPages({ repo, branch, dryRun: Boolean(values['dry-run']), revision });
  } else if (target === 'tencent-cloud') {
    detail = publishTencentCloud({ revision });
  } else if (target === 'local-dir') {
    detail = publishLocalDir({ outDir: values['out-dir'] || join(LOCAL_DIR, 'published') });
  } else {
    throw new Error('Unsupported publish target: ' + target);
  }

  const published = target !== 'github-pages' || detail.pushed;
  const result = { published, target, revision, detail };
  if (published || detail.reason === 'already-current') {
    state[targetKey] = { lastRevision: revision, publishedAt: new Date().toISOString() };
    writePublishState(state);
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  return result;
}

/* ------------------------------ entry ------------------------------ */

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    target: { type: 'string' },
    repo: { type: 'string' },
    branch: { type: 'string' },
    'out-dir': { type: 'string' },
    'dry-run': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
    online: { type: 'boolean', default: false },
    'with-matlab': { type: 'boolean', default: false },
    'publish-target': { type: 'string' },
    help: { type: 'boolean', short: 'h', default: false },
  },
});

const command = positionals[0] || 'status';

if (values.help) {
  process.stdout.write(
    'Usage: node scripts/pipeline.mjs <status|ingest|model|synthesize|build-cleanroom|publish|run> [options]\n',
  );
  process.exit(0);
}

try {
  if (command === 'status') status();
  else if (command === 'ingest') process.stdout.write(ingest(values.online) + '\n');
  else if (command === 'model') process.stdout.write(model(values['with-matlab']) + '\n');
  else if (command === 'synthesize') process.stdout.write(synthesize(values.online) + '\n');
  else if (command === 'build-cleanroom') buildCleanroom();
  else if (command === 'publish') publish(values);
  else if (command === 'run') {
    ingest(values.online);
    model(values['with-matlab']);
    synthesize(values.online);
    if (values['publish-target']) publish({ ...values, target: values['publish-target'] });
    else buildCleanroom();
  } else {
    throw new Error('Unknown subcommand: ' + command);
  }
} catch (err) {
  process.stderr.write('[pipeline] FAILED: ' + err.message + '\n');
  process.exitCode = 1;
}
