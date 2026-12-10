import { createHash } from 'node:crypto';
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
  return Number(value.toFixed(2));
}

function compareBaseline(observations, periods) {
  const [reference, current] = periods;
  const pairs = new Map();
  for (const row of observations) {
    const key = JSON.stringify([row.region, row.measure]);
    const pair = pairs.get(key) || {};
    requireCase(!pair[row.period], 'Conflicting observations for ' + key + ' on ' + row.period);
    pair[row.period] = row;
    pairs.set(key, pair);
  }
  return [...pairs.values()].map((pair) => {
    const before = pair[reference];
    const after = pair[current];
    if (!before || !after) return { status: 'missing-period', before, after };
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

export function buildEvidenceCase(input) {
  requireCase(input.schemaVersion === 1 && typeof input.question === 'string' && input.question.trim(),
    'A version 1 case and decision question are required');
  requireCase(isDate(input.asOf), 'Case asOf must be an ISO calendar date');
  requireCase(Array.isArray(input.periods) && input.periods.length === 2
    && input.periods.every((period) => typeof period === 'string' && period.trim())
    && input.periods[0] !== input.periods[1], 'Declare two distinct, ordered comparison periods');
  const sources = new Map();
  for (const source of input.sources) {
    requireCase(typeof source.id === 'string' && source.id && !sources.has(source.id)
      && /^https?:\/\//u.test(source.url) && new URL(source.url).hostname
      && typeof source.locator === 'string' && source.locator.trim()
      && isDate(source.verifiedOn) && source.verifiedOn <= input.asOf, 'Invalid or duplicate source');
    sources.set(source.id, source);
  }
  for (const row of input.baseline) {
    requireCase(['region', 'measure', 'scope', 'unit'].every((key) => typeof row[key] === 'string' && row[key].trim())
      && Number.isFinite(row.value) && row.value >= 0 && (row.yoy == null || Number.isFinite(row.yoy))
      && input.periods.includes(row.period) && ['statistics', 'attributed-statistics'].includes(sources.get(row.source)?.kind),
    'Invalid or uncited baseline observation');
  }
  const baseline = compareBaseline(input.baseline, input.periods);
  const seenPolicies = new Set();
  const policies = input.policies.map((policy) => {
    requireCase(policy.id && !seenPolicies.has(policy.id) && policy.title && policy.version && isDate(policy.effectiveFrom)
      && (!policy.effectiveUntil || isDate(policy.effectiveUntil) && policy.effectiveUntil > policy.effectiveFrom)
      && policy.sourceIds.length && policy.sourceIds.every((id) => sources.get(id)?.kind === 'law')
      && policy.actions.length && Array.isArray(policy.gaps), 'Invalid policy or law source');
    seenPolicies.add(policy.id);
    return policyCoverage(policy, input.asOf, input.periods, sources);
  });
  const selected = policies.filter((policy) => policy.level !== 'inactive').sort((a, b) =>
    LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || (a.priority ?? 0) - (b.priority ?? 0)
    || a.id.localeCompare(b.id))[0] || null;
  const news = [...new Map((input.news || []).map((item) => [item.upstream || item.source, item])).values()];
  for (const item of news) {
    requireCase(sources.has(item.source), 'News requires a known source');
  }
  const result = {
    schemaVersion: 1, question: input.question, asOf: input.asOf, periods: input.periods,
    plan: planEvidence(input.question, { candidates: input.candidates, intent: input.intent }),
    baseline, policies, selected, news, sources: [...sources.values()], search: input.search || [],
    formulas: {
      change: 'current - reference', growth: '(current / reference - 1) × 100',
      growthPointChange: 'current published year-on-year rate - prior published year-on-year rate',
      share: 'joint exposure / same-scope denominator × 100',
    },
  };
  const revision = createHash('sha256').update(JSON.stringify(stable(result))).digest('hex');
  return { revision, ...result };
}

export function renderEvidenceBrief(result) {
  const sources = new Map(result.sources.map((source) => [source.id, source]));
  const citation = (id) => {
    const source = sources.get(id);
    return '[' + source.title + '](' + source.url + ')';
  };
  const numbers = result.baseline.map(({ before, after, status, change, growth, growthPointChange }) => {
    const row = after || before;
    const lines = [before, after].filter(Boolean).map((item) =>
      item.period + ' ' + item.value + ' ' + item.unit + '（' + item.scope
      + (item.yoy == null ? '' : '，公布同比 ' + item.yoy + '%') + '） ' + citation(item.source));
    const measure = status === 'comparable'
      ? '差额 ' + change + ' ' + row.unit + (growth == null ? '' : '，金额变化 ' + growth + '%')
        + (growthPointChange == null ? '' : '，公布增速变化 ' + growthPointChange + ' 个百分点')
      : status === 'missing-period' ? '缺少同期读数' : '统计口径待对齐';
    return '- ' + row.region + ' ' + row.measure + '。' + measure + '。' + lines.join('。');
  });
  const selected = result.selected;
  const findings = selected ? [
    selected.title + ' · ' + selected.version,
    '适用期自 ' + selected.effectiveFrom + (selected.effectiveUntil ? ' 至 ' + selected.effectiveUntil + ' 前。' : ' 起。')
      + ' ' + selected.sourceIds.map(citation).join(' '),
    ...(selected.groups[0]?.rows || []).map((row) => '- ' + row.region + ' ' + row.period + ' ' + row.market + ' '
      + row.policyScope + ' ' + row.value + ' ' + row.unit
      + (row.share == null ? '' : '（同口径占比 ' + row.share + '%）') + ' ' + citation(row.source)
      + (row.share == null ? '' : ' ' + citation(row.denominatorSource))),
    ...selected.gaps.map((gap) => '- 待补证。' + gap),
    '', '### 企业核查', '', ...selected.actions.map((action) => '- ' + action),
  ] : ['当前日期缺少已核验的生效政策。'];
  return ['# ' + result.question, '', '复核日期 ' + result.asOf, '', '## 同期基线', '', ...numbers, '',
    '## 政策暴露', '', ...findings, '', '## 参照来源', '',
    ...result.sources.map((source) => '- ' + citation(source.id) + ' · ' + source.locator + ' · ' + source.verifiedOn), '',
  ].join('\n');
}
