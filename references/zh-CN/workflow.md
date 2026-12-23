# 从本地核算到受控发布

[English](../en/workflow.md) · [站点维护](../../docs/ARCHITECTURE.md)

## 公开工作副本

在本仓根目录使用 Node.js 22.13 以上版本。可先跑 `node scripts/case-lab.mjs brief harbor`，再按[核算说明](evidence.md)导出自己的结果。使用 `node scripts/build.mjs` 生成四份静态示例，打开 `dist/index.html` 或启动 `node scripts/serve.mjs` 访问本机预览。

工具站单独放在本仓 `gh-pages`。发布前在 `main` 运行 `node scripts/check-site.mjs ../threshold-site`，参数为站点分支的独立工作目录。核对示例、计算模块和检索项后人工审阅变更，保留原分支历史。下面的出版工具面向另一个数字报仓库。

## 独立的生产项目

生产方需有权使用输入数据和项目脚本。先运行 `node scripts/pipeline.mjs status`。可通过 `--project-root DIR` 指定项目，嵌套安装则从 `<项目>/suites/threshold-intel-suite` 识别项目根。普通公开副本预期显示 `productionReady: false` 与缺少的脚本。该标记只检查文件是否存在，仍要确认解释器、权限和资料版本。

| 阶段 | 生产项目另备的内容 |
| --- | --- |
| ingest | `scripts/refresh.py` 默认使用离线资料，显式选择 `--online` 后访问外部数据 |
| model | `scripts/mine_hzdata.py` 和授权基线。可选 `--with-matlab`，数据与工具齐备时在临时目录运行 `recompute_hzdata.m`，缺少条件时记录沿用基线 |
| synthesize | 从本地资料编制与期次匹配的卡片。在线刷新另需 `refresh_bocha_seed.py` 和已配置的检索服务。创刊号为 25 张问答卡 |
| build-cleanroom | `build.py`、`fonts.py` 生成独立生产项目的 docs。先按清单复制，再由 `audit_numbers.py` 核对数字，`audit_cleanroom.py` 分别检查原目录和静态副本 |

`run` 依次执行上述阶段，指定 `--publish-target` 才触发相应发布。原始表格、私有目录和访问凭据保留在授权环境中。

## 选择发布目标

- GitHub Pages 只接受 `gh-pages`。目标默认是 threshold-cockpit。普通发布在原站点提交上仅暂存清单里的 20 个路径，首次建站另加入许可。保留其他页面、引文、检索文件和分支历史。实际对照远端文件，忽略 manifest 的 built_at 和 snapshot.verified_at。内容未变不重复提交。
- 随刊导览依赖特定数据版本。更换 `data/` 时，在[读者仓](https://github.com/yuxuan6426/threshold-cockpit/blob/main/docs/edition.md)同步处理读者端、导览和引文，执行 `tools/edition.mjs check-pages`。普通发布器在版本不匹配时停止。
- `--target local-dir --out-dir DIR` 写入新目录或与上次记录一致的目录。发现手写文件、链接或外部变更时停止。新的输出目录最便于对照两期。
- `--target tencent-cloud` 可生成 SCF 静态包，若检测到 EdgeOne 命令行工具会尝试部署。只在目标与权限已经确认后调用。
- `--dry-run` 仍在生产项目内构建、核查并生成临时文件。不会推送、部署、写目标目录或更新发布状态。GitHub 预演不连接远端，不能代替分支权限与版本检查。`--force` 不能强推或绕过文件检查。

已有的 Windows 计划任务入口供嵌套生产项目维护使用。它会联网、尝试 MATLAB 重算并触发站点发布。安装和公开示例测试均无需注册计划任务。
