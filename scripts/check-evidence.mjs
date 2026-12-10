import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildEvidenceCase, renderEvidenceBrief } from '../src/kernel/evidence-case.mjs';

const example = JSON.parse(readFileSync(new URL('../examples/trade-evidence-case.json', import.meta.url), 'utf8'));
const result = buildEvidenceCase(example);
assert.equal(result.selected.level, 'two-cities');
assert.equal(result.selected.groups[0].rows[0].share, 10);
assert.equal(result.plan.status, 'supported');
assert.equal(result.baseline[0].change, 30);
assert.equal(result.baseline[0].growth, 25);
assert.equal(result.baseline[0].growthPointChange, 21);
assert.equal(buildEvidenceCase(structuredClone(example)).revision, result.revision);
assert.match(renderEvidenceBrief(result), /模拟市场准入政策/u);

const city = structuredClone(example);
city.policies[0].observations[0].denominator = null;
city.policies[0].observations[1].market = '另一市场';
city.baseline[1].scope = '经修订口径';
const single = buildEvidenceCase(city);
assert.equal(single.selected.level, 'city');
assert.equal(single.baseline[0].status, 'scope-review');
assert.equal(single.baseline[0].growth, undefined);

const missing = structuredClone(example);
missing.baseline.pop();
missing.policies[0].observations[0].coverage = 'partial';
missing.policies[0].observations[1].level = 'province';
const province = buildEvidenceCase(missing);
assert.equal(province.selected.level, 'province');
assert.equal(province.baseline[0].status, 'missing-period');
assert.ok(province.selected.gaps.length);
missing.policies[0].observations.pop();
assert.equal(buildEvidenceCase(missing).selected.level, 'checklist');
missing.policies[0].effectiveFrom = '2027-01-01';
assert.equal(buildEvidenceCase(missing).selected, null);
assert.notEqual(buildEvidenceCase(missing).revision, province.revision);
missing.baseline.push({ ...missing.baseline[0], value: 1 });
assert.throws(() => buildEvidenceCase(missing), /Conflicting observations/u);

const wrongDenominator = structuredClone(example);
wrongDenominator.policies[0].observations[0].denominatorScope = '其他地区';
assert.throws(() => buildEvidenceCase(wrongDenominator), /denominator/u);
const repeatedNews = structuredClone(example);
repeatedNews.news = [
  { upstream: 'same-release', source: 'fixture-trade' },
  { upstream: 'same-release', source: 'fixture-law' },
];
assert.equal(buildEvidenceCase(repeatedNews).news.length, 1);
console.log('Evidence case checks passed.');
