import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { scratch, put, cli } from './helpers.mjs';
import { checkTarget, copyReader, effectiveContentRevision, publishGithubPages, readerFiles } from '../scripts/publication.mjs';

const marker = { revision:'fixture-r1', snapshot:{date:'2026-12-07'}, static_only:true };
function fakeReader(dir, data = marker) {
  for (const file of readerFiles) {
    put(join(dir, file), file === 'data/manifest.json' ? JSON.stringify(data) :
      file === '.nojekyll' ? '' : file.endsWith('.json') ? '{}' : 'fixture ' + file);
  }
}

test('only gh-pages may be a Pages destination, including in the combined run', () => {
  for (const branch of ['main', 'master','refs/heads/main','', 'topic']) {
    assert.throws(() => checkTarget('github-pages', 'https://github.com/example/reader', branch), /only to gh-pages/u);
  }
  for (const args of [['run','--publish-target','github-pages'], ['publish']]) {
    const invalid = cli('scripts/pipeline.mjs', ...args, '--branch', 'main', '--dry-run');
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /only to gh-pages/u);
  }
  checkTarget('github-pages', 'https://github.com/example/reader.git', 'gh-pages');
});

test('cleanroom output stays inside the reviewed set and keeps manual work intact', t => {
  const tmp = scratch(t);
  const src = join(tmp,'reader'), output = join(tmp,'result');
  fakeReader(src);
  copyReader(src,output);
  const previous = effectiveContentRevision(output);
  put(join(output,'index.html'),'work in progress');
  assert.throws(() => copyReader(src,output,{previous}), /Local files changed/u);
  assert.equal(readFileSync(join(output,'index.html'),'utf8'),'work in progress');
  put(join(output,'notes.md'),'keep');
  assert.throws(() => copyReader(src,output,{replace:true}),/Unmanaged/u);
  assert.equal(readFileSync(join(output,'notes.md'),'utf8'),'keep');
  put(join(src, 'notes.md'), 'unpublished');
  assert.throws(() => effectiveContentRevision(src),/Unmanaged/u);
});

test('publish to a temporary bare repository, then update it without replacing its guide or history', t => {
  const tmp = scratch(t), repo = join(tmp,'remote.git'), clone = join(tmp,'seed'), directory = join(tmp,'public');
  const name = 'Local fixture', email = 'fixture@example.invalid';
  const nullDevice = process.platform === 'win32' ? 'NUL' : '/dev/null';
  // No access to external Git remotes, user hooks or credentials.
  Object.assign(process.env, { GIT_ALLOW_PROTOCOL:'file', GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:nullDevice,
    GIT_TERMINAL_PROMPT:'0', GIT_AUTHOR_NAME:name, GIT_AUTHOR_EMAIL:email, GIT_COMMITTER_NAME:name, GIT_COMMITTER_EMAIL:email });
  const git = (cwd,...args) => execFileSync('git',['-c','core.autocrlf=false','-c','core.hooksPath=' + nullDevice,...args],
    {cwd,stdio:['ignore','pipe','pipe'],windowsHide:true,encoding:'utf8',timeout:25000}).trim();
  const read = (...args) => git(repo,...args);
  const tip = ref => read('rev-parse',ref);
  const publish = (options={}) => publishGithubPages({
    directory, repo, revision:effectiveContentRevision(directory), name, email, ...options,
  });
  fakeReader(directory);
  assert.equal(publish({dryRun:true}).pushed,false);
  assert.equal(existsSync(repo),false);
  git(tmp,'init','--bare','--initial-branch=main',repo);
  git(tmp,'init','--initial-branch=main',clone);
  put(join(clone,'notes.txt'),'source');
  const save = branch => {
    git(clone,'add','--','.');
    git(clone,'commit','-m','Local fixture');
    git(clone,'push',repo,'HEAD:refs/heads/'+branch);
    return tip(branch);
  };
  const main = save('main');
  const first = publish();
  assert.equal(first.branch,'gh-pages');
  assert.equal(first.basedOnExistingBranch,false);
  assert.equal(tip('gh-pages'),first.commit);
  assert.equal(read('rev-list','--count','gh-pages'), '1');
  assert.ok(read('show','gh-pages:LICENSE').length > 100);
  assert.ok(!read('ls-tree','-r','--name-only','gh-pages').includes('notes.txt'));

  git(clone,'fetch',repo,'refs/heads/gh-pages');
  git(clone,'checkout','-b','gh-pages','FETCH_HEAD');
  const other = ['guide/index.html', 'agent.json', 'llms.txt', 'LICENSE', 'CNAME'];
  for (const file of other) put(join(clone,file),'retained ' + file);
  const start = save('gh-pages');
  put(join(directory,'index.html'),'edited viewer');
  const next = publish();
  assert.ok(next.pushed && next.basedOnExistingBranch);
  assert.equal(tip('gh-pages^'),start);
  assert.equal(read('show','gh-pages:index.html'),'edited viewer');
  for (const file of other) assert.equal(read('show','gh-pages:' + file),'retained '+ file);
  put(join(directory,'data/manifest.json'),JSON.stringify({...marker,built_at:'2026-12-18'}));
  assert.equal(publish().reason,'already-current');
  assert.equal(tip('gh-pages'),next.commit);

  git(clone,'fetch',repo,'refs/heads/gh-pages');
  git(clone,'merge','--ff-only','FETCH_HEAD');
  put(join(clone,'guide/course.js'),'edition-specific');
  const guided = save('gh-pages');
  put(join(directory,'data/manifest.json'),JSON.stringify({ ...marker, revision:'fixture-r2' }));
  assert.throws(() => publish(), /guide and citations together/u);
  assert.equal(tip('gh-pages'),guided);
  assert.equal(tip('main'),main);
});
