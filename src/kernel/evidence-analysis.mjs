import { planEvidence } from './evidence-planner.mjs';

const LEVELS = ['checklist', 'province', 'city', 'two-cities'];

function requireCase(condition, message) {
  if (!condition) throw new Error(message);
}

function isDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value)
    && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])]));
  }
  return value;
}

function percent(value) {
  requireCase(Number.isFinite(value), 'Non-finite result. Check the scale of the observations.');
  return Number(value.toFixed(2));
}

const text = (v) => typeof v === 'string' && v.trim().length > 0;
const names = (v) => Array.isArray(v) && v.length > 0 && v.every(text) && new Set(v).size === v.length;

function isSourceUrl(value) {
  if (!text(value) || /[\s<>]/u.test(value)) return false;
  try {
    const url = new URL(value);
    return /^https?:$/u.test(url.protocol) && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}

// Named periods can come from the caller. Calendar periods of the same grain
// have a defined order even when the rows are presented out of sequence.
function checkPeriods(periods) {
  requireCase(names(periods) && periods.length === 2 && periods.every(s => s === s.trim()),
    'Declare two distinct, ordered comparison periods');
  const pattern = /^(\d{4})(?:-(H[12]|Q[1-4]|0[1-9]|1[012])(?:-(\d{2}))?)?$/u;
  const [a,b] = periods.map(s => pattern.exec(s));
  const grain = m => m[3] ? 'date' : m[2] ? (m[2].match(/^[HQ]/u)?.[0] || 'month') : 'year';
  if (a && b) {
    requireCase(grain(a) === grain(b) && a[0] < b[0], 'Order the same type of period from earlier to later');
    if (grain(a) === 'date') requireCase(periods.every(isDate), 'Invalid calendar period');
  } else {
    requireCase(periods.every(s => !/^\d{4}-(?:[QH]|\d)/iu.test(s)), 'Invalid calendar period');
  }
}

function compareBaseline(observations, periods, intent = {}) {
  const [reference, current] = periods;
  const pairs = new Map();
  for (const row of observations) {
    const key = JSON.stringify([row.region, row.measure]);
    const pair = pairs.get(key) || Object.create(null);
    requireCase(!pair[row.period], 'Conflicting observations for ' + key + ' on ' + row.period);
    pair[row.period] = row;
    pairs.set(key, pair);
  }
  const values = [...pairs.values()].map((pair) => {
    const before = pair[reference];
    const after = pair[current];
    if (!before || !after) return { status: 'missing-period', before, after, missingPeriods: [before ? current : reference] };
    if (before.unit !== after.unit || before.scope !== after.scope) {
      return {
        status: 'scope-review', before, after,
        ...(before.unit === after.unit && before.value > 0
          ? { diagnosticRatio: percent((after.value / before.value - 1) * 100) } : {}),
      };
    }
    return {
      status: 'comparable', before, after, change: percent(after.value - before.value),
      growth: before.value > 0 ? percent((after.value / before.value - 1) * 100) : null,
      growthPointChange: Number.isFinite(before.yoy) && Number.isFinite(after.yoy)
        ? percent(after.yoy - before.yoy) : null,
    };
  });
  // Table discovery and actual numeric observations are independent checks.
  for (const region of intent.regions || []) {
    for (const measure of intent.measures || []) {
      if (!pairs.has(JSON.stringify([region, measure]))) {
        values.push({ status: 'missing-pair', region, measure, missingPeriods: [...periods] });
      }
    }
  }
  return values;
}

function policyCoverage(policy, asOf, neededPeriods, sources) {
  const required = ['region', 'period', 'market', 'policyScope', 'measure', 'unit', 'scope', 'source'];
  const gaps = [...policy.gaps];
  const observations = policy.observations.filter((row) => {
    const valid = required.every((key) => typeof row[key] === 'string' && row[key].trim())
      && ['city', 'province'].includes(row.level) && neededPeriods.includes(row.period)
      && row.coverage === 'complete' && Number.isFinite(row.value) && row.value >= 0
      && sources.get(row.source)?.kind === 'statistics';
    if (!valid) gaps.push('Incomplete joint coverage: ' + (row.region || policy.id));
    return valid;
  });
  if (asOf < policy.effectiveFrom || (policy.effectiveUntil && asOf >= policy.effectiveUntil)) {
    return { ...policy, level: 'inactive', gaps, groups: [] };
  }

  const groups = new Map();
  for (const row of observations) {
    const key = JSON.stringify([row.level, row.period, row.market, row.policyScope, row.measure, row.unit, row.scope]);
    if (!groups.has(key)) groups.set(key, new Map());
    const byRegion = groups.get(key);
    requireCase(!byRegion.has(row.region), 'Conflicting exposure observations for ' + row.region + ' in ' + policy.id);
    requireCase(row.denominator == null || (Number.isFinite(row.denominator) && row.denominator >= row.value
      && row.denominator > 0 && row.denominatorScope === row.scope && sources.get(row.denominatorSource)?.kind === 'statistics'),
    'Invalid or uncited exposure denominator for ' + row.region);
    requireCase(!row.denominator || typeof row.denominatorLocator === 'string' && row.denominatorLocator.trim(),
      'Missing exposure denominator locator for ' + row.region);
    byRegion.set(row.region, {
      ...row, share: row.denominator ? percent(row.value / row.denominator * 100) : null,
    });
  }
  const ranked = [...groups.values()].map((byRegion) => {
    const rows = [...byRegion.values()];
    return { level: rows[0].level === 'province' ? 'province' : rows.length > 1 ? 'two-cities' : 'city', rows };
  }).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level)
    || b.rows.length - a.rows.length || b.rows[0].period.localeCompare(a.rows[0].period)
    || (a.rows[0].unit === b.rows[0].unit
      ? b.rows.reduce((total, row) => total + row.value, 0) - a.rows.reduce((total, row) => total + row.value, 0) : 0));
  return { ...policy, level: ranked[0]?.level || 'checklist', gaps: [...new Set(gaps)], groups: ranked };
}

