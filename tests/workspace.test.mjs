import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cli, root, put, scratch } from './helpers.mjs';
import { verifyUpstreamReceipt } from '../src/kernel/receipt-contract.mjs';
import { auditDomainVariant, CELL_META, compileDeliverable, renderDeliverableHtml } from '../src/domain.mjs';
import { verifyHarnessLinks, mountHarnessLinks } from '../src/kernel/harness-linker.mjs';
import { assertPublicTree, readPublicFile } from '../src/kernel/manifest-guard.mjs';
import { exportCellDeliverable } from '../scripts/export.mjs';
import { sourceFiles } from '../scripts/public-files.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const storePath = join(root, 'examples/store.json');
const sample = join(root,'examples/trade-evidence-case.json');
const variantPath = join(root,'examples/variants/primary-zh-CN.json');

test('case export checks both files and leaves earlier work in place', t => {
  const dir = join(scratch(t),'results');
  const generate = () => cli('scripts/evidence.mjs','--case',sample,'--out-dir',dir,'--lang','en');
  const verify = () => cli('scripts/evidence.mjs','--verify',dir);
  const first = generate();
  assert.equal(first.status, 0, first.stderr);
  assert.deepEqual(readdirSync(dir).sort(), ['decision-brief.md','evidence.json','receipt.json']);
  const check = verify();
  assert.equal(check.status, 0);
  assert.equal(JSON.parse(first.stdout).revision, JSON.parse(check.stdout).revision);
  assert.equal(readFileSync(join(dir,'decision-brief.md'),'utf8').replace(/\r\n/gu,'\n'),
    cli('scripts/case-lab.mjs','brief','harbor','en').stdout.replace(/\r\n/gu,'\n'));
  put(join(dir,'decision-brief.md'),'review notes');
  assert.notEqual(verify().status, 0);
  assert.notEqual(generate().status, 0);
  assert.equal(readFileSync(join(dir,'decision-brief.md'),'utf8'),'review notes');
});

test('receipts require unique files, successful checks, matching length and content', async t => {
  const workspaceRoot = scratch(t);
  const options = { storePath,variantPath,workspaceRoot };
  const first = await exportCellDeliverable({...options,outHtmlPath:join(workspaceRoot,'review/a.html')});
  const next = () => exportCellDeliverable({...options,upstreamReceiptPath:first.receiptPath,outHtmlPath:join(workspaceRoot,'review/b.html')});
  await next();
  const receipt = read(first.receiptPath);
  for (const outputs of [[],null,[{}],[receipt.outputs[0],receipt.outputs[0]],[{...receipt.outputs[0],bytes:0}]]) {
    put(first.receiptPath, JSON.stringify({...receipt, outputs}));
    assert.equal((await verifyUpstreamReceipt(first.receiptPath,{workspaceRoot})).ok, false);
  }
  put(first.receiptPath, JSON.stringify({...receipt, checks:{auditPassed:false}}));
  await assert.rejects(next);
  await assert.rejects(() => exportCellDeliverable({...options,outHtmlPath:join(workspaceRoot,'ambiguous.json')}));
  const duplicate = join(workspaceRoot,'store.json');
  put(duplicate,readFileSync(storePath));
  await assert.rejects(() => exportCellDeliverable({...options,storePath:duplicate,outHtmlPath:join(workspaceRoot,'store.html')}));
  assert.deepEqual(read(duplicate),read(storePath));
});

test('all harness slots are checked before a write, with relocation for standard links only', async t => {
  const home = scratch(t), slug = CELL_META.slug;
  const harnesses = ['a','b'].map(id=>({id,skillRoot:join(home,id)}));
  const standard = {...CELL_META,harnesses,workspaceRoot:join(home,'first')};
  const a = join(home,'a',slug,'SKILL.md'), b = join(home,'b',slug,'SKILL.md');
  put(b,'custom installation');
  await assert.rejects(() => mountHarnessLinks(standard));
  assert.equal(existsSync(a),false);
  assert.equal(readFileSync(b,'utf8'),'custom installation');
  const expected = (await verifyHarnessLinks(standard)).expectedContent;
  put(b,expected);
  await mountHarnessLinks(standard);
  const moved = {...standard,workspaceRoot:join(home,'second')};
  await mountHarnessLinks(moved);
  assert.equal((await verifyHarnessLinks(moved)).ok,true);
  put(join(home,'b',slug,'notes.md'),'keep me');
  await assert.rejects(() => mountHarnessLinks(standard));
  assert.equal(readFileSync(a,'utf8'),readFileSync(b,'utf8'));
  assert.equal(readFileSync(join(home,'b',slug,'notes.md'),'utf8'),'keep me');
});

test('a brief needs unambiguous source IDs and nonempty findings', () => {
  const store = read(storePath), variant = read(variantPath);
  assert.equal(auditDomainVariant(variant,null)[0].rule,'invalid-store');
  assert.equal(auditDomainVariant({...variant,sections:[]},store)[0].rule,'invalid-sections');
  const duplicate = structuredClone(store);
  duplicate.facts.push(duplicate.facts[0]);
  assert.throws(() => compileDeliverable(duplicate,variant));
  const broken = structuredClone(variant);
  broken.sections[0].entries[0].bullets[0].detailId='unavailable';
  assert.throws(() => compileDeliverable(store,broken),/dangling-detail-id/u);
  const product = compileDeliverable(store,variant);
  const bytes = Buffer.from(JSON.stringify(product)+'\n');
  const html = renderDeliverableHtml(product,bytes);
  assert.ok(html.includes(bytes.toString('base64')));
  assert.ok(html.includes('data-detail-id="traceability"'));
  assert.ok(html.includes(product.highlight.metrics[0].label));
});

test('unexpected build entries are preserved and distribution files are all explicit', async t => {
  const home = scratch(t);
  put(join(home,'notes.md'),'preserve');
  await assert.rejects(() => assertPublicTree(home,['index.html'],{allowPartial:true}),/unmanifested/u);
  assert.equal(readFileSync(join(home,'notes.md'),'utf8'),'preserve');
  assert.equal(sourceFiles.length,new Set(sourceFiles).size);
  for (const f of sourceFiles) assert.ok((await readPublicFile(root,f)).length > 0,f);
  for (const file of ['configs/cleanroom-policy.example.json','scripts/publication.mjs','scripts/pipeline.mjs',
    'src/kernel/scenarios.mjs','scripts/case-lab.mjs','skills/cleanroom-publisher/SKILL.md']) assert.ok(sourceFiles.includes(file));
});

test('public files alone support the lab and label the separate production toolchain', t => {
  const dir = scratch(t);
  const status = cli('scripts/pipeline.mjs','status','--project-root',dir);
  assert.equal(status.status,0);
  assert.equal(JSON.parse(status.stdout).productionReady,false);
  const execute = cli('scripts/pipeline.mjs','build-cleanroom','--project-root',dir);
  assert.notEqual(execute.status,0);
  assert.match(execute.stderr,/check-evidence/u);
  assert.deepEqual(readdirSync(dir),[]);
  assert.equal(JSON.parse(cli('scripts/case-lab.mjs','list').stdout).length,9);
  assert.notEqual(cli('scripts/case-lab.mjs','show','unknown-case').status,0);
});
