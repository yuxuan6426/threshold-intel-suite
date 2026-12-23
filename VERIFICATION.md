# 公开版验收 / Public checks

在源码根目录运行。使用 Node.js 22.13 以上版本与 Git，无需外部服务。建议在新的工作副本执行，`out/` 和 `dist/` 接收本地结果。

```sh
node scripts/audit.mjs
node scripts/acceptance.mjs
node scripts/build.mjs
node --test
node tools/reuse.mjs show harbor
node scripts/case-lab.mjs brief harbor en
```

| 操作 | 如何判定 |
| --- | --- |
| 内容检查 | 四份稿件通过结构、出处、措辞和受众差异检查。数字仍应与来源人工核对 |
| 验收脚本 | `out/acceptance/report.json` 记录示例核算、临时宿主与收件箱处理、回执比对和未登记文件拦截。只用模拟宿主 |
| 静态构建 | `dist/` 生成索引、两种用途各两种语言的 HTML 与 JSON，以及许可和声明。再次构建需保留已有的未登记文件 |
| 自动测试 | 覆盖来源与口径、缺期、零基期、政策时点、文件校验、宿主冲突和本地 Git 发布。使用临时 bare 仓库校验源码与站点分支隔离 |
| 离线检索 | 定位到示例货值行。增长 25%，增速差 21 个百分点。蓝湾两期全部市场货值待补 |

## 浏览器复核

1. 在[试算页](https://yuxuan6426.github.io/threshold-intel-suite/#lab)将本期改为 96。货值下降 20%，原先的公布增速差清空。
2. 将蓝湾订单总额调到 56，14 ÷ 56 = 25%。下载当前 case.json、evidence.json 和 Markdown。用页面命令导出至新目录，核对两个输出与版本。
3. 切换为缺分母、缺一期和到期条款，验证没有沿用旧结果。中英文各操作一次。两份样例页面的下载数据应等于对应 JSON。
4. 查看仓库的 Pages 设置和公开文件。来源应为本仓 `gh-pages` 根目录。

The checks use synthetic inputs, temporary host folders and a local Git remote. They exercise the public code without a private data vault, MATLAB run, online feeds, cloud deployment or installer changes to real hosts. The local receipt checks file consistency. Verify the cited material independently. The release packager is a separate operation.