export function analyzeEvidenceCase(input) {
  requireCase(input && typeof input === 'object', 'Supply a case object');
  requireCase(input.schemaVersion === 1 && typeof input.question === 'string' && input.question.trim(),
    'A version 1 case and decision question are required');
  requireCase(isDate(input.asOf), 'Case asOf must be an ISO calendar date');
  checkPeriods(input.periods);
  requireCase(Array.isArray(input.sources) && Array.isArray(input.baseline) && Array.isArray(input.policies),
    'Sources, baseline and policies must be arrays');
  for (const key of ['regions', 'measures']) {
    if (input.intent?.[key] !== undefined) requireCase(names(input.intent[key]), 'Use distinct ' + key);
  }
  for (const key of ['candidates', 'news', 'search']) {
    if (input[key] !== undefined) requireCase(Array.isArray(input[key]), key + ' must be an array');
  }
  const sources = new Map();
  for (const source of input.sources) {
    requireCase(text(source?.id) && !sources.has(source.id) && text(source.title)
      && text(source.kind) && isSourceUrl(source.url) && text(source.locator)
      && isDate(source.verifiedOn) && source.verifiedOn <= input.asOf, 'Invalid or duplicate source');
    sources.set(source.id, source);
  }
  for (const row of input.baseline) {
    requireCase(row && ['region', 'measure', 'scope', 'unit'].every((key) => typeof row[key] === 'string' && row[key].trim())
      && Number.isFinite(row.value) && row.value >= 0 && (row.yoy == null || Number.isFinite(row.yoy))
      && input.periods.includes(row.period) && ['statistics', 'attributed-statistics'].includes(sources.get(row.source)?.kind),
    'Invalid or uncited baseline observation');
  }
  requireCase(input.intent === undefined || (input.intent && typeof input.intent === 'object' && !Array.isArray(input.intent)),
    'Use an object for the requested regions and measures.');
  for (const c of input.candidates || []) {
    requireCase(c && typeof c === 'object' && !Array.isArray(c)
      && (c.observed_period_values == null || Array.isArray(c.observed_period_values)),
    'Invalid catalogue entry');
  }
  const baseline = compareBaseline(input.baseline, input.periods, input.intent);
  const seenPolicies = new Set();
  const policies = input.policies.map((policy) => {
    requireCase(text(policy?.id) && !seenPolicies.has(policy.id) && text(policy.title) && text(policy.version)
      && isDate(policy.effectiveFrom) && (policy.priority == null || Number.isFinite(policy.priority))
      && Array.isArray(policy.observations) && policy.observations.every(r => r && typeof r === 'object' && !Array.isArray(r))
      && (!policy.effectiveUntil || isDate(policy.effectiveUntil) && policy.effectiveUntil > policy.effectiveFrom)
      && names(policy.sourceIds) && policy.sourceIds.every((id) => sources.get(id)?.kind === 'law')
      && names(policy.actions) && Array.isArray(policy.gaps) && policy.gaps.every(text), 'Invalid policy or law source');
    seenPolicies.add(policy.id);
    return policyCoverage(policy, input.asOf, input.periods, sources);
  });
  const selected = policies.filter((policy) => policy.level !== 'inactive').sort((a, b) =>
    LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || (a.priority ?? 0) - (b.priority ?? 0)
    || a.id.localeCompare(b.id))[0] || null;
  const groupedNews = new Map();
  for (const item of input.news || []) {
    requireCase(sources.has(item?.source), 'News requires a known source');
    groupedNews.set(item.upstream || item.source, item);
  }
  const news = [...groupedNews.values()];
  const result = {
    schemaVersion: 1, ...(input.synthetic === true ? { synthetic: true } : {}), question: input.question, asOf: input.asOf, periods: input.periods,
    plan: planEvidence(input.question, { candidates: input.candidates, intent: input.intent }),
    baseline, policies, selected, news, sources: [...sources.values()], search: input.search || [],
    formulas: {
      change: 'current - reference', growth: '(current / reference - 1) × 100',
      growthPointChange: 'current published year-on-year rate - prior published year-on-year rate',
      share: 'joint exposure / same-scope denominator × 100',
    },
  };
  return result;
}

