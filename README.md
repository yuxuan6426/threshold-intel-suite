<div align="center">

![Threshold Intelligence Suite Banner](assets/banner-1920x640.png)

# Threshold Intelligence Suite

**面向高噪开放数据的多引擎情报自动生产与多版面数字报编译 Agent Skills 套件**

[![Spec](https://img.shields.io/badge/Spec-ASC%20v1.1-0F172A?style=flat-square)](docs/ARCHITECTURE.md)
[![Runtime](https://img.shields.io/badge/Node.js-%3E%3D22.13%20%7C%20Zero%20Deps-10B981?style=flat-square)](package.json)
[![Harnesses](https://img.shields.io/badge/Harnesses-Antigravity%20%7C%20Codex%20%7C%20Claude%20Code-2563EB?style=flat-square)](INSTALL_PROMPT.md)
[![License](https://img.shields.io/badge/License-Apache%202.0-B0131B?style=flat-square)](LICENSE)
[![Live Showcase](https://img.shields.io/badge/Live%20Showcase-%E3%80%8A%E9%98%88%E5%80%BC%E3%80%8B%E5%A4%9A%E7%89%88%E9%9D%A2%E6%95%B0%E5%AD%97%E6%8A%A5-111827?style=flat-square)](https://yuxuan6426.github.io/threshold-cockpit/)

**简体中文** · [English](README.en.md) · [在线样板刊物](https://yuxuan6426.github.io/threshold-cockpit/) · [纯静态发布镜仓](https://github.com/yuxuan6426/threshold-cockpit) · [架构与安全蓝图](docs/ARCHITECTURE.md)

</div>

---

## 产品概述

**Threshold Intelligence Suite** 是一套遵循 **ASC v1.1**（Agent Skill Cell）规范的独立、零外部依赖 Agent Skills 自动化生产套件。它面向高噪政务与行业开放数据场景，将「**开放目录门控清洗 → MATLAB / Python 双引擎计量重计算 → 实时产业动态融合与问答预烘焙 → 多版面静态数字报净室编译与有效变更发布**」封装为可跨宿主复用、可定时自愈巡检的标准流水线。

- **一套核验数据，三种发布版面**：同一份实证数据包自动编译为「深度数字报版面（默认）」、「1+11 雷达大屏态势版面」与「白底纸面阅读 / 打印版面」，前端零外链、零 CDN 依赖。
- **本地重计算，云端零泄露**：原始底表、详情缓存、计量脚本与大模型凭证始终留在本地工作站；发布前强制经过**渲染数字机械溯源检查**与**净室文件白名单审计**，仅在语义指纹变化时推送纯静态产物。
- **跨宿主纯轻链接与自愈脉搏**：通过 `npm run link-harnesses` 向 Google Antigravity、Codex、Claude Code 挂载 `<=14` 行单文件转发桩，彻底消除多宿主拷贝漂移；通过 `npm run pulse` 自动完成链接自愈、缓存清理、规范体检与跨会话资产账本合并（支持 `previousSnapshot` 无损回滚）。

---

## 核心四阶流水线架构

```mermaid
flowchart LR
    subgraph Local["本地工作站（私有数据舱 · 多引擎重计算）"]
        A["开放数据目录与详情接口"] --> B["Stage 1 · data-gatekeeper<br/>六级漏斗筛选 · 五类陷阱拦截"]
        B --> C["Stage 2 · multi-engine-modeler<br/>MATLAB 沙箱复算 · Python 面板挖掘"]
        C --> D["Stage 3 · intel-synthesizer<br/>博查产业动态融合 · 24 组问答预烘焙"]
        D --> E["Stage 4 · cleanroom-publisher<br/>三版面静态编译 · 原生 SVG 图表"]
    end

    subgraph Gates["双重机械门禁与有效变更判别"]
        E --> G1["数字机械溯源门禁<br/>渲染数字逐项核验"]
        G1 --> G2["零出域净室门禁<br/>20 文件白名单 · 零裸码零密钥"]
        G2 --> G3["有效变更门禁<br/>语义内容 SHA-256 指纹比对"]
    end

    subgraph Public["公开纯静态镜仓（零原始数据）"]
        G3 -->|内容变更| P1["GitHub Pages<br/>threshold-cockpit"]
        G3 -->|内容变更| P2["腾讯云 SCF / EdgeOne / COS"]
        G3 -->|无实质变化| P3["静默跳过（退出码 0）"]
    end
```

---

## 技能模块矩阵（Skill Roster）

本套件由 **1 个主路由技能** 与 **4 个阶段子技能** 组成，既支持通过主入口全链路编排，也支持按需调用单阶段技能：

| 技能标识 | 阶段 / 角色 | 核心职责与交付物 | 规范入口 |
| --- | --- | --- | --- |
| `threshold-intel-suite` | **总控路由（ASC v1.1）** | 解析独立工作区指针，统一调度四阶段流水线、跨宿主轻链接、脉搏自愈与 SHA-256 任务回执 | [SKILL.md](skills/threshold-intel-suite/SKILL.md) |
| `data-gatekeeper` | **Stage 1 · `ingest`** | 全量目录普查、六级筛选漏斗、涉自然人字段剔除，自动拦截星号打码（`6**6`）、属地错配、负号反转、全空占位与年份漂移 | [SKILL.md](skills/data-gatekeeper/SKILL.md) |
| `multi-engine-modeler` | **Stage 2 · `model`** | 临时沙箱隔离调度 MATLAB 批处理复算与 SHA-256 基线校验，联动 Python 完成跨市同口径面板建模与阈下线索分流 | [SKILL.md](skills/multi-engine-modeler/SKILL.md) |
| `intel-synthesizer` | **Stage 3 · `synthesize`** | 接入博查 Web Search API 拉取最新产业动态（离线/超时自动沿用本地种子），预烘焙 24 组证据绑定研判卡并支持本地 SSE 问答回退 | [SKILL.md](skills/intel-synthesizer/SKILL.md) |
| `cleanroom-publisher` | **Stage 4 · `publish`** | 编译三版面静态数字报、执行数字溯源与净室零出域双重审计，基于语义哈希向 GitHub Pages / 腾讯云 SCF / 本地目录增量发布 | [SKILL.md](skills/cleanroom-publisher/SKILL.md) |

---

## 官方样板案例：《阈值 THE THRESHOLD》

本套件的首个完整实证样板为面向浙江公共数据开放平台的企业实证日报 **[《阈值 THE THRESHOLD》](https://yuxuan6426.github.io/threshold-cockpit/)**（公开镜仓：[yuxuan6426/threshold-cockpit](https://github.com/yuxuan6426/threshold-cockpit)）。

### 多版面实拍预览

| 深度数字报头版（默认） | 浙江 1+11 大屏态势版面 |
| :---: | :---: |
| ![深度数字报头版](assets/preview-home-1440.png) | ![大屏态势版面](assets/preview-screen-1920.png) |

| 双模「问数台」与联动图表 | 论文级深度实证与企业自测器 |
| :---: | :---: |
| ![问数台实拍](assets/preview-live-ask.png) | ![智造亩均报告](assets/preview-report-manufacturing.png) |

### 样板实证核验基线

| 维度 | 已核验指标 | 工程机制 |
| --- | --- | --- |
| **全景目录审计** | `23,897` 行目录去重得 **`23,476`** 唯一编码；无冲突无条件开放 **`19,956`** 张；全量完备表 **`457`** 张（`2.29%`）；深检 **`578`** 张详情（`559` 可用、`549` 无掩码明文） | `data-gatekeeper` 六级漏斗与五类陷阱拦截，6 项 5 行截断高价值信号透明归入阈下线索池 |
| **多引擎复算** | **`53`** 份 MATLAB R2021b 基线表 SHA-256 逐表一致；产出《智造亩均》《专精特新》《商贸出海》《全景审计》四篇实证与四套自测计算器 | 温州亩均增加值 **`160.3 万元/亩`**（`+55.6%`）、湖州亩均税收 **`37.0 万元/亩`**、慈溪研发 **`26.51 亿元`**、嘉兴对东盟出口 **`+21.0%`** |
| **净室与门禁** | **`453`** 项渲染数字机械溯源全通过；公开站严格限定 **`20`** 个纯静态文件，零外链、零裸表编码、零密钥 | `audit_numbers.py` + `audit_cleanroom.py` 双门禁，有效变更指纹比对后自动发布 |

---

## AI-Native 一键安装提示词

将以下提示词直接发送给 **Google Antigravity**、**Codex** 或 **Claude Code**，即可完成独立工作区配置、跨宿主纯轻链接装载与首轮脉搏体检（英文版见 [INSTALL_PROMPT.md](INSTALL_PROMPT.md)）：

```text
请为我安装并配置「阈值政企数实情报自治套件」技能套件（threshold-intel-suite · ASC v1.1）。

【来源与独立工作区】克隆 https://github.com/yuxuan6426/threshold-intel-suite （Apache-2.0），建立独立工作区目录。

【运行条款与默认授权】
1. 纯轻链接装载：向 Antigravity（~/.agents/skills/）、Codex（~/.codex/skills/）与 Claude Code（~/.claude/skills/）仅写入 <=14 行纯转发 SKILL.md（零副本残留），直接指向工作区根级 AGENTS.md 与 references/zh-CN/index.md。
2. 脉搏自愈与全自动做梦：授权主工作区心跳或套件 npm run pulse 自动修复轻链接、清理缓存、执行 audit 门禁，并将 private/growth-inbox.json 去重、结构化后带 previousSnapshot 快照自动合并入 private/store.json；可随时运行 npm run growth -- revert --id <ID> 无损回滚。
3. 隔离运行环境：基于 Node.js 22.13+ 原生标准库（零第三方 npm 依赖），缓存指向 .cache/。

【安装步骤】
1. 阅读 AGENTS.md、README.md 及 references/zh-CN/index.md。
2. 执行 npm run link-harnesses 绑定工作区指针并装载多宿主纯轻链接。
3. 运行 npm run audit && npm run acceptance && npm run build 验证微内核与导出门禁。
4. 运行 npm run pulse 完成首轮脉搏自检。
```

---

## 命令行快速上手

### 环境要求

- **套件微内核（ASC v1.1）**：Node.js `>=22.13.0`（纯 ESM 原生标准库，零外部 npm 依赖）。
- **完整四阶数据流水线（可选）**：Python 3.10+（Miniconda / Conda）；如需本地计量复算可配置 MATLAB R2021b（未安装时自动复用已校验基线）；联网产业动态融合可配置 `BOCHA_API_KEY`。

### 常用命令

```bash
# 1. 多宿主纯轻链接装载（Antigravity / Codex / Claude Code）
npm run link-harnesses

# 2. 脉搏自愈、缓存清理、规范审计与增长收件箱合入
npm run pulse

# 3. 套件微内核全量校验、验收与静态预览构建
npm run audit
npm run acceptance
npm run build

# 4. 四阶段数据流水线状态检查与净室编译发布
npm run pipeline -- status
npm run pipeline -- run                # 离线串联取数 -> 建模 -> 综合 -> 净室构建
npm run cleanroom                      # 净室构建 + 数字溯源与零出域双门禁
npm run publish:pages                  # 有效变更推送至 GitHub Pages 净室镜仓
npm run publish:tencent                # 打包腾讯云 SCF / EdgeOne 静态部署包
```

---

## 仓库目录结构

```text
threshold-intel-suite/
├── README.md / README.en.md          中英双语产品主页
├── AGENTS.md / CLAUDE.md             多宿主代理入口契约
├── INSTALL_PROMPT.md                 AI-Native 一键安装提示词（中英）
├── PROJECT_BRIEF.md / VERIFICATION.md 项目接续与验收摘要
├── package.json                      零外部依赖 ESM 入口与 CLI 脚本
├── skills/                           模块化 Agent Skills 矩阵
│   ├── threshold-intel-suite/        ASC v1.1 纯转发总控技能（<=14 行）与交付清单
│   ├── data-gatekeeper/              Stage 1：开放目录普查与陷阱拦截技能
│   ├── multi-engine-modeler/         Stage 2：MATLAB / Python 跨表计量技能
│   ├── intel-synthesizer/            Stage 3：产业动态融合与问答预烘焙技能
│   └── cleanroom-publisher/          Stage 4：三版面编译与净室发布技能
├── src/
│   ├── domain.mjs                    领域数据契约与渲染校验规则
│   └── kernel/                       9 个零依赖 ASC 微内核模块（audit / pulse / growth / linker / receipt 等）
├── scripts/                          流水线编排、轻链接挂载、验收、归档与 Windows 定时注册脚本
├── references/
│   ├── zh-CN/                        中文权威规范（index / positioning / workflow / growth / pulse）
│   └── en/                           English authoritative references
├── configs/                          脱敏配置模板（流水线、数字白名单、净室策略）
├── examples/                         脱敏示例资产账本与中英文多变体样板
├── templates/cockpit-repo/           公开净室镜仓门面模板（发布时自动随净室构建同步）
├── docs/ARCHITECTURE.md              系统架构、信任边界与净室安全蓝图
├── assets/                           品牌横幅与多版面实拍预览图
├── CONTRIBUTING.md / SECURITY.md     开源贡献指南与零出域安全披露政策
└── LICENSE / NOTICE                  Apache License 2.0 许可声明
```

---

## 相关仓库与许可

- **在线样板刊物（免登录体验）**：https://yuxuan6426.github.io/threshold-cockpit/
- **纯静态发布镜仓**：[yuxuan6426/threshold-cockpit](https://github.com/yuxuan6426/threshold-cockpit)
- **底层架构母版**：[Skill Cell Kit (ASC v1.1)](https://github.com/yuxuan6426/skill-cell-kit)
- **推荐正交元技能**：[no-negative-echo](https://github.com/yuxuan6426/no-negative-echo)
- **作者与许可**：**yuxuan6426（缪雨轩）** · 本仓库以 **Apache License 2.0** 开源（详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)）。
