import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { buildEvidenceCase, renderEvidenceBrief } from '../src/kernel/evidence-case.mjs';
import { writeTaskReceipt, verifyUpstreamReceipt } from '../src/kernel/receipt-contract.mjs';

const usage = 'Usage: node scripts/evidence.mjs --case <case.json> --out-dir <new-dir> [--lang zh-CN|en]\n'
  + '       node scripts/evidence.mjs --verify <result-dir>';
try {
  const { values } = parseArgs({ options: {
    case: { type: 'string' }, 'out-dir': { type: 'string' },
    lang: { type: 'string' }, verify: { type: 'string' }, help: { type: 'boolean', short: 'h' },
  } });
  if (values.help) {
    console.log(usage);
  } else if (values.verify) {
    if (Object.keys(values).length !== 1) throw new Error(usage);
    const dir = resolve(values.verify);
    const checked = await verifyUpstreamReceipt(join(dir, 'receipt.json'), {
      workspaceRoot: dir, requiredChecks: ['auditPassed', 'provenanceVerified'],
    });
    const expected = ['decision-brief.md', 'evidence.json'];
    if (!checked.ok || checked.receipt.cell !== 'threshold-intel-suite'
        || checked.receipt.taskId !== 'evidence'
        || JSON.stringify(checked.receipt.outputs.map(x => x.path).sort()) !== JSON.stringify(expected)) {
      throw new Error('The evidence output does not match the receipt. ' + checked.issues.join(' '));
    }
    const { revision } = JSON.parse(readFileSync(join(dir, 'evidence.json'), 'utf8'));
    console.log(JSON.stringify({ ok: true, revision, verified: expected }));
  } else {
    if (!values.case || !values['out-dir']) throw new Error(usage);
    const file = resolve(values.case);
    const input = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/u, ''));
    const result = buildEvidenceCase(input);
    const brief = renderEvidenceBrief(result, { language: values.lang });
    const outDir = resolve(values['out-dir']);
    const existing = lstatSync(outDir, { throwIfNoEntry: false });
    if (existing && (!existing.isDirectory() || existing.isSymbolicLink() || readdirSync(outDir).length)) {
      throw new Error('Use a new or empty output directory. Existing work has been preserved.');
    }
    if (!existing) mkdirSync(outDir, { recursive: true });
    const evidence = join(outDir, 'evidence.json'), markdown = join(outDir, 'decision-brief.md');
    writeFileSync(evidence, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
    writeFileSync(markdown, brief, { flag: 'wx' });
    await writeTaskReceipt(join(outDir, 'receipt.json'), {
      cell: 'threshold-intel-suite', taskId: 'evidence', workspaceRoot: outDir,
      inputs: [file], outputs: [evidence, markdown],
      checks: { auditPassed: true, provenanceVerified: true },
    });
    console.log(JSON.stringify({ revision: result.revision, level: result.selected?.level ?? 'inactive' }));
  }
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