export const serializeAnalysis = result => JSON.stringify(stable(result));

// A finding cites the supplied source. Its label stays in the source language.
function plain(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]+/gu, ' ').trim()
    .replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
    .replace(/[\\`*_[\]]/gu, '\\$&');
}

export function renderEvidenceBrief(result, { language = 'zh-CN' } = {}) {
  requireCase(['zh-CN','en'].includes(language), 'Choose zh-CN or en');
  const t = (zh, en) => language === 'en' ? en : zh;
  const end = t('。', '. ');
  const sources = new Map(result.sources.map(s => [s.id, s]));
  const citation = id => {
    const source = sources.get(id);
    const href = new URL(source.url).href.replace(/\(/gu, '%28').replace(/\)/gu, '%29');
    return '[' + plain(source.title) + '](' + href + ')';
  };
  const lines = ['# ' + plain(result.question), ''];
  if (result.synthetic) lines.push(t(
    '> 模拟案例。地区、数字、政策与来源均为教学材料。',
    '> Worked example. The places, values, policies and sources are fictional.'
  ), '');
  lines.push(t('复核日期 ', 'Reviewed on ') + result.asOf, '', t('## 同期基线', '## Period comparison'), '');
  for (const pair of result.baseline) {
    const {before, after, status, change, growth, growthPointChange} = pair;
    const row = after || before || pair;
    let measure;
    if (status === 'comparable') {
      measure = t('差额 ', 'Change ') + change + ' ' + plain(row.unit);
      measure += growth === null ? t('，基期为零，增长率无定义', '. Growth is undefined for a zero base')
        : t('，相对变化 ', '. Relative change ') + growth + '%';
      if (growthPointChange != null) measure += t('，公布增速变化 ', '. Change in the reported growth rate ')
        + growthPointChange + t(' 个百分点', ' percentage points');
    } else if (status === 'scope-review') {
      measure = t('需核对两期单位和统计范围', 'Reconcile the units and scope first');
    } else {
      measure = t('待补同期读数 ', 'Missing readings for ') + pair.missingPeriods.map(plain).join(t('、', ', '));
    }
    lines.push('- ' + plain(row.region) + ' ' + plain(row.measure) + ' · ' + measure + end.trim());
    for (const obs of [before,after].filter(Boolean)) {
      lines.push('  - ' + plain(obs.period) + ' · ' + obs.value + ' ' + plain(obs.unit) + ' · ' + plain(obs.scope)
        + (obs.yoy == null ? '' : t(' · 公布同比 ', ' · Reported YoY ') + obs.yoy + '%') + ' ' + citation(obs.source));
    }
  }
  if (!result.baseline.length) lines.push(t('缺少可列示的读数。', 'No observations available.'));
  lines.push('', t('## 政策暴露', '## Exposure under the selected policy'), '');
  const policy = result.selected;
  if (policy) {
    const label = {
      'two-cities': t('可比城市组', 'Comparable cities'), city: t('单市', 'One city'),
      province: t('省级', 'Province'), checklist: t('核对清单', 'Checklist')
    }[policy.level];
    lines.push(plain(policy.title) + ' · ' + plain(policy.version) + ' · ' + label, '',
      t('自 ', 'From ') + policy.effectiveFrom + (policy.effectiveUntil
        ? t(' 至 ', ' until ') + policy.effectiveUntil + t(' 前', ' (exclusive)') : '')
      + ' ' + policy.sourceIds.map(citation).join(' '), '');
    for (const row of policy.groups[0]?.rows || []) {
      lines.push('- ' + [row.region, row.period, row.market, row.policyScope, row.measure, row.scope].map(plain).join(' · ')
        + ' · ' + row.value + ' ' + plain(row.unit) + ' ' + citation(row.source));
      if (row.share != null) {
        lines.push('  - ' + t('同口径占比 ', 'Share ') + row.value + ' / ' + row.denominator + ' = ' + row.share
          + '% · ' + t('分母出处 ', 'Denominator ') + plain(row.denominatorLocator)
          + (row.denominatorSource !== row.source ? ' ' + citation(row.denominatorSource) : t('（同一来源）', ' (same source)')));
      } else lines.push('  - ' + t('缺少同口径分母，保留金额。', 'No matching denominator. Amount only.'));
    }
    for (const gap of policy.gaps) lines.push('- ' + t('待补证 · ', 'Evidence needed · ') + plain(gap));
    lines.push('', t('### 企业核查', '### Checks'), '', ...policy.actions.map(a => '- ' + plain(a)));
  } else lines.push(t('复核日没有资料可确认适用条款。', 'No verified policy is active on the reference date.'));
  lines.push('', t('## 参照来源', '## Sources'), '',
    ...result.sources.map(s => '- ' + citation(s.id) + ' · ' + plain(s.locator) + ' · ' + s.verifiedOn));
  if (result.revision) lines.push('', 'SHA-256 · ' + result.revision);
  return lines.join('\n') + '\n';
}
