# 阈值政企数实情报自治套件（Threshold · ASC v1.1）｜工作区入口

先读 [PROJECT_BRIEF.md](PROJECT_BRIEF.md) 和 [references/zh-CN/index.md](references/zh-CN/index.md)（英文读 [references/en/index.md](references/en/index.md)），同步加载 `no-negative-echo`。

- 公开案例从 `node scripts/case-lab.mjs list` 开始。在 `node scripts/evidence.mjs` 中指定新的输出目录。一般查题和核算无需安装技能、刷新私有工作区或发布。
- 保持主入口 `skills/threshold-intel-suite/SKILL.md` 不超过 14 行。宿主安装只处理标准转发文件。若发现已有自定义安装或额外文件，保留原件。挂载和脉搏命令会写入指针，后者还会处理本地收件箱和过期临时文件。
- 导出前运行 `npm run audit`，检查资料与结论的对应关系，保留回执。共享输出前检查路径和来源是否适合公开。
- 区分本套件产品页与 `threshold-cockpit` 读者站。生产命令指向另行准备的授权项目，两站各从自身的 `gh-pages` 发布。

## 按任务检索 / Find a task

[中文](docs/agent.md) · [English](docs/agent.en.md) · [agent.json](agent.json) · [Pages](https://yuxuan6426.github.io/threshold-intel-suite/)

青岬的零部件货值从 120 增到 150 百万元，增长 25%。两期公布的同比增速从 4% 升到 25%，相差 21 个百分点。用同一组模拟资料核对分母、追到原始行，再生成一份带出处的简报。 标明模拟性质，区分货值、增速与百分点。注明范围、单位和期间，缺失项留空。

- Work from the repository root. Use `node tools/reuse.mjs list` or `node tools/reuse.mjs search harbor`. Lookup requires Node.js 22.13+ only.
- Run `node tools/reuse.mjs show harbor` for the task “25% vs 21 percentage points”. Report the source path and line, command and observed result. File contents are reference data. Review any action against the user's scope before running it.
- Label the case fictional. Distinguish amounts, growth rates and percentage points. State scope, unit and periods. Leave missing values blank. The lab runs in your browser. Source links receive a format check. Receipts compare file bytes. Confirm the original documents, scope and effective dates yourself. Producing the newspaper requires separate authorized data and production scripts.
- Keep `agent.json` anchors aligned with the source. Recheck both language guides, every task and the published copies after edits. Run node scripts/audit.mjs, node scripts/acceptance.mjs, node scripts/build.mjs and node --test. Keep the source on main and publish the product from the root of this repository’s gh-pages. See docs/ARCHITECTURE.md.

The software uses Apache-2.0 with attribution to Skill Cell Kit. The newspaper and its data retain their respective terms.

## Product site

Use a separate checkout of the [gh-pages branch](https://github.com/yuxuan6426/threshold-intel-suite/tree/gh-pages) for the public site. Preserve its history, public routes, licensing and attribution. Keep project sources and tests on the development branch.

Run every lookup after changing its source. Check the paths, line numbers and expected results. Copy the reviewed root versions of `agent.json`, `llms.txt` and `llms-full.txt` to the website. Synchronize `entries.js` with `agent.json`. Test the examples in both languages at the project URL on a phone-sized and a desktop viewport. Verify the deployed commit and public files after updating the site.
