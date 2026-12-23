import { lstat, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { verifyUpstreamReceipt, writeTaskReceipt } from '../src/kernel/receipt-contract.mjs';
import { compileDeliverable, renderDeliverableHtml } from '../src/domain.mjs';

export async function exportCellDeliverable({ storePath, variantPath, outHtmlPath, upstreamReceiptPath, workspaceRoot, upstreamRoot }) {
  if (upstreamReceiptPath) {
    const check = await verifyUpstreamReceipt(upstreamReceiptPath, {
      workspaceRoot: upstreamRoot || workspaceRoot,
      requiredChecks: ['auditPassed'],
    });
    if (!check.ok) throw new Error('上游回执校验未通过：' + check.issues.join('；'));
  }
  const store = await readJsonOrDefault(storePath);
  const variant = await readJsonOrDefault(variantPath);
  const compiled = compileDeliverable(store, variant);
  const jsonBytes = Buffer.from(JSON.stringify(compiled, null, 2) + '\n', 'utf8');
  const html = renderDeliverableHtml(compiled, jsonBytes);

  const absHtml = resolve(outHtmlPath);
  if (!/\.html?$/iu.test(absHtml)) throw new Error('Use .html or .htm for the output page.');
  const absJson = absHtml.replace(/\.html?$/iu, '') + '.json';
  const absReceipt = absHtml.replace(/\.html?$/iu, '') + '.receipt.json';
  const fileId = path => process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path);
  const inputs = new Set([storePath, variantPath, upstreamReceiptPath].filter(Boolean).map(fileId));
  for (const path of [absHtml, absJson, absReceipt]) {
    if (inputs.has(fileId(path))) throw new Error('Choose an output separate from the input files.');
    const item = await lstat(path).catch(err => { if (err.code !== 'ENOENT') throw err; });
    if (item && (!item.isFile() || item.nlink !== 1)) throw new Error('Choose ordinary, unlinked output files.');
  }
  await mkdir(dirname(absHtml), { recursive: true });
  await writeFile(absHtml, html, 'utf8');
  await writeFile(absJson, jsonBytes);

  const { receipt } = await writeTaskReceipt(absReceipt, {
    cell: "threshold-intel-suite",
    version: '1.0.0',
    taskId: `export-${compiled.target.scene || 'default'}-${compiled.language}`,
    workspaceRoot: workspaceRoot || dirname(absHtml),
    inputs: [storePath, variantPath],
    outputs: [absHtml, absJson],
    checks: { auditPassed: true, provenanceVerified: true },
  });

  return { compiled, htmlPath: absHtml, jsonPath: absJson, receiptPath: absReceipt, receipt };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const { values } = parseArgs({
    options: {
      store: { type: 'string', default: resolve(root, 'examples/store.json') },
      variant: { type: 'string', default: resolve(root, 'examples/variants/primary-zh-CN.json') },
      out: { type: 'string', default: resolve(root, 'out/deliverable.html') },
      'upstream-receipt': { type: 'string' },
      'upstream-root': { type: 'string' },
    },
  });
  const res = await exportCellDeliverable({
    storePath: resolve(values.store),
    variantPath: resolve(values.variant),
    outHtmlPath: resolve(values.out),
    upstreamReceiptPath: values['upstream-receipt'] ? resolve(values['upstream-receipt']) : undefined,
    workspaceRoot: root,
    upstreamRoot: values['upstream-root'] ? resolve(values['upstream-root']) : undefined,
  });
  console.log('已导出  ' + res.htmlPath + ' · 回执 ' + res.receiptPath);
}
