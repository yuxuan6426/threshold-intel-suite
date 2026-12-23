# 编一份能重算的简报

[English](../en/evidence.md) · [打开模拟案例](../../examples/trade-evidence-case.json) · [在线试算](https://yuxuan6426.github.io/threshold-intel-suite/#lab)

在项目根目录用 Node.js 22.13 或更高版本运行。只使用标准库，不发送网络请求。

```sh
node scripts/case-lab.mjs list
node scripts/case-lab.mjs input harbor
node scripts/case-lab.mjs show zero
node scripts/case-lab.mjs brief no-denominator
node scripts/evidence.mjs --case examples/trade-evidence-case.json --out-dir out/port-a
node scripts/evidence.mjs --verify out/port-a
```

## 我需要填什么

复制示例 JSON，再按自己的资料逐项替换。在真实案例里移除 `synthetic: true`，同时替换虚构来源、日期、地区和金额。不能保留示例链接充当出处。

| 字段 | 要求 |
| --- | --- |
| `schemaVersion`、`question`、`asOf` | 版本 1、具体问题和复核日期 YYYY-MM-DD |
| `periods` | 基期、本期两个不同标签，按时间顺序，使用同一粒度。例如 2025-H1、2026-H1 |
| `intent.regions`、`intent.measures` | 需要比较的地区和指标。一起给出后，地区与指标的每一对都会检查。缺两期也会列出来 |
| `sources` | 每条有唯一 id、title、kind、url、locator、verifiedOn。核验日期须在复核日或之前。核对原文后再填写。来源链接只做格式检查 |
| `baseline` | 每组 region、measure、period 放一行，带 scope、unit、value、source。金额为非负数。source 指向 statistics 或 attributed-statistics。可选 yoy 为公布同比的百分数，4% 写 4 |
| `candidates` | 可选的候选表元数据。给出地区、指标列、观测期间、行数、覆盖状态和表级 HTTPS 链接。目录命中与基线实测分开判断 |
| `policies` | 无政策记录时给空数组。每条有 id、title、version、effectiveFrom、sourceIds、actions、gaps 和 observations。来源类型为 law。可选 effectiveUntil 在本模型中为不含当天的结束日 |
| `news`、`search` | 可选。新闻要有已登记来源，同一上游用同一 upstream 去重。检索记录原样保留，共享前检查内容 |

## 怎样检查一条结论

1. 先看 `plan` 能否定位候选表，再看 `baseline` 有没有实际数值。`supported` 只覆盖候选表检索。按年提问需全年覆盖。链接可用字段 `sourceLinkAvailable` 只表示存在合规链接。
2. `comparable` 才列示同单位、同范围的变化。差额为本期减基期，增长率为差额除以正的基期值再乘 100。基期为零时保留差额，增长率为 null。两期都有公布同比时，相减得到百分点。结果保留到百分位。
3. `scope-review` 需复核单位与范围。`diagnosticRatio` 只供排查。`missing-period` 与 `missing-pair` 分别列出缺一期与两期的情况。没有读数时不可填零。
4. 政策观测按地区层级、期间、市场、条款范围、指标、单位和统计范围分组。同范围的完整记录标记为 `coverage: "complete"`，单项来源须为 statistics。占比还需要正的同口径 denominator、denominatorScope、denominatorSource 和 denominatorLocator。覆盖额不能超过总额。缺分母可报金额。
5. 选择顺序为可比城市组、单市、省级、仅列核对清单。同档时按较小的 priority，再按 ID。正文只列首组，其他组留在结果 JSON 中。此处衡量条款覆盖的订单金额，无法凭它认定政策造成的损失。

## 交接

- `case-lab.mjs input` 给输入，`show` 给结果，`brief` 给 Markdown。九种情景可用 `list` 查 ID。网页还可组合两类条件。下载当前 case.json 可完整复算。
- `evidence.mjs` 只写入新的或空的输出目录。加 `--lang en` 切换简报语言，原始来源名称保留。另一次导出请换目录。
- `evidence.json` 含按键排序后计算的分析版本，`decision-brief.md` 附来源和版本。`receipt.json` 中 `provenanceVerified` 表示字段及引用关系校验通过。`--verify` 核对回执要求和两份文件的字节数、SHA-256，不访问原站。请通过可信渠道传递回执并保留原始输入。
- 在浏览器的“用自己的资料”里可以读取不超过 1 MiB 的 JSON，下载结果和简报。文件只在当前页面内处理。需要回执时使用本地命令。
