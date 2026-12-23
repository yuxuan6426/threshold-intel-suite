[English](README.en.md) · [产品与用法](https://yuxuan6426.github.io/threshold-intel-suite/) · [检索与复用](docs/agent.md) · [Agent](AGENTS.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/reuse/cover-zh-dark.svg">
  <img src="docs/reuse/cover-zh-light.svg" width="100%" alt="港口统计与简报 · 120 → 150 (+25%)  |  4% → 25% (+21 pp)">
</picture>

# 阈值 · 把原始读数写成可复核的简报

青岬的零部件货值从 120 增到 150 百万元，增长 25%。两期公布的同比增速从 4% 升到 25%，相差 21 个百分点。用同一组模拟资料核对分母、追到原始行，再生成一份带出处的简报。

[在线试算](https://yuxuan6426.github.io/threshold-intel-suite/#lab) · [看一份简报](https://yuxuan6426.github.io/threshold-intel-suite/samples/primary-zh-CN.html) · [打开复核清单](https://yuxuan6426.github.io/threshold-intel-suite/samples/secondary-zh-CN.html) · [阅读《阈值》数字报](https://yuxuan6426.github.io/threshold-cockpit/)

## 哪个数能写进简报

| 读者的问题 | 取数位置 | 可写的结论 |
| --- | --- | --- |
| 青岬的货值涨了多少 | 两个上半年的全部市场货值 | 增加 30 百万元，增长 25% |
| 增速比上年快多少 | 两期分别公布的同比增速 | 25% − 4% = 21 个百分点 |
| 蓝湾为什么也有个 14% | 模拟市场的订单行和分母行 | 条款覆盖 14 / 100，全部市场同比仍缺两期读数 |

在[基期为零](https://yuxuan6426.github.io/threshold-intel-suite/?case=zero#lab)和[缺少分母](https://yuxuan6426.github.io/threshold-intel-suite/?case=no-denominator#orders)两个例子里，先观察哪里留空，再核对为何保留金额。两个港口、数字、法规和示例网址都是教学素材。

## 本地复算

在仓库根目录用 Node.js 22.13 或更高版本运行。无需安装依赖，输出目录选新的或空的。

```sh
node scripts/case-lab.mjs list
node scripts/case-lab.mjs brief harbor
node scripts/evidence.mjs --case examples/trade-evidence-case.json --out-dir out/port-a
node scripts/evidence.mjs --verify out/port-a
```

`evidence.json` 供程序读取，`decision-brief.md` 供人复核。`receipt.json` 记录两份文件的字节数和 SHA-256。换成自己的资料前，先读[字段与核算说明](references/zh-CN/evidence.md)。

## 交给 AI 助手

> 使用 https://github.com/yuxuan6426/threshold-intel-suite 的本地副本。先读 AGENTS.md，保留已有改动。在仓库根目录运行 `node tools/reuse.mjs show harbor`。从两期金额算增量与增幅，再从两项公布增速算百分点差。附上命令、源文件和行号，标明未核实项。标明模拟性质，区分货值、增速与百分点。注明范围、单位和期间，缺失项留空。

本地检索仅需 Node.js 22.13+，无需联网。

```sh
node tools/reuse.mjs list
node tools/reuse.mjs show harbor
node scripts/case-lab.mjs show harbor
```

增量 30 百万元，增长 25%，公布同比上升 21 个百分点。 [查看源文件](https://github.com/yuxuan6426/threshold-intel-suite/blob/main/examples/trade-evidence-case.json#L44)

[agent.json](agent.json) · [llms.txt](llms.txt) · [llms-full.txt](llms-full.txt) · [任务与验证](docs/agent.md)

## 从核数到数字报

[《阈值》](https://yuxuan6426.github.io/threshold-cockpit/)是另一份独立发布的浙江公共数据数字报。想看同一套方法在真实资料里怎么用，可以从[温州两期读数](https://yuxuan6426.github.io/threshold-cockpit/guide/?example=wenzhou#compare)开始，复算 103.0 到 160.3 万元/亩的变化，再去[查抽检分母](https://yuxuan6426.github.io/threshold-cockpit/guide/#scope)。创刊号包含四篇专题、12 个地区入口和 25 张问答卡。

[![数字报头版，打开《阈值》](assets/preview-home-1440.png)](https://yuxuan6426.github.io/threshold-cockpit/)

[大屏实拍](assets/preview-screen-1920.png) · [问数台实拍](assets/preview-live-ask.png) · [制造业专题](assets/preview-report-manufacturing.png) · [读者端源码](https://github.com/yuxuan6426/threshold-cockpit)

## 复用哪一部分

| 想做的事 | 从这里开始 |
| --- | --- |
| 把一张表整理成可核实的问题 | 复制[案例结构](examples/trade-evidence-case.json)，按[字段说明](references/zh-CN/evidence.md)填入有权使用的材料 |
| 让同事复核结论 | 运行上面的导出与复核命令，保留输入。回执核对文件内容，事实需回看原文 |
| 把同一组资料写给两类读者 | 查看[事实库](examples/store.json)和[编辑稿](examples/variants/primary-zh-CN.json)、[复核稿](examples/variants/secondary-zh-CN.json)，运行 `node scripts/build.mjs` 后打开 `dist/index.html` |
| 作为技能使用 | 从[套件入口](skills/threshold-intel-suite/SKILL.md)转到[中文索引](references/zh-CN/index.md)，按需阅读[安装说明](INSTALL_PROMPT.md) |
| 维护独立的数字报生产项目 | 阅读[流程与权限边界](references/zh-CN/workflow.md)和[分支约定](docs/ARCHITECTURE.md) |

公开示例只需 Node.js。完整数字报生产需要单独的项目目录、授权数据和 Python 脚本。按阶段阅读[取数](skills/data-gatekeeper/SKILL.md)、[建模](skills/multi-engine-modeler/SKILL.md)、[综合](skills/intel-synthesizer/SKILL.md)、[静态发布](skills/cleanroom-publisher/SKILL.md)。`node scripts/pipeline.mjs status` 列出缺少的文件。

## 维护与许可

本仓 `main` 存放源码、测试和示例，[gh-pages](https://github.com/yuxuan6426/threshold-intel-suite/tree/gh-pages) 根目录单独提供产品站。数字报由其[自己的站点分支](https://github.com/yuxuan6426/threshold-cockpit/tree/gh-pages)提供。见[验收方法](VERIFICATION.md)。

yuxuan6426（缪雨轩） · [Apache-2.0](LICENSE) · [NOTICE](NOTICE)。基于 [Skill Cell Kit](https://github.com/yuxuan6426/skill-cell-kit) 构建。撰稿可参考 [no-negative-echo](https://github.com/yuxuan6426/no-negative-echo)。
