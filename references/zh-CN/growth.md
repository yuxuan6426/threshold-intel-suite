# 跨会话资产自增长契约（threshold-intel-suite）

- **定位工作区**：`--workspace` → `THRESHOLD_INTEL_SUITE_WORKSPACE` → `~/.threshold-intel-suite-workspace` → 当前目录。
- **日常捕获**：`npm run growth -- add --id <ID> --source "<来源>" --excerpt "<摘录>" [--fact-json <JSON>]`
- **一键回滚**：`npm run growth -- revert --id <ID>`（按 `previousSnapshot` 原子还原）。
