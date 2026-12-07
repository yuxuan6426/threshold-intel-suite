# 标准执行流程（阈值政企数实情报自治套件）

本套件提供 **4 阶段零出域流水线**，把「政务数据门控清洗 → MATLAB/Python 计量建模 → 博查产业动态融合 → 纯静态指挥大屏有效变更发布」串成一条可重复执行的链路。原始数据、原始表编码与构建哈希永远不离开本机。

## 0. 环境自检

~~~sh
npm --prefix suites/threshold-intel-suite run pipeline -- status
~~~

输出 JSON 包含 `projectRoot`、`pythonExe`（含可用性）、`matlabExe`（含可用性）、`currentRevision` 与 `.local/publish-state.json`。路径全部在运行时解析：Python 依次探测 `PROJECT_ROOT/.conda/env/python.exe`、`C:/ProgramData/miniconda3/python.exe`、`python`；MATLAB 依次探测 `MATLAB_EXE` 环境变量、`C:/Program Files/MATLAB/R2021b/bin/matlab.exe` 与 `PATH`。

## 1. 四阶段流水线

| 阶段 | 子命令 | 作用 |
| --- | --- | --- |
| 1. 取数 | `pipeline.mjs ingest` | 使用本地档案；加 `--online` 时探测目录并刷新所需公开详情。原始回包留在本机 |
| 2. 建模 | `pipeline.mjs model` | 可选 `--with-matlab` 先跑隔离的 `recompute_hzdata.m`，再运行 `scripts/mine_hzdata.py` 产出 `data/hzdata/journal/issue_bundle.json` |
| 3. 综合 | `pipeline.mjs synthesize` | 刷新产业动态匹配与 24 张预置研判卡；加 `--online` 时向博查查询浙江产业新闻，超时或缺少有效回包时沿用本地种子 |
| 4. 净室构建 | `pipeline.mjs build-cleanroom` | 渲染 `docs/`、打包字体、复制到 `.local/cleanroom-dist/`、生成腾讯云 SCF 包，并依次执行数字一致性与零出域门禁 |

离线串联取数、建模、综合和净室构建：

~~~sh
npm --prefix suites/threshold-intel-suite run pipeline -- run
~~~

本机定时发布使用同一流水线：

~~~powershell
pwsh -NoProfile -File suites/threshold-intel-suite/scripts/register-refresh.ps1
~~~

默认在已登录用户的 Windows 会话中于每天 03:00 执行，沿用本机时区与 Git 凭据，可通过 `-At` 设置时间。运行结果写入 `.local/scheduled-refresh.log`。Master Heartbeat 巡检套件、修复链接，项目计划任务负责在线计算和有效变更发布。

## 2. 零出域门禁

`build-cleanroom` 在任何发布动作之前强制执行三道门禁：

1. `scripts/audit_numbers.py` —— 渲染页面上的每个数字都必须可追溯；
2. `scripts/audit_cleanroom.py docs` —— 禁止 `*.csv` / `*.py` / `*.m` / `*.jsonl` / `editions.json` / `evidence-index.json` / `report.json`，禁止 `download` 属性、裸表编码、密钥与遗留开发者文案；
3. `scripts/audit_cleanroom.py .local/cleanroom-dist` —— 对发布副本重复同一检查。

任一门禁失败即整体失败，不会产生任何云端部署。

## 3. 有效变更发布（Effective-Change Gate）

~~~sh
npm --prefix suites/threshold-intel-suite run publish:pages      # GitHub Pages
npm --prefix suites/threshold-intel-suite run publish:tencent    # 腾讯云 SCF / EdgeOne / COS
node suites/threshold-intel-suite/scripts/pipeline.mjs publish --target local-dir --out-dir <dir>
~~~

发布先执行 `build-cleanroom`，再对 `.local/cleanroom-dist/` 内的相对路径与文件内容计算 SHA-256。有效内容指纹包含 HTML、JS、CSS、字体和静态 JSON，忽略构建及核验时间戳。布局、问答和数据变更会触发更新。状态键按发布目标隔离，Pages 按仓库 URL 与分支记录。

- **内容未变** 且未加 `--force`：输出 `{"published": false, "reason": "no-effective-change", "revision": "..."}` 并以退出码 0 结束；比较发生在重建之后。
- **内容已变** 或加了 `--force`：通过门禁后准备部署；`--dry-run` 会构建隔离净室提交供检查，但不推送且不写发布状态。

`--target github-pages` 在临时仓库中提交完整净室快照。首次发布建立根提交，后续发布以当前公开分支为父提交。普通推送只接受快进更新，已是相同快照时跳过推送。临时仓库在执行结束后清理，发布状态在推送成功或确认远端已有相同快照后记录。

由助手发布时，通过 `THRESHOLD_AGENT_HARNESS` 和 `THRESHOLD_AGENT_MODEL` 填写实际 harness 和模型全称，两项分别写入 Git 提交署名。独立定时程序使用默认自动化署名。

`--target tencent-cloud` 会把净室副本打包进 `.local/tencent-scf-bundle/public/`，并生成 SCF Web 函数静态处理器 `index.js` 与 `serverless.yml`；检测到 `edgeone` CLI 时直接部署，否则输出 `deploy-receipt.json` 供人工执行。

## 4. 跨设备迁移

换机器后先执行一次：

~~~sh
npm --prefix suites/threshold-intel-suite run link-harnesses
~~~

该命令会重写工作区指针并在各 Harness 技能根目录挂载薄转发 `SKILL.md`，随后 `npm run pulse` 会自愈漂移的链接并合并增长收件箱。无需手工复制任何路径。
