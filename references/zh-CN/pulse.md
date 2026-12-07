# 套件脉搏与全自动做梦契约（threshold-intel-suite）

运行 `npm run pulse`（或由主工作区心跳跨进程唤醒）自动执行：
1. 校验并自愈各 Harness 中的单文件纯转发 `SKILL.md`；
2. 清理 `private/.intake/` 与 `out/.tmp/` 过期缓存；
3. 将 `private/growth-inbox.json` 待办项去重、自动结构化并带 `previousSnapshot` 快照合并进 `private/store.json`；
4. 执行 `audit` 门禁并输出 `private/pulse/latest-pulse.receipt.json`。
