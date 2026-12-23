# threshold-intel-suite · 检索与复用

[English](agent.en.md) · [README](../README.md) · [Pages](https://yuxuan6426.github.io/threshold-intel-suite/) · [JSON](../agent.json)

青岬、蓝湾、南帆省、金额、条款与 example.org 链接均为虚构。输入取自 examples/trade-evidence-case.json，情景变更记录在 src/kernel/scenarios.mjs。页面和命令行使用同一个核算模块。

在仓库根目录运行以下命令。检索只读取任务元数据和选中的文件，不执行示例中的命令。 Node.js 22.13+

```sh
node tools/reuse.mjs list
node tools/reuse.mjs search harbor
node tools/reuse.mjs show harbor
```

成功时返回一行 JSON，退出码 0。空搜索结果有效。未知任务或空查询返回 2，文件缺失或来源变化返回 1。错误写入标准错误流。用 `source.path` 和 `source.line` 标注本地出处。

## harbor · 25% 和 21 个百分点

从两期金额算增量与增幅，再从两项公布增速算百分点差。

```sh
node tools/reuse.mjs show harbor
```

青岬两期全部市场货值为 120、150 百万元，公布同比为 4%、25%。 [`examples/trade-evidence-case.json`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L44)

增量 30 百万元，增长 25%，公布同比上升 21 个百分点。

在根目录复核

```sh
node scripts/case-lab.mjs show harbor
```


## lanwan · 蓝湾为何没有同比

逐项检查蓝湾在两个半年中的实际读数，并列出待补期间。

```sh
node tools/reuse.mjs show lanwan
```

目录列出两地候选表。全部市场资料只有青岬两行。 [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L86)

蓝湾为 missing-pair，缺 2025-H1 和 2026-H1 的全部市场货值。

在根目录复核

```sh
node scripts/case-lab.mjs brief harbor en
```


## orders · 14% 的分母在哪一行

复算蓝湾订单占比，给出市场、期间和分母的行名。

```sh
node tools/reuse.mjs show orders
```

蓝湾在模拟附件 A 范围内有 14 百万元订单，同一市场合计 100 百万元。 [`examples/trade-evidence-case.json`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L144)

2026-H1 模拟市场订单，14 ÷ 100 = 14%。分母行是蓝湾模拟市场订单合计。

在根目录复核

```sh
node scripts/case-lab.mjs brief harbor
```


## revised · 统计范围改变

说明为什么两个金额即使单位相同也暂缓比较。

```sh
node tools/reuse.mjs show revised
```

本期改为直销市场，上期仍为全部市场。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L24)

scope-review。先取得口径相同的两期金额，再报告增长率。

在根目录复核

```sh
node scripts/case-lab.mjs show revised
```


## zero · 基期是零，还能算什么

只报告数学上有定义的变化，并指出不能填的字段。

```sh
node tools/reuse.mjs show zero
```

青岬起点改为零，本期金额仍为 150 百万元。 [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L77)

差额 150 百万元。增长率和公布同比差均为 null。

在根目录复核

```sh
node scripts/case-lab.mjs show zero
```


## missing · 只缺本期读数

分别说明青岬和蓝湾需要补哪几行。

```sh
node tools/reuse.mjs show missing
```

移除青岬本期读数，保留 2025-H1。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L32)

青岬为 missing-period，需补 2026-H1。蓝湾仍缺两期。

在根目录复核

```sh
node scripts/case-lab.mjs show missing
```


## no-denominator · 只有金额，没有分母

写出仍然可用的金额。说明要发布占比还差哪些信息。

```sh
node tools/reuse.mjs show no-denominator
```

保留蓝湾覆盖额，移除分母及出处。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L34)

保留 14 百万元，share 为 null。需补同口径订单总额与出处。

在根目录复核

```sh
node scripts/case-lab.mjs show no-denominator
```


## one-city · 蓝湾资料不全

检查哪些城市可以出现在政策观察部分。

```sh
node tools/reuse.mjs show one-city
```

模拟政策下，蓝湾订单记录缺项。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L36)

只列青岬。蓝湾进入待补项。

在根目录复核

```sh
node scripts/case-lab.mjs show one-city
```


## province · 只到省一级

列示省级金额和比例，保留省级口径。

```sh
node tools/reuse.mjs show province
```

把两市资料换成独立的省级模拟记录。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L39)

南帆省 33 ÷ 300 = 11%。无法由此拆分两市。

在根目录复核

```sh
node scripts/case-lab.mjs show province
```


## checklist · 只有条款时怎么写

给企业列核对步骤，指出所缺证据。

```sh
node tools/reuse.mjs show checklist
```

保留模拟条款和核查动作，移走订单明细。 [`src/kernel/scenarios.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/scenarios.mjs#L44)

checklist。按产品类型与买方市场核实订单，待补联合明细。

在根目录复核

```sh
node scripts/case-lab.mjs brief checklist en
```


## inactive · 失效日期算当天吗

根据案例约定判断当天是否适用，指出选择的条款。

```sh
node tools/reuse.mjs show inactive
```

模拟条款的结束日恰好等于复核日。 [`src/kernel/evidence-analysis.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/src/kernel/evidence-analysis.mjs#L104)

结束日不计入，selected 为 null。此规则属于本示例。

在根目录复核

```sh
node scripts/case-lab.mjs show inactive
```


## receipt · 核对两份输出

查看复核命令，列明它核对的文件。

```sh
node tools/reuse.mjs show receipt
```

导出会写入两份结果与一个 receipt.json。 [`scripts/evidence.mjs`](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/scripts/evidence.mjs#L22)

--verify 指向结果目录，核对 evidence.json 和 decision-brief.md 的长度及 SHA-256。

在根目录复核

```sh
node scripts/evidence.mjs --help
```

## 使用范围与维护

标明模拟性质，区分货值、增速与百分点。注明范围、单位和期间，缺失项留空。 试算在浏览器内完成。来源链接只检查格式，文件回执只核对内容是否一致。使用自己的材料时，请核实原文、口径和适用日期。生产数字报需另备授权数据和生产脚本。

运行 node scripts/audit.mjs、node scripts/acceptance.mjs、node scripts/build.mjs 和 node --test。源码留在 main，公开产品站从本仓 gh-pages 根目录发布。详见 docs/ARCHITECTURE.md。

代码按 Apache-2.0 许可，沿用 Skill Cell Kit 的贡献说明。外部刊物与所引数据适用各自的使用条款。
