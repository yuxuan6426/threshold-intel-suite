import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPublicTree, readPublicFile, writePublicFile } from '../src/kernel/manifest-guard.mjs';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { compileDeliverable, escapeHtml, renderDeliverableHtml } from '../src/domain.mjs';
import { staticFiles } from './public-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
await rm(dist, { recursive: true, force: true });

await writePublicFile(dist, 'licenses/LICENSE.txt', await readPublicFile(root, 'LICENSE'));
await writePublicFile(dist, 'licenses/NOTICE.txt', await readPublicFile(root, 'NOTICE'));

const store = await readJsonOrDefault(join(root, 'examples/store.json'));
const names = ['primary-zh-CN', 'primary-en', 'secondary-zh-CN', 'secondary-en'];
const links = [];

for (const name of names) {
  const variant = await readJsonOrDefault(join(root, 'examples/variants', name + '.json'));
  const compiled = compileDeliverable(store, variant);
  const jsonBytes = Buffer.from(JSON.stringify(compiled, null, 2) + '\n', 'utf8');
  const html = renderDeliverableHtml(compiled, jsonBytes);
  await writePublicFile(dist, name + '.json', jsonBytes);
  await writePublicFile(dist, name + '.html', Buffer.from(html, 'utf8'));
  links.push({ name, compiled });
}

const indexHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml("阈值政企数实情报自治套件")} · Showcase</title>
<style>:root{font:15px/1.6 system-ui,sans-serif;background:#f8fafc;color:#09090b}body{max-width:56rem;margin:auto;padding:40px 20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:20px}.card{background:#fff;border:1px solid #d4d4d8;padding:16px}</style></head>
<body><h1>${escapeHtml("阈值政企数实情报自治套件")} (${escapeHtml("Threshold")})</h1><p>ASC v1.1 独立轻耦合自生长套件静态演示页。</p>
<div class="grid">${links.map(({ name, compiled }) => `<div class="card"><h3>${escapeHtml(compiled.edition)} (${escapeHtml(compiled.language)})</h3><p>${escapeHtml(compiled.headline)}</p><a href="${name}.html">打开成品页 →</a></div>`).join('')}</div></body></html>\n`;

await writePublicFile(dist, 'index.html', Buffer.from(indexHtml, 'utf8'));
await assertPublicTree(dist, staticFiles);
console.log('已构建静态站  ' + dist);
