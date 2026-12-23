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

export function planEvidence(question, { directions = [], candidates = [], intent = {} } = {}) {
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
