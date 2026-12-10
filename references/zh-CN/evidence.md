# 可复算的公开数据决策案例

从套件根目录运行离线样例。样例中的地点、政策和数据均为合成内容。

~~~sh
npm run evidence -- --case examples/trade-evidence-case.json --out-dir .cache/evidence-demo
node scripts/check-evidence.mjs
~~~

输出目录包含 evidence.json 和 decision-brief.md。输入结构以样例为准。

- 问题记录 schemaVersion、question、asOf 及前后两个 periods。intent.regions 和 intent.measures 接受地区和指标名称。
- 来源记录 id、title、url、kind、locator、verifiedOn。政府原始统计使用 statistics，明确归因到上游部门的转引用 attributed-statistics，已复核法规用 law。
- baseline 每个地区、指标、期间一条，带 scope、unit、value 及可选公布同比 yoy。核验统计口径相同后使用同一个 scope。
- policies 记录法规版本、生效期间、来源、适用摘要、核查动作及缺口。量化观测记录地区、期间、市场、政策范围、指标、单位、口径及数值。确认联合覆盖完整时填 coverage 为 complete。分母需同口径，并附来源及原文定位。按可比两市、单市、省级、核查清单选择，同等覆盖时按 priority 小值优先。
- 新闻用博查或公开检索发现，核对原文并填写来源和关系。多篇同源转载使用相同 upstream。政策条文与统计读数分别绑定上游出处。
