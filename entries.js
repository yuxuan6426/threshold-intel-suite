window.ENTRIES = [
  {
    "id": "harbor",
    "title": "25% 和 21 个百分点",
    "en": "25% vs 21 percentage points",
    "path": "examples/trade-evidence-case.json",
    "anchor": "\"value\": 120",
    "tags": [
      "青岬",
      "增长",
      "同比",
      "25%",
      "21",
      "harbor",
      "Qingjia",
      "growth",
      "points"
    ],
    "evidence": [
      "青岬两期全部市场货值为 120、150 百万元，公布同比为 4%、25%。",
      "Qingjia’s all-market readings are 120 and 150 million yuan. The reported year-on-year rates are 4% and 25%."
    ],
    "request": [
      "从两期金额算增量与增幅，再从两项公布增速算百分点差。",
      "Compute the amount and percentage change, then subtract the two reported growth rates."
    ],
    "expected": [
      "增量 30 百万元，增长 25%，公布同比上升 21 个百分点。",
      "Up 30 million yuan or 25%. Reported growth rose 21 percentage points."
    ],
    "command": "node scripts/case-lab.mjs show harbor",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L44",
    "lookup": "node tools/reuse.mjs show harbor"
  },
  {
    "id": "lanwan",
    "title": "蓝湾为何没有同比",
    "en": "Why Lanwan has no growth figure",
    "path": "src/kernel/evidence-analysis.mjs",
    "anchor": "status: 'missing-pair'",
    "tags": [
      "蓝湾",
      "缺失",
      "目录",
      "同期",
      "Lanwan",
      "missing",
      "baseline"
    ],
    "evidence": [
      "目录列出两地候选表。全部市场资料只有青岬两行。",
      "The catalogue names both ports. Only Qingjia has all-market observations."
    ],
    "request": [
      "逐项检查蓝湾在两个半年中的实际读数，并列出待补期间。",
      "Look for both first-half values for Lanwan. List the missing periods."
    ],
    "expected": [
      "蓝湾为 missing-pair，缺 2025-H1 和 2026-H1 的全部市场货值。",
      "Lanwan is missing-pair. The 2025-H1 and 2026-H1 values for all markets are absent."
    ],
    "command": "node scripts/case-lab.mjs brief harbor en",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L86",
    "lookup": "node tools/reuse.mjs show lanwan"
  },
  {
    "id": "orders",
    "title": "14% 的分母在哪一行",
    "en": "Find the denominator for 14%",
    "path": "examples/trade-evidence-case.json",
    "anchor": "蓝湾模拟市场订单合计",
    "tags": [
      "蓝湾",
      "14%",
      "订单",
      "分母",
      "Lanwan",
      "share",
      "denominator"
    ],
    "evidence": [
      "蓝湾在模拟附件 A 范围内有 14 百万元订单，同一市场合计 100 百万元。",
      "Lanwan has 14 million yuan of covered orders out of 100 million in the same market."
    ],
    "request": [
      "复算蓝湾订单占比，给出市场、期间和分母的行名。",
      "Recalculate Lanwan’s share. Include the market, period and denominator locator."
    ],
    "expected": [
      "2026-H1 模拟市场订单，14 ÷ 100 = 14%。分母行是蓝湾模拟市场订单合计。",
      "In 2026-H1 the fictional market share is 14 ÷ 100 = 14%. The locator is 蓝湾模拟市场订单合计."
    ],
    "command": "node scripts/case-lab.mjs brief harbor",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L144",
    "lookup": "node tools/reuse.mjs show orders"
  },
  {
    "id": "revised",
    "title": "统计范围改变",
    "en": "When coverage changes",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "after.scope =",
    "tags": [
      "口径",
      "范围",
      "直销",
      "修订",
      "scope",
      "coverage"
    ],
    "evidence": [
      "本期改为直销市场，上期仍为全部市场。",
      "The new period covers direct sales. The base covers all markets."
    ],
    "request": [
      "说明为什么两个金额即使单位相同也暂缓比较。",
      "Explain why equal units alone do not justify a comparison."
    ],
    "expected": [
      "scope-review。先取得口径相同的两期金额，再报告增长率。",
      "The result is scope-review. Obtain two readings on the same basis before reporting growth."
    ],
    "command": "node scripts/case-lab.mjs show revised",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L24",
    "lookup": "node tools/reuse.mjs show revised"
  },
  {
    "id": "zero",
    "title": "基期是零，还能算什么",
    "en": "What a zero base permits",
    "path": "src/kernel/evidence-analysis.mjs",
    "anchor": "growth: before.value > 0",
    "tags": [
      "零",
      "基期",
      "差额",
      "zero",
      "base",
      "absolute"
    ],
    "evidence": [
      "青岬起点改为零，本期金额仍为 150 百万元。",
      "Set Qingjia’s first value to zero and keep 150 million yuan in the second period."
    ],
    "request": [
      "只报告数学上有定义的变化，并指出不能填的字段。",
      "Report the defined change and identify the fields to leave empty."
    ],
    "expected": [
      "差额 150 百万元。增长率和公布同比差均为 null。",
      "The difference is 150 million yuan. Both growth and the reported rate difference are null."
    ],
    "command": "node scripts/case-lab.mjs show zero",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L77",
    "lookup": "node tools/reuse.mjs show zero"
  },
  {
    "id": "missing",
    "title": "只缺本期读数",
    "en": "One period missing",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "data.baseline = [before]",
    "tags": [
      "缺失",
      "本期",
      "同期",
      "missing",
      "period"
    ],
    "evidence": [
      "移除青岬本期读数，保留 2025-H1。",
      "Keep only Qingjia’s observation for 2025-H1."
    ],
    "request": [
      "分别说明青岬和蓝湾需要补哪几行。",
      "List the missing observations for each port."
    ],
    "expected": [
      "青岬为 missing-period，需补 2026-H1。蓝湾仍缺两期。",
      "Qingjia is missing-period for 2026-H1. Lanwan still needs both readings."
    ],
    "command": "node scripts/case-lab.mjs show missing",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L32",
    "lookup": "node tools/reuse.mjs show missing"
  },
  {
    "id": "no-denominator",
    "title": "只有金额，没有分母",
    "en": "Amount without a total",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "delete bay[field]",
    "tags": [
      "缺分母",
      "金额",
      "蓝湾",
      "14",
      "denominator",
      "share"
    ],
    "evidence": [
      "保留蓝湾覆盖额，移除分母及出处。",
      "Keep Lanwan’s covered amount and remove the denominator and its reference."
    ],
    "request": [
      "写出仍然可用的金额。说明要发布占比还差哪些信息。",
      "State the amount still supported and what is needed to publish a share."
    ],
    "expected": [
      "保留 14 百万元，share 为 null。需补同口径订单总额与出处。",
      "Keep 14 million yuan. Share is null until a matching total and its source can be cited."
    ],
    "command": "node scripts/case-lab.mjs show no-denominator",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L34",
    "lookup": "node tools/reuse.mjs show no-denominator"
  },
  {
    "id": "one-city",
    "title": "蓝湾资料不全",
    "en": "One city with complete records",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "bay.coverage = 'partial'",
    "tags": [
      "蓝湾",
      "覆盖",
      "单市",
      "city",
      "partial"
    ],
    "evidence": [
      "模拟政策下，蓝湾订单记录缺项。",
      "Lanwan has incomplete order records for this policy."
    ],
    "request": [
      "检查哪些城市可以出现在政策观察部分。",
      "Identify the cities with adequate records for the policy section."
    ],
    "expected": [
      "只列青岬。蓝湾进入待补项。",
      "Only Qingjia qualifies. Lanwan remains a gap."
    ],
    "command": "node scripts/case-lab.mjs show one-city",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L36",
    "lookup": "node tools/reuse.mjs show one-city"
  },
  {
    "id": "province",
    "title": "只到省一级",
    "en": "Province-level evidence",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "region: '南帆省'",
    "tags": [
      "南帆省",
      "11%",
      "省级",
      "province",
      "Nanfan"
    ],
    "evidence": [
      "把两市资料换成独立的省级模拟记录。",
      "Replace the city rows with a separate fictional provincial observation."
    ],
    "request": [
      "列示省级金额和比例，保留省级口径。",
      "Report the provincial amount and share at their original geographic level."
    ],
    "expected": [
      "南帆省 33 ÷ 300 = 11%。无法由此拆分两市。",
      "Nanfan Province has 33 ÷ 300 = 11%. This cannot be allocated to individual ports."
    ],
    "command": "node scripts/case-lab.mjs show province",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L39",
    "lookup": "node tools/reuse.mjs show province"
  },
  {
    "id": "checklist",
    "title": "只有条款时怎么写",
    "en": "When only the policy is available",
    "path": "src/kernel/scenarios.mjs",
    "anchor": "policy.observations = []",
    "tags": [
      "条款",
      "核查",
      "清单",
      "checklist",
      "law"
    ],
    "evidence": [
      "保留模拟条款和核查动作，移走订单明细。",
      "Keep the fictional policy and actions. Remove the order details."
    ],
    "request": [
      "给企业列核对步骤，指出所缺证据。",
      "List the checks and missing records for a business reviewer."
    ],
    "expected": [
      "checklist。按产品类型与买方市场核实订单，待补联合明细。",
      "Checklist only. Match orders to product types and buyer markets, then obtain joint coverage."
    ],
    "command": "node scripts/case-lab.mjs brief checklist en",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L44",
    "lookup": "node tools/reuse.mjs show checklist"
  },
  {
    "id": "inactive",
    "title": "失效日期算当天吗",
    "en": "On the policy end date",
    "path": "src/kernel/evidence-analysis.mjs",
    "anchor": "asOf >= policy.effectiveUntil",
    "tags": [
      "失效",
      "复核日期",
      "到期",
      "inactive",
      "expired"
    ],
    "evidence": [
      "模拟条款的结束日恰好等于复核日。",
      "The end date equals the date under review."
    ],
    "request": [
      "根据案例约定判断当天是否适用，指出选择的条款。",
      "Apply the example’s date convention and identify the selected policy."
    ],
    "expected": [
      "结束日不计入，selected 为 null。此规则属于本示例。",
      "The end date is exclusive. The selected policy is null under this example’s convention."
    ],
    "command": "node scripts/case-lab.mjs show inactive",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L104",
    "lookup": "node tools/reuse.mjs show inactive"
  },
  {
    "id": "receipt",
    "title": "核对两份输出",
    "en": "Check both outputs",
    "path": "scripts/evidence.mjs",
    "anchor": "const expected = ['decision-brief.md', 'evidence.json']",
    "tags": [
      "回执",
      "简报",
      "核对",
      "receipt",
      "verify",
      "hash"
    ],
    "evidence": [
      "导出会写入两份结果与一个 receipt.json。",
      "An export produces two artifacts and a receipt.json file."
    ],
    "request": [
      "查看复核命令，列明它核对的文件。",
      "Inspect the verification command and list the files it checks."
    ],
    "expected": [
      "--verify 指向结果目录，核对 evidence.json 和 decision-brief.md 的长度及 SHA-256。",
      "Use --verify on the result directory to check byte counts and SHA-256 for evidence.json and decision-brief.md."
    ],
    "command": "node scripts/evidence.mjs --help",
    "url": "https://github.com/yuxuan6426/threshold-intel-suite/blob/main/scripts/evidence.mjs#L22",
    "lookup": "node tools/reuse.mjs show receipt"
  }
];
