window.COURSE = {
  "title": [
    "阈值 · 把原始读数写成可复核的简报",
    "Threshold · From raw figures to a verifiable brief"
  ],
  "kicker": [
    "模拟港口统计 · 两个上半年",
    "Fictional ports · Two first halves"
  ],
  "lead": [
    "青岬的零部件货值从 120 增到 150 百万元，增长 25%。两期公布的同比增速从 4% 升到 25%，相差 21 个百分点。用同一组模拟资料核对分母、追到原始行，再生成一份带出处的简报。",
    "Qingjia’s cargo value rose from 120 to 150 million yuan, up 25%. Its reported growth rate went from 4% to 25%, a rise of 21 percentage points. Follow the fictional figures to their source rows and produce a brief with citations."
  ],
  "heading": [
    "让助手复核一条结论",
    "Ask an agent to check a claim"
  ],
  "search": [
    "按地名、分母或缺失值查找。每项都给出源文件、行号、离线命令和可核对的预期结果。",
    "Search by port, denominator or missing value. Each task has a source line, an offline command and an expected result."
  ],
  "placeholder": [
    "试试 蓝湾、21、分母",
    "Try Lanwan, 21 or denominator"
  ],
  "sourceTitle": [
    "示例、来源与边界",
    "About the example"
  ],
  "source": [
    "青岬、蓝湾、南帆省、金额、条款与 example.org 链接均为虚构。输入取自 examples/trade-evidence-case.json，情景变更记录在 src/kernel/scenarios.mjs。页面和命令行使用同一个核算模块。",
    "Qingjia, Lanwan, Nanfan Province, the figures, laws and example.org references are fictional. The lab uses examples/trade-evidence-case.json and the variations in src/kernel/scenarios.mjs. The page and CLI share the calculation code."
  ],
  "rights": [
    "代码按 Apache-2.0 许可，沿用 Skill Cell Kit 的贡献说明。外部刊物与所引数据适用各自的使用条款。",
    "The software uses Apache-2.0 with attribution to Skill Cell Kit. The newspaper and its data retain their respective terms."
  ],
  "limits": [
    "试算在浏览器内完成。来源链接只检查格式，文件回执只核对内容是否一致。使用自己的材料时，请核实原文、口径和适用日期。生产数字报需另备授权数据和生产脚本。",
    "The lab runs in your browser. Source links receive a format check. Receipts compare file bytes. Confirm the original documents, scope and effective dates yourself. Producing the newspaper requires separate authorized data and production scripts."
  ],
  "guard": [
    "标明模拟性质，区分货值、增速与百分点。注明范围、单位和期间，缺失项留空。",
    "Label the case fictional. Distinguish amounts, growth rates and percentage points. State scope, unit and periods. Leave missing values blank."
  ],
  "name": "阈值 · 核数台",
  "repo": "https://github.com/yuxuan6426/threshold-intel-suite",
  "drill": false,
  "first": "harbor",
  "runtime": "Node.js 22.13+",
  "docs": [
    "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/README.md",
    "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/README.en.md"
  ],
  "maintain": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/docs/ARCHITECTURE.md",
  "assets": [
    [
      "agent.json",
      "./agent.json"
    ],
    [
      "llms.txt",
      "./llms.txt"
    ],
    [
      "llms-full.txt",
      "./llms-full.txt"
    ]
  ]
};
window.ThresholdEvidence = (()=>{
"use strict";
const {planEvidence} = (()=>{
const CITIES = '杭州|宁波|温州|绍兴|嘉兴|湖州|金华|衢州|舟山|台州|丽水';
const REGION_PATTERN = new RegExp('浙江|全省|' + CITIES, 'gu');
const PROVINCE_PREFIX = new RegExp('浙江省?\\s*(?=' + CITIES + ')', 'gu');
const MEASURES = ['进出口', '出口', '进口', '利润', '用电', '研发', '亩均', '机器人', '招标', '补助', '园区', '订单'];
const MEASURE_PATTERN = new RegExp(MEASURES.join('|'), 'gu');
const MONTH_RANGE = /^(0?[1-9]|1[0-2])\s*月?\s*(?:至|到|[-–—~～])\s*(0?[1-9]|1[0-2])\s*月/u;
const MONTH = /^(?:[-/]\s*)?(0?[1-9]|1[0-2])\s*月|^[-/](0?[1-9]|1[0-2])(?![0-9])/u;
const PERIOD_VALUE = /^(?:19|20)[0-9]{2}(?:-(?:0[1-9]|1[0-2]|Q[1-4]|H[12]))?$/u;
const QUARTER_NUMBER = { 一: 1, 二: 2, 三: 3, 四: 4 };
const CATALOG_URL = 'https://data.zjzwfw.gov.cn/jdop_front/channal/data_public.do';

function listIncludesTerm(values, term) {
  return Array.isArray(values) && values.some((value) => String(value).toLowerCase().includes(term.toLowerCase()));
}

function evidenceUrlKey(value) {
  if (typeof value !== 'string' || /\s/u.test(value)) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password
      ? url.hostname + url.pathname.replace(/\/+$/u, '') + url.search : '';
  } catch (_) {
    return '';
  }
}

function tableSourceUrls(candidate) {
  const directoryKeys = new Set([evidenceUrlKey(CATALOG_URL), evidenceUrlKey(candidate.catalog_url)]);
  return (Array.isArray(candidate.source_urls) ? candidate.source_urls : []).filter((value) => {
    const key = evidenceUrlKey(value);
    return Boolean(key) && !directoryKeys.has(key);
  });
}

function requestedPeriods(text) {
  text = text.normalize('NFKC');
  const years = [...text.matchAll(/(?<![0-9])20[0-9]{2}(?![0-9])/gu)];
  const requests = years.flatMap(([year], index) => {
    const suffix = text.slice(years[index].index + 4, years[index + 1]?.index).replace(/^\s*(?:年\s*)?/u, '');
    const range = suffix.match(MONTH_RANGE);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (end < start) return [{ year, label: monthRequest(year, start).label + '–' + monthRequest(year, end).label, grain: 'invalid' }];
      return Array.from({ length: end - start + 1 }, (_, offset) => monthRequest(year, start + offset));
    }
    const quarter = suffix.match(/^前\s*([一二三四1-4])\s*个?季度|^(?:第\s*)?([一二三四1-4])\s*季度|^-?\s*Q([1-4])(?![0-9])/iu);
    if (quarter) {
      const number = quarter[1] || quarter[2] || quarter[3];
      const end = QUARTER_NUMBER[number] || Number(number);
      const start = quarter[1] ? 1 : end;
      return Array.from({ length: end - start + 1 }, (_, offset) => {
        const number = start + offset;
        return { year, label: year + '-Q' + number, grain: 'quarter', number };
      });
    }
    const month = suffix.match(MONTH);
    if (month) return [monthRequest(year, Number(month[1] || month[2]))];
    const half = suffix.match(/^上半年|^前\s*(?:6|六)\s*个?月|^下半年|^-?\s*H[12](?![0-9])/iu);
    if (half) {
      const number = /(?:下半年|2)$/u.test(half[0]) ? 2 : 1;
      return [{ year, label: year + '-H' + number, grain: 'half', number }];
    }
    if (/^(?:-?[HQ]\d|(?:第|前)?\d+\s*(?:月|季度)|-\d)/iu.test(suffix)) {
      return [{ year, label: year + ' 期间格式', grain: 'invalid' }];
    }
    // A single observation in a year never establishes annual coverage.
    return [{ year, label: year, grain: 'annual' }];
  });
  return { years: [...new Set(years.map(([year]) => year))], requests };
}

function monthRequest(year, number) {
  return { year, label: year + '-' + String(number).padStart(2, '0'), grain: 'month' };
}

function periodMonths({ year, grain, number }) {
  const start = grain === 'quarter' ? (number - 1) * 3 + 1 : 1;
  const count = grain === 'quarter' ? 3 : 12;
  return Array.from({ length: count }, (_, offset) => monthRequest(year, start + offset).label);
}

function halfYearQuarters({ year, number }) {
  const start = (number - 1) * 2 + 1;
  return [start, start + 1].map((number) => ({ year, label: year + '-Q' + number, grain: 'quarter', number }));
}

function coversPeriod(observed, { year, label, grain, number }) {
  if (grain === 'invalid') return false;
  if (observed.has(label)) return true;
  if (grain === 'month') return false;
  if (grain === 'annual') return [1, 2].every(h => coversPeriod(observed, {year, label:year + '-H' + h, grain:'half', number:h}));
  if (grain === 'half') return halfYearQuarters({ year, number }).every((quarter) => coversPeriod(observed, quarter));
  return periodMonths({ year, grain, number }).every((month) => observed.has(month));
}

function periodGap(observed, request) {
  if (request.grain === 'annual') return request.label + ' 全年';
  if (request.grain === 'half') {
    const quarters = halfYearQuarters(request);
    const gaps = quarters.filter((quarter) => !coversPeriod(observed, quarter)).map((quarter) => periodGap(observed, quarter));
    return gaps.length === 2 && gaps.every((gap, index) => gap === quarters[index].label) ? request.label : gaps.join('、');
  }
  if (request.grain !== 'quarter') return request.label;
  const months = periodMonths(request);
  const missingMonths = months.filter((month) => !observed.has(month));
  return missingMonths.length < months.length ? missingMonths.join('、') : request.label;
}

function planEvidence(question, { directions = [], candidates = [], intent = {} } = {}) {
  const text = String(question || '').trim();
  const names = text.replace(PROVINCE_PREFIX, '').match(REGION_PATTERN) || [];
  const regions = [...new Set(intent.regions || names.map((name) => name === '全省' ? '浙江' : name))];
  const requestedMeasures = new Set(text.match(MEASURE_PATTERN) || []);
  const measures = [...new Set(intent.measures || MEASURES.filter((name) => requestedMeasures.has(name)))];
  const region = regions[0] || 'unspecified';
  const measure = measures[0] || 'unspecified';
  const { years, requests } = requestedPeriods(text);
  const period = years.length ? years.join('–') : 'unspecified';
  const coveredPairs = new Set();
  const requestedPairs = regions.flatMap((area) => measures.map((metric) => [area, metric]));
  const comparison = requestedPairs.length > 1;
  const matches = candidates.map((candidate) => {
    const numericFields = candidate.numeric_fields || candidate.numericFields || [];
    const fieldMeasures = new Set(Array.isArray(numericFields) ? numericFields.join(' ').match(MEASURE_PATTERN) || [] : []);
    const matchedRegions = regions.filter((name) => intent.regions ? candidate.region === name : String(candidate.region || '').includes(name));
    const matchedMeasures = measures.filter((name) => Array.isArray(numericFields) && (intent.measures ? numericFields.includes(name) : fieldMeasures.has(name)));
    const matchedTerms = [...matchedRegions, ...matchedMeasures];
    if ((regions.length || measures.length) && !matchedTerms.length) return null;
    const coverageStatus = candidate.coverage_status || candidate.coverageStatus || 'unknown';
    const observed = new Set([
      ...(Array.isArray(candidate.observed_period_values) ? candidate.observed_period_values : []),
      candidate.first_period, candidate.last_period,
    ].filter((value) => typeof value === 'string' && PERIOD_VALUE.test(value)));
    const missingPeriods = requests.filter((request) => !coversPeriod(observed, request));
    const periodMatch = missingPeriods.length === 0;
    const missingPeriodLabels = missingPeriods.map((request) => periodGap(observed, request));
    const missingRegions = regions.filter((name) => !matchedRegions.includes(name));
    const missingMeasures = measures.filter((name) => !matchedMeasures.includes(name));
    const sourceUrls = tableSourceUrls(candidate);
    const sourceMatch = sourceUrls.length > 0;
    const rowsMatch = coverageStatus === 'matched_count'
      && Number.isSafeInteger(candidate.returned_rows) && Number.isSafeInteger(candidate.numeric_measure_count)
      && candidate.returned_rows === candidate.expected_rows
      && candidate.returned_rows > 0
      && candidate.numeric_measure_count > 0;
    if (periodMatch && sourceMatch && rowsMatch) {
      for (const area of matchedRegions) {
        for (const metric of matchedMeasures) coveredPairs.add(area + '/' + metric);
      }
    }
    const complete = !missingRegions.length && !missingMeasures.length && periodMatch && sourceMatch && rowsMatch;
    const checks = [
      ...(missingRegions.length ? ['补齐' + missingRegions.join('、') + '统计范围'] : []),
      ...(missingMeasures.length ? ['核对或补齐' + missingMeasures.join('、') + '数值字段'] : []),
      ...(!periodMatch ? ['核对或补齐统计期间 ' + missingPeriodLabels.join('、')] : []),
      ...(!rowsMatch ? ['核对目录声明行数与取得的详情行'] : []),
      ...(!sourceMatch ? ['补齐表级来源链接'] : []),
    ];
    return {
      id: candidate.id || '', title: candidate.title || '', provider: candidate.provider || '',
      matchedTerms, coverageStatus, evidenceGrade: candidate.evidence_grade || candidate.evidenceGrade || 'unassessed',
      // Discovery checks URL structure locally. No network verification is implied.
      sourceVerified: false, sourceLinkAvailable: sourceMatch,
      period: [candidate.first_period, candidate.last_period].filter(Boolean).join('–') || candidate.period_scope || 'unspecified',
      sourceUrls, catalogUrl: evidenceUrlKey(candidate.catalog_url) ? candidate.catalog_url : '', checks,
      missingPeriods: missingPeriodLabels,
      limits: candidate.limits || candidate.period_scope || '目录匹配仅用于发现候选，结论须核对数据详情和来源原文。',
      complete, scopeMatches: matchedTerms.length, periodMatch,
      coveredPeriods: requests.length - missingPeriods.length,
    };
  }).filter(Boolean).sort((left, right) => Number(right.complete) - Number(left.complete)
    || right.scopeMatches - left.scopeMatches || Number(right.periodMatch) - Number(left.periodMatch)
    || right.coveredPeriods - left.coveredPeriods || Number(right.sourceLinkAvailable) - Number(left.sourceLinkAvailable)
    || left.title.localeCompare(right.title, 'zh-CN')).slice(0, 12);
  const missing = {
    measure: measure === 'unspecified' ? ['请明确要比较或计算的指标'] : [],
    region: region === 'unspecified' ? ['请明确地区范围'] : [],
    period: period === 'unspecified' ? ['请明确统计期间'] : [],
    denominator: /占比|比例|率|强度|人均/u.test(text) ? ['需核对分母指标、统计范围与单位'] : [],
  };
  if (measures.includes('利润') && /单月|当月/u.test(text)) {
    missing.calculation = ['补查直接发布的单月利润，或核对同表本月与上月的累计值及修订记录'];
  }
  const uncoveredPairs = requestedPairs.filter(([area, metric]) => !coveredPairs.has(area + '/' + metric));
  if (comparison) {
    missing.comparison = uncoveredPairs.map(([area, metric]) => '补齐' + area + '「' + metric + '」在所问期间的详情与表级来源');
  }
  const allMissing = Object.values(missing).flat();
  const status = requestedPairs.length && uncoveredPairs.length === 0 && allMissing.length === 0 ? 'supported'
    : matches.length ? 'partial' : 'unavailable';
  const nextChecks = [
    ...allMissing,
    ...(matches.length ? ['打开候选来源详情，核对字段、统计口径、覆盖期间和原文。'] : ['补充指标关键词或数据来源范围后重新检索。']),
    '核对新闻发布日期、检索窗口和原文事实，再形成结论。',
    ...(comparison ? ['比较前对齐各表的统计口径、单位和期间。'] : []),
  ];
  return {
    schemaVersion: 1, question: text,
    intent: { measure, region, measures, regions, period, requestedPeriods: [...new Set(requests.map(({ label }) => label))] }, status,
    candidates: matches.map(({ complete: _complete, scopeMatches: _scopeMatches, periodMatch: _periodMatch, coveredPeriods: _coveredPeriods, ...item }) => item),
    directions: directions.filter((item) => {
      const metricMatch = !measures.length || measures.some((name) => listIncludesTerm(item.supported_metrics || item.metrics, name));
      const directionRegion = item.geographies || item.regions;
      const directionRegionMatch = !regions.length || regions.some((name) => listIncludesTerm(directionRegion, name));
      return metricMatch && directionRegionMatch;
    }).slice(0, 6),
    missing, nextChecks,
  };
}

return {planEvidence};
})();
const {analyzeEvidenceCase, serializeAnalysis, renderEvidenceBrief} = (()=>{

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

function analyzeEvidenceCase(input) {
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

const serializeAnalysis = result => JSON.stringify(stable(result));

// A finding cites the supplied source. Its label stays in the source language.
function plain(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]+/gu, ' ').trim()
    .replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
    .replace(/[\\`*_[\]]/gu, '\\$&');
}

function renderEvidenceBrief(result, { language = 'zh-CN' } = {}) {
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

return {analyzeEvidenceCase, serializeAnalysis, renderEvidenceBrief};
})();
const {makeScenario, scenarios} = (()=>{
// These transformations apply only to the fictional teaching case. Business
// inputs go directly to scripts/evidence.mjs and are never modified by this lab.
const scenarios = Object.freeze([
  ['harbor', '两期可比', 'Matched periods'],
  ['revised', '统计范围变了', 'Scope changed'],
  ['zero', '基期为零', 'Zero base'],
  ['missing', '缺本期读数', 'Missing period'],
  ['no-denominator', '缺蓝湾分母', 'Missing total'],
  ['one-city', '单市有资料', 'One city'],
  ['province', '只有省级数', 'Province only'],
  ['checklist', '只有条款', 'Checklist only'],
  ['inactive', '条款到期', 'Expired policy'],
]);

function makeScenario(sample, key = 'harbor', values = {}) {
  if (sample?.synthetic !== true || !scenarios.some(([id]) => id === key)) {
    throw new Error('Choose a listed scenario from the fictional example.');
  }
  const data = structuredClone(sample);
  const [before, after] = data.baseline;
  const [policy] = data.policies;
  const [cape, bay] = policy.observations;
  if (key === 'revised') {
    after.scope = '仅直销市场';
    delete after.yoy;
  }
  if (key === 'zero') {
    before.value = 0;
    delete before.yoy;
    delete after.yoy;
  }
  if (key === 'missing') data.baseline = [before];
  if (key === 'no-denominator') {
    for (const field of ['denominator', 'denominatorScope', 'denominatorSource', 'denominatorLocator']) delete bay[field];
  }
  if (key === 'one-city') bay.coverage = 'partial';
  if (key === 'province') {
    policy.observations = [{
      ...cape, region: '南帆省', level: 'province', value: 33, denominator: 300,
      denominatorLocator: '模拟表 · 分母行 · 南帆省模拟市场订单合计',
    }];
  }
  if (key === 'checklist') {
    policy.observations = [];
    policy.gaps.push('补齐同一市场、产品、期间和地区的订单明细。');
  }
  if (key === 'inactive') policy.effectiveUntil = data.asOf;

  // Changing the readings does not create a pair of published rates.
  for (const [field, row] of [['before', before], ['after', after]]) {
    const value = values[field];
    if (value === undefined || value === row.value) continue;
    if (!data.baseline.includes(row) || (key === 'zero' && row === before)) throw new Error('Fixed observation.');
    if (!Number.isFinite(value) || value < 0) throw new Error('Use a non-negative reading.');
    row.value = value;
    delete before.yoy;
    delete after.yoy;
  }
  if (values.total !== undefined) {
    if (!policy.observations.includes(bay) || bay.coverage !== 'complete' || bay.denominator == null
        || key === 'inactive' || !Number.isFinite(values.total) || values.total < bay.value) {
      throw new Error('Supply a Blue Bay total at least as large as its covered amount.');
    }
    bay.denominator = values.total;
  }
  return data;
}

return {makeScenario, scenarios};
})();
return { sample: {"schemaVersion":1,"synthetic":true,"question":"青岬和蓝湾 2025 年上半年及 2026 年上半年零部件货值怎么变？","asOf":"2026-12-10","periods":["2025-H1","2026-H1"],"intent":{"regions":["青岬","蓝湾"],"measures":["零部件货值"]},"sources":[{"id":"fixture-trade","title":"模拟港口统计","url":"https://example.org/simulated-trade","kind":"statistics","locator":"模拟表，合成数据","verifiedOn":"2026-12-10"},{"id":"fixture-law","title":"模拟政策文本","url":"https://example.org/simulated-law","kind":"law","locator":"模拟附件 A","verifiedOn":"2026-12-10"}],"baseline":[{"region":"青岬","period":"2025-H1","measure":"零部件货值","unit":"百万元","scope":"全部市场","value":120,"yoy":4,"source":"fixture-trade"},{"region":"青岬","period":"2026-H1","measure":"零部件货值","unit":"百万元","scope":"全部市场","value":150,"yoy":25,"source":"fixture-trade"}],"candidates":[{"id":"青岬","title":"青岬模拟统计","region":"青岬","numeric_fields":["零部件货值"],"observed_period_values":["2025-H1","2026-H1"],"coverage_status":"matched_count","returned_rows":2,"expected_rows":2,"numeric_measure_count":1,"source_urls":["https://example.org/simulated-trade"]},{"id":"蓝湾","title":"蓝湾模拟统计","region":"蓝湾","numeric_fields":["零部件货值"],"observed_period_values":["2025-H1","2026-H1"],"coverage_status":"matched_count","returned_rows":2,"expected_rows":2,"numeric_measure_count":1,"source_urls":["https://example.org/simulated-trade"]}],"policies":[{"id":"fixture-policy","title":"模拟市场准入政策","version":"模拟版本","effectiveFrom":"2026-01-01","sourceIds":["fixture-law"],"actions":["按产品类型与买方市场核对订单。"],"gaps":[],"observations":[{"region":"青岬","period":"2026-H1","level":"city","market":"模拟市场","policyScope":"模拟附件 A","scope":"模拟市场零部件订单","measure":"零部件货值","unit":"百万元","source":"fixture-trade","coverage":"complete","value":10,"denominator":100,"denominatorSource":"fixture-trade","denominatorLocator":"模拟表 · 分母行 · 青岬模拟市场订单合计","denominatorScope":"模拟市场零部件订单"},{"region":"蓝湾","period":"2026-H1","level":"city","market":"模拟市场","policyScope":"模拟附件 A","scope":"模拟市场零部件订单","measure":"零部件货值","unit":"百万元","source":"fixture-trade","coverage":"complete","value":14,"denominator":100,"denominatorSource":"fixture-trade","denominatorLocator":"模拟表 · 分母行 · 蓝湾模拟市场订单合计","denominatorScope":"模拟市场零部件订单"}]}]}, analyzeEvidenceCase, serializeAnalysis, renderEvidenceBrief, makeScenario, scenarios };
})();
