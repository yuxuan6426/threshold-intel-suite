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
  return `<!doctype html><html lang="${escapeHtml(compiled.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(compiled.edition)} · ${escapeHtml(compiled.title)}</title>
<style>:root{font:15px/1.6 system-ui,sans-serif;background:#f4f4f5;color:#09090b}body{margin:0;padding:32px 16px 88px}.sheet{max-width:52rem;margin:auto;background:#fff;padding:32px;border:1px solid #d4d4d8}h1{margin:0 0 8px}.hl{border:1.5px solid #09090b;padding:12px 16px;margin:16px 0;background:#fafafa}.actions{position:fixed;right:18px;bottom:18px}.actions a{background:#09090b;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:650}</style></head>
<body><main class="sheet"><h1>${escapeHtml(compiled.title)} · ${escapeHtml(compiled.edition)}</h1><p><strong>${escapeHtml(compiled.headline)}</strong></p><p>${escapeHtml(compiled.summary)}</p>
<div class="hl"><p>${escapeHtml(compiled.highlight.caption)}</p></div>
${compiled.sections.map((s) => `<section><h2>${escapeHtml(s.title)}</h2>${s.entries.map((e) => `<article data-fact-id="${escapeHtml(e.id)}"><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.subtitle)}</p><ul>${e.bullets.map((b) => `<li>${escapeHtml(b.text)}</li>`).join('')}</ul></article>`).join('')}</section>`).join('')}
</main><div class="actions"><a id="dl" download="${escapeHtml(compiled.target.scene)}-${escapeHtml(compiled.language)}.json">Download JSON</a></div>
<script id="raw-json" type="application/octet-stream">${b64}</script>
<script>const bytes=Uint8Array.from(atob(document.getElementById('raw-json').textContent),c=>c.charCodeAt(0));document.getElementById('dl').href=URL.createObjectURL(new Blob([bytes],{type:'application/json'}));</script></body></html>\n`;
}
