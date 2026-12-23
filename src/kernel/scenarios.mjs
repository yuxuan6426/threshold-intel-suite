// These transformations apply only to the fictional teaching case. Business
// inputs go directly to scripts/evidence.mjs and are never modified by this lab.
export const scenarios = Object.freeze([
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

export function makeScenario(sample, key = 'harbor', values = {}) {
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
