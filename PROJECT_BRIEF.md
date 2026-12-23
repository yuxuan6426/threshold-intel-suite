# 阈值 · 项目接续

面向数据编辑、分析师和复核人。先用公开的港口示例走通两期核算、订单范围、出处与简报交接。要复用同一份事实写两类稿件，可用四份中英文示例。独立的数字报是这套方法在浙江资料上的应用。

- [工具产品页](https://yuxuan6426.github.io/threshold-intel-suite/)和[数字报读者页](https://yuxuan6426.github.io/threshold-cockpit/)分别从两个仓库的 `gh-pages` 发布。
- 使用 [AGENTS.md](AGENTS.md)、[中文索引](references/zh-CN/index.md) 或 [English index](references/en/index.md)。按任务查原始行用 `node tools/reuse.mjs show harbor`。
- 项目采用 Skill Cell Kit 的 ASC v1.1 结构。主技能是一个转发文件。安装、私有材料整理、生产发布是分开的操作。工作区寻址按 `--workspace`、`THRESHOLD_INTEL_SUITE_WORKSPACE`、`~/.threshold-intel-suite-workspace`、当前工作目录选择。各命令实际参数见对应脚本。
- 运行 `node scripts/pipeline.mjs status` 查看生产项目要求。生产脚本与原始资料另行管理。核数、情景生成、导出、回执复核和中英文样例构建都能从公开仓独立完成。

维护前读[架构与分支](docs/ARCHITECTURE.md)，提交前执行[验证步骤](VERIFICATION.md)。
