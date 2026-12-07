# Threshold Intelligence Suite (	hreshold-intel-suite)

面向高噪政务开放数据的 **Agent Skills 自动化生产套件（ASC v1.1）**：将「开放数据采集清洗 → MATLAB / Python 计量重计算 → 实时产业动态融合与问答预烘焙 → 多版面在线数字报净室编译发布」串成可跨设备复用、可定时巡检的标准流水线。

- **在线样板刊物（多版面数字报 / 1+11 雷达大屏 / 纸面版一键切换）**：https://yuxuan6426.github.io/threshold-cockpit/
- **纯静态发布镜仓**：https://github.com/yuxuan6426/threshold-cockpit

## 核心四阶流水线

1. **ingest（采集与门控清洗）**：全量盘点开放目录，自动过滤星号打码（如 \6**6\）、空表、属地错配、权限冲突与涉自然人敏感字段。
2. **model（多引擎计量重计算）**：调度本地 MATLAB R2021b 与 Python 完成跨市同口径拼表与区域健康分建模。
3. **synthesize（动态融合与问答预烘焙）**：配对最新产业动态与省级统计底数，离线预烘焙多维决策研判矩阵。
4. **publish（双重审计与有效变更发布）**：通过渲染数字机械溯源检查与零泄露检查后，仅在内容指纹变化时向云端推送纯静态多版面视图。

> 完整开源代码包与跨宿主挂载脚本（支持 Antigravity / Codex / Claude Code）正在整理脱敏后陆续推送至本仓库。
