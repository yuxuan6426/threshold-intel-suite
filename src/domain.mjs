import { auditVariantAgainstStore } from './kernel/audit-engine.mjs';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/gu, (ch) => entities[ch]);

export const CELL_META = {
  slug: "threshold-intel-suite",
  titleZh: "阈值政企数实情报自治套件",
  titleEn: "Threshold Intelligence Suite",
  description: "本地多引擎重计算（政务数据门控清洗、MATLAB/Python计量建模、博查产业动态融合）与原始数据零出域的纯静态指挥大屏有效变更定时发布套件。",
  license: 'Apache-2.0',
};

export const domainChecks = [
  ({ variant }) => {
    const findings = [];
    if (!variant?.highlight?.factId) {
      findings.push({
        path: 'variant.highlight.factId',
        rule: 'missing-highlight',
        label: '缺少置顶重点（highlight.factId）',
        matched: '(empty)',
        hint: '指定唯一置顶的 highlight.factId。',
      });
    }
    return findings;
  },
];

export function auditDomainVariant(variant, store) {
  const text = s => typeof s === 'string' && s.trim().length > 0;
  const unique = list => Array.isArray(list) && list.every(x => text(x?.id)) && new Set(list.map(x => x.id)).size === list.length;
  if (!unique(store?.facts) || !store.facts.length || !store.facts.every(f => unique(f.details ?? []))) {
    return [{ path: 'store.facts', rule: 'invalid-store', label: '需要可定位的资料', matched: 'facts',
      hint: '为每组资料和组内明细提供唯一 ID。' }];
  }
  const present = items => Array.isArray(items) && items.length > 0;
  if (!text(variant?.headline) || !present(variant.sections) || !variant.sections.every(section =>
    present(section?.entries) && section.entries.every(entry => present(entry?.bullets)
      && entry.bullets.every(b => text(b?.text) && text(b.detailId))))) {
    return [{ path: 'variant.sections', rule: 'invalid-sections', label: '交付稿缺少正文或出处', matched: 'sections',
      hint: '填写标题、段落、条目和带 detailId 的要点。' }];
  }
  if (variant.highlight?.metrics != null && (!Array.isArray(variant.highlight.metrics)
      || !variant.highlight.metrics.every(m => text(m?.label) && (text(m.value) || Number.isFinite(m.value))))) {
    return [{ path: 'variant.highlight.metrics', rule: 'invalid-metrics', label: '检查摘要指标', matched: 'metrics',
      hint: '每项指标需包含数值和标题。' }];
  }
  return auditVariantAgainstStore(variant, store, { customChecks: domainChecks });
}

export function compileDeliverable(store, variant) {
  const findings = auditDomainVariant(variant, store);
  if (findings.length) {
    const f = findings[0];
    throw new Error(`Audit failed (${f.rule} @ ${f.path}): ${f.label} [${f.matched}]`);
  }
  const lang = variant.language || 'zh-CN';
  const factMap = new Map((store?.facts ?? []).map((item) => [item.id, item]));
  const pick = (v) => (typeof v === 'string' ? v : (v?.[lang] ?? v?.['zh-CN'] ?? v?.en ?? ''));
  return {
    schemaVersion: 1,
    cell: CELL_META.slug,
    language: lang,
    title: pick(store?.meta?.title) || CELL_META.titleEn,
    target: variant.target,
    edition: variant.edition,
    headline: variant.headline,
    summary: variant.summary,
    highlight: variant.highlight,
    sections: (variant.sections ?? []).map((sec) => ({
      title: sec.title,
      entries: (sec.entries ?? []).map((entry) => {
        const fact = factMap.get(entry.factId);
        return {
          id: entry.factId,
          title: entry.title || pick(fact?.title),
          subtitle: entry.subtitle || pick(fact?.subtitle),
          badge: entry.badge || pick(fact?.badge),
          bullets: entry.bullets ?? [],
        };
      }),
    })),
  };
}

export function renderDeliverableHtml(compiled, jsonBytes) {
  const b64 = Buffer.from(jsonBytes).toString('base64');
  const h = escapeHtml;
  const en = compiled.language === 'en';
  const { title, edition, headline, summary, highlight, sections, target } = compiled;
  const metrics = (highlight.metrics ?? []).map(m =>
    `<div><dt>${h(m.label)}</dt><dd>${h(m.value)}</dd></div>`).join('');
  const articles = sections.map(section => `<section><h2>${h(section.title)}</h2>${section.entries.map(e =>
    `<article data-fact-id="${h(e.id)}"><h3>${h(e.title)}</h3>
    <p>${h(e.subtitle)}</p><ul>${e.bullets.map(b =>
      `<li data-detail-id="${h(b.detailId)}">${h(b.text)}</li>`).join('')}</ul></article>`).join('')}</section>`).join('');
  return `<!doctype html>
<html lang="${h(compiled.language)}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${h(edition)} · ${h(title)}</title>
<style>
*{box-sizing:border-box} html{font:17px/1.72 "Segoe UI","Microsoft YaHei",sans-serif;color:#122f37;background:#f1f5f4}
body{margin:0;padding:clamp(10px,4vw,60px)} main{max-width:50rem;margin:auto;background:white;padding:clamp(18px,5vw,64px);border-top:6px solid #10635e;overflow-wrap:anywhere}
header,dl{display:flex;align-items:center;flex-wrap:wrap;gap:12px 24px;justify-content:space-between}
header{padding-bottom:1em;border-bottom:1px solid #b9ccce;line-height:1.45}
header a{padding:7px 13px;background:#124842;color:white;text-underline-offset:3px;font-size:.93rem}
h1,h2,h3,p,dd,dl{margin:0}h1{font:600 clamp(1.78rem,4.1vw,2.6rem)/1.23 Georgia,"SimSun",serif;margin:.84em 0 .4em;text-wrap:balance}
aside{margin:1.4em 0;border-inline-start:4px solid #d35e3c;padding:.8em 1em;background:#f2f7f6}
dl{margin-top:.65em;justify-content:flex-start}dl:empty{display:none}dl>div{display:flex;flex-direction:column-reverse}
dt{font-size:.93em}dd{font:bold 2.1rem/1.2 Georgia,serif;color:#0b5752}h2{font-size:1.3em}
article{padding:1em 0;margin-top:1em;border-top:1px solid #b9ccce;break-inside:avoid}
h3{font-size:1.1em} article p{color:#365a62}ul{margin:.5em 0 0;padding-left:1.28em}li+li{margin-top:.36em}li::marker{color:#b84625}
@media print{html{font-size:11pt;background:white}body,main{padding:0}header a{display:none}h1{font-size:20pt}h2{break-after:avoid}}
</style></head><body><main>
<header><strong>${h(title)} / ${h(edition)}</strong>
<a id="dl" download="${h(target.scene || target.role)}-${h(compiled.language)}.json">${en ? 'Download JSON' : '下载本页 JSON'}</a></header>
<h1>${h(headline)}</h1><p>${h(summary)}</p>
<aside><p>${h(highlight.caption)}</p><dl>${metrics}</dl></aside>
${articles}</main>
<script id="raw-json" type="application/octet-stream">${b64}</script>
<script>
const bytes=Uint8Array.from(atob(document.getElementById('raw-json').textContent),c=>c.charCodeAt(0));
document.getElementById('dl').href=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));
</script></body></html>\n`;
}
