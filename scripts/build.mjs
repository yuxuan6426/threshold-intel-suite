import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertPublicTree, readPublicFile, writePublicFile } from '../src/kernel/manifest-guard.mjs';
import { readJsonOrDefault } from '../src/kernel/workspace-pointer.mjs';
import { compileDeliverable, escapeHtml, renderDeliverableHtml } from '../src/domain.mjs';
import { staticFiles } from './public-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
// Validate any previous build before writing. Never delete a user's dist/ tree.
await mkdir(dist, { recursive: true });
await assertPublicTree(dist, staticFiles, { allowPartial: true });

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

const indexHtml = `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>阈值 · 港口观察 / Threshold · Port notes</title>
<style>
body{color:#132e37;max-width:50rem;margin:auto;padding:8vh 20px;font:17px/1.65 system-ui,sans-serif}
h1{font-family:Georgia,"SimSun",serif;line-height:1.25}h2{font-size:1.14em}
section{border-top:1px solid #acbfbe;padding:12px 0}a{color:#075b57;text-underline-offset:4px}
article{display:flex;gap:.5em;flex-wrap:wrap;align-items:baseline;justify-content:space-between;margin:1.1em 0}
</style></head>
<body><main><h1>阈值 · 港口观察 / Threshold</h1>
<p>同一份模拟资料，按写稿和复核两种用途导出。页面可离线打开，附可下载的 JSON。</p>
<p lang="en">One fictional case, two audiences. Read each page offline or save its JSON.</p>
${['zh-CN','en'].map(lang => `<section lang="${lang}"><h2>${lang === 'en' ? 'English' : '简体中文'}</h2>${links
  .filter(({compiled}) => compiled.language === lang).map(({name,compiled}) =>
    `<article><a href="${name}.html">${escapeHtml(compiled.edition)} · ${escapeHtml(compiled.headline)}</a>
    <a href="${name}.json" download>${escapeHtml(compiled.edition)} JSON</a></article>`).join('')}</section>`).join('')}
</main></body></html>\n`;

await writePublicFile(dist, 'index.html', Buffer.from(indexHtml, 'utf8'));
await assertPublicTree(dist, staticFiles);
console.log('已构建静态站  ' + dist);
