import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildEvidenceCase, renderEvidenceBrief } from '../src/kernel/evidence-case.mjs';
import { planEvidence } from '../src/kernel/evidence-planner.mjs';
import { makeScenario, scenarios } from '../src/kernel/scenarios.mjs';

const sample = JSON.parse(readFileSync(new URL('../examples/trade-evidence-case.json', import.meta.url), 'utf8'));
const run = (key, edits) => buildEvidenceCase(makeScenario(sample, key, edits));
const edit = fn => { const data = structuredClone(sample); fn(data); return buildEvidenceCase(data); };

test('table discovery, observed values and published rates stay distinct', () => {
  const r = run('harbor');
  assert.equal(r.plan.status, 'supported');
  assert.ok(r.plan.candidates.every(c => c.sourceLinkAvailable && !c.sourceVerified));
  const [a,b] = r.baseline;
  assert.deepEqual([a.change, a.growth, a.growthPointChange], [30, 25, 21]);
  assert.equal(b.status, 'missing-pair');
  assert.deepEqual(b.missingPeriods, sample.periods);
  assert.equal(b.region, '蓝湾');
  assert.deepEqual(r.selected.groups[0].rows.map(row => row.share), [10, 14]);
  const brief = renderEvidenceBrief(r);
  assert.match(brief, /21 个百分点/u);
  assert.match(brief, /蓝湾 零部件货值 · 待补同期读数 2025-H1、2026-H1/u);
  assert.match(brief, /蓝湾模拟市场订单合计/u);
  const en = renderEvidenceBrief(r, { language: 'en' });
  assert.match(en, /21 percentage points/u);
  assert.match(en, /fictional/u);
  assert.ok([brief,en].every(text => text.includes(r.revision)));
});

test('scenarios are repeatable, independent and leave the source untouched', () => {
  const start = structuredClone(sample);
  const revisions = new Set();
  for (const [key] of scenarios) {
    const { revision } = run(key);
    assert.match(revision, /^[0-9a-f]{64}$/u);
    assert.equal(run(key).revision, revision);
    revisions.add(revision);
  }
  assert.equal(revisions.size, scenarios.length);
  assert.deepEqual(start, sample);
  assert.deepEqual(run('harbor'), buildEvidenceCase(sample));
  assert.throws(() => makeScenario(sample, 'unlisted'));
  assert.throws(() => makeScenario({...sample, synthetic: false}, 'harbor'));
});

test('revisions do not invent a published rate, and a lower total means a decline', () => {
  const r = run('harbor', { after: 96, total: 56 });
  assert.deepEqual([r.baseline[0].growth,r.baseline[0].growthPointChange],[-20, null]);
  assert.equal(r.selected.groups[0].rows[1].share, 25);
  assert.equal(run('harbor', { before: 150 }).baseline[0].growth, 0);
  assert.equal(run('harbor', { after: 0 }).baseline[0].growth, -100);
  assert.throws(() => run('harbor', { total: 13 }));
  assert.throws(() => run('zero', { before: 10 }));
  assert.throws(() => run('harbor', { after: -5 }));
});

test('changed scope, zero base and missing values have distinct outputs', () => {
  const rev = run('revised').baseline[0];
  assert.equal(rev.status, 'scope-review');
  assert.equal(rev.growth, undefined);
  assert.equal(rev.change, undefined);
  const zero = run('zero').baseline[0];
  assert.equal(zero.growth, null);
  assert.equal(zero.change, 150);
  const absent = run('missing').baseline[0];
  assert.equal(absent.status, 'missing-period');
  assert.deepEqual(absent.missingPeriods, ['2026-H1']);
  assert.equal(edit(x => {x.baseline[1].unit = '万元';}).baseline[0].diagnosticRatio, undefined);
});

test('policy selection respects coverage, denominators and exclusive end dates', () => {
  const missing = run('no-denominator').selected.groups[0].rows[1];
  assert.equal(missing.value,14);
  assert.equal(missing.share, null);
  assert.equal(run('one-city').selected.level, 'city');
  assert.equal(run('province').selected.level, 'province');
  assert.equal(run('province').selected.groups[0].rows[0].share, 11);
  assert.equal(run('checklist').selected.level, 'checklist');
  assert.equal(run('inactive').selected, null);
  assert.equal(edit(x => {x.policies[0].effectiveFrom = x.asOf;}).selected.level,'two-cities');
});

test('rejects ambiguous observations, invalid dates and unsupported denominators', () => {
  for (const change of [
    x=>x.sources.push(x.sources[0]),
    x=>x.baseline.push(x.baseline[0]),
    x=>x.policies.push(x.policies[0]),
    x=>x.periods.reverse(),
    x=>{x.asOf='2026-02-30';},
    x=>{x.sources[0].verifiedOn='2030-01-01';},
    x=>{x.sources[0].kind='law';},
    x=>{x.baseline[0].value=-1;},
    x=>{x.baseline[0].value=Number.MIN_VALUE;},
    x=>{x.policies[0].observations[1].denominator=13;},
    x=>{x.policies[0].observations[1].denominatorLocator=' ';},
    x=>{x.policies[0].observations[1].denominatorSource='fixture-law';},
    x=>{x.policies[0].observations[1].denominatorScope='其他';},
    x=>{x.candidates=[null];},
    x=>{x.intent=null;},
  ]) assert.throws(() => edit(change));
});

test('four quarters cover a year, partial and fractional row counts do not', () => {
  const c = { ...sample.candidates[0], observed_period_values: ['2026-Q1','2026-Q2','2026-Q3','2026-Q4'] };
  const plan = edits => planEvidence('青岬 2026 年零部件货值', {
    intent:{regions:['青岬'],measures:['零部件货值']}, candidates:[{...c,...edits}],
  }).status;
  assert.equal(plan({}), 'supported');
  assert.equal(plan({observed_period_values:c.observed_period_values.slice(0,3)}), 'partial');
  assert.equal(plan({returned_rows:2.5, expected_rows:2.5}), 'partial');
  assert.equal(plan({returned_rows:1}), 'partial');
  assert.equal(plan({source_urls:[]}), 'partial');
  assert.equal(plan({observed_period_values:['2026-H1','2026-H2']}), 'supported');
  assert.equal(plan({observed_period_values:['2026-01']}), 'partial');
});
