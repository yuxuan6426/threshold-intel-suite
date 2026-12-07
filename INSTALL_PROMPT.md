# AI-native 安装提示词（阈值政企数实情报自治套件 / Threshold）

## 中文一键安装提示词

```text
请为我安装并配置「阈值政企数实情报自治套件」技能套件（threshold-intel-suite · ASC v1.1）。

【来源与独立工作区】克隆 https://github.com/yuxuan6426/threshold-intel-suite （Apache-2.0），或解压源码工作区 ZIP 建立独立工作区目录。

【运行条款与默认授权】
1. 纯轻链接装载：向 Antigravity（~/.agents/skills/）、Codex（~/.codex/skills/）与 Claude Code（~/.claude/skills/）仅写入 <=14 行纯转发 SKILL.md（零副本残留），直接指向工作区根级 AGENTS.md 与 references/zh-CN/index.md。
2. 脉搏自愈与全自动做梦：授权主工作区心跳或套件 npm run pulse 自动修复轻链接、清理缓存、执行 audit 门禁，并将 private/growth-inbox.json 去重、结构化后带 previousSnapshot 快照自动合并入 private/store.json；我可随时运行 npm run growth -- revert --id <ID> 无损回滚。
3. 隔离运行环境：基于 Node.js 22.13+ 原生标准库（0 第三方依赖），缓存指向 .cache/。

【安装步骤】
1. 阅读 AGENTS.md、README.md 及 references/zh-CN/index.md。
2. 确保全局已安装 no-negative-echo（https://github.com/yuxuan6426/no-negative-echo），执行 npm run link-harnesses 绑定指针并装载多宿主纯轻链接。
3. 运行 scripts/setup-env.ps1 或 scripts/setup-env.sh，确认 npm run audit && npm run acceptance && npm run build 全部通过。
4. 运行 npm run pulse 完成首轮脉搏自检（如已部署主心跳目录，可将其注册入 hub-registry.json）。
```

## English One-Click Install Prompt

```text
Please install and configure the "Threshold" skill suite (threshold-intel-suite · ASC v1.1).

[Source & Dedicated Workspace] Clone https://github.com/yuxuan6426/threshold-intel-suite (Apache-2.0) or unpack my workspace archive into a dedicated directory.

[Operating Terms & Default Consent]
1. Pure Thin Forwarding SKILL.md: Mount single-file <=14-line SKILL.md stubs into Antigravity, Codex, and Claude Code with zero duplicated reference files, forwarding straight to AGENTS.md and references/en/index.md.
2. Pulse Self-Healing & Auto-Dream: Authorize Master Heartbeat or npm run pulse to heal links, prune caches, run audit checks, deduplicate private/growth-inbox.json, and auto-merge milestones into private/store.json with previousSnapshot rollback protection (reversible anytime via npm run growth -- revert --id <ID>).
3. Isolated Runtime: Pure Node.js 22.13+ built-ins with workspace-local .cache/.

[Setup Steps]
1. Read AGENTS.md, README.md, and references/en/index.md.
2. Ensure no-negative-echo is installed, then run npm run link-harnesses.
3. Run scripts/setup-env.ps1 or scripts/setup-env.sh and verify npm run audit && npm run acceptance && npm run build pass.
4. Run npm run pulse for initial self-healing verification.
```
