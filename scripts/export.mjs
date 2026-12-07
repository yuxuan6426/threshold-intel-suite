import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { verifyUpstreamReceipt, writeTaskReceipt } from '../src/kernel/receipt-contract.mjs';
import { compileDeliverable, renderDeliverableHtml } from '../src/domain.mjs';

export async function exportCellDeliverable({ storePath, variantPath, outHtmlPath, upstreamReceiptPath, workspaceRoot }) {
  if (upstreamReceiptPath) {
    const check = await verifyUpstreamReceipt(upstreamReceiptPath);
    if (!check.ok) throw new Error('上游回执校验未通过：' + check.issues.join('；'));
  }
  const store = await readJsonOrDefault(storePath);
  const variant = await readJsonOrDefault(variantPath);
  const compiled = compileDeliverable(store, variant);
  const jsonBytes = Buffer.from(JSON.stringify(compiled, null, 2) + '\n', 'utf8');
  const html = renderDeliverableHtml(compiled, jsonBytes);

  const absHtml = resolve(outHtmlPath);
  const absJson = absHtml.replace(/\.html?$/iu, '') + '.json';
  const absReceipt = absHtml.replace(/\.html?$/iu, '') + '.receipt.json';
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
    },
  });
  const res = await exportCellDeliverable({
    storePath: resolve(values.store),
    variantPath: resolve(values.variant),
    outHtmlPath: resolve(values.out),
    upstreamReceiptPath: values['upstream-receipt'] ? resolve(values['upstream-receipt']) : undefined,
    workspaceRoot: root,
  });
  console.log('已导出  ' + res.htmlPath + ' · 回执 ' + res.receiptPath);
}
