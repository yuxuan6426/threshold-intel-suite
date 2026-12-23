# 工作区维护

`npm run pulse` 会写入本机。一般查题、计算和预览走[公开案例](evidence.md)即可。首次接入宿主前先读[安装说明](../../INSTALL_PROMPT.md)。

1. 检查各宿主的标准转发文件。允许填入空目录或迁移旧工作区指针。发现定制安装或额外文件时保留原件，报告冲突。
2. 更新指针。即便使用 `--skip-harnesses`，也要留意 `--pointer` 的位置。此参数仅指定指针文件。
3. 清理 `private/.intake/` 与 `out/.tmp/` 中到期的临时文件，默认保留七天。长期资料存放在其他位置。
4. 整理本地收件箱，对照 `previousSnapshot` 管理变更，检查稿件。结果写入 `private/pulse/latest-pulse.json` 和 `latest-pulse.receipt.json`。核对 auditPassed 及退出码。
