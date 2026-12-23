// Read-only parity check. Run after building the local samples. The website
// is a separate checkout of this repository's gh-pages branch.
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { lstat, readdir, realpath } from 'node:fs/promises';
import { readPublicFile, assertPublicTree } from '../src/kernel/manifest-guard.mjs';
import { staticFiles } from './public-files.mjs';
const root = resolve(fileURLToPath(new URL('../',import.meta.url)));
const input = process.argv[2];
const expect = (ok, message) => { if (!ok) throw new Error(message); };

async function check() {
  expect(input && process.argv.length === 3, 'Usage: node scripts/check-site.mjs <separate-site-directory>');
  const site = await realpath(resolve(input));
  expect(site !== await realpath(root), 'Use the separate gh-pages directory.');
  const approved = ['.nojekyll','agent.json','llms.txt','llms-full.txt','LICENSE','NOTICE',
    'case.json','app.js','course.js','entries.js','index.html','styles.css','samples'];
  const entries = (await readdir(site)).filter(f=>f!=='.git');
  expect(entries.length===approved.length && entries.every(f=>approved.includes(f)), 'Check the site root manifest.');
  const read = path => readPublicFile(site,path);
  const text = async path => (await read(path)).toString('utf8').replace(/\r\n/gu,'\n');
  expect((await read('.nojekyll')).length===0, 'Expect empty .nojekyll.');
  await assertPublicTree(join(site,'samples'),staticFiles);
  const direct = ['agent.json','llms.txt','llms-full.txt','LICENSE','NOTICE'].map(file=>[file,file]);
  for (const [to,from] of [...direct,['case.json','examples/trade-evidence-case.json'],
    ...staticFiles.map(file=>['samples/'+file,'dist/'+file])]) {
    const info = await lstat(join(site,to));
    expect(info.nlink === 1 && (await read(to)).equals(await readPublicFile(root,from)), 'Compare ' + to);
  }
  const sample = JSON.parse(await text('case.json'));
  expect(sample.synthetic === true, 'Use only the fictional case on this site.');
  const data = JSON.parse(await text('agent.json'));
  const tasks = await text('entries.js');
  expect(tasks.startsWith('window.ENTRIES = ') && tasks.trim().endsWith(';'), 'Review the lookup script.');
  const payload = JSON.parse(tasks.trim().slice('window.ENTRIES = '.length,-1));
  expect(JSON.stringify(payload)===JSON.stringify(data.tasks), 'Synchronize task records.');
  const script = await text('course.js');
  const browser = execFileSync(process.execPath,['scripts/case-lab.mjs','browser'],{cwd:root,encoding:'utf8',windowsHide:true});
  expect(script.endsWith(browser) && script.indexOf('window.ThresholdEvidence =')===script.length-browser.length,
    'Regenerate the pure browser module with scripts/case-lab.mjs browser.');
  const prefix = script.slice(0,-browser.length).trim();
  expect(prefix.startsWith('window.COURSE = ') && prefix.endsWith(';'), 'Review course metadata.');
  const meta=JSON.parse(prefix.slice('window.COURSE = '.length,-1));
  const html=await text('index.html');
  expect(meta.repo===data.repository, 'Check project URL.');
  for (const asset of ['app.js','course.js','entries.js','styles.css']) {
    expect(html.includes('"'+asset+'"') && (await text(asset)).length, 'Check ' + asset);
  }
  console.log(JSON.stringify({ok:true, tasks:payload.length, samples:staticFiles.length, branch:'gh-pages'}));
}
try { await check(); } catch (error) { console.error(error.message);process.exitCode=1; }
