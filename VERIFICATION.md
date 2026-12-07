# 验收记录（threshold-intel-suite）

由 `npm run acceptance` 自动校验并生成 `out/acceptance/report.json`：
- `auditGateLifecycle`：四份中英文变体零告警通过，负向注入全部阻断。
- `thinLinkAndPulseLifecycle`：多宿主纯轻链接装载、旧副本清理、脉搏自愈与收件箱去重/无补丁做梦合入/快照 `revert` 全部通过。
- `receiptVerification`：导出产物 SHA-256 回执与防篡改核验通过。
- `releaseManifestGuard`：白名单双向断言与原生 ZIP 字节级解压核对通过。
