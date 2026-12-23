# 在哪里开始 / Setup

只复算示例时，在本地源码根目录使用 Node.js 22.13 或以上版本即可。以下文字可以交给本机助手。安装宿主链接是单独的可选步骤。

> 阅读 AGENTS.md、PROJECT_BRIEF.md 和 references/zh-CN/index.md。核对 node --version。运行 node scripts/audit.mjs、node scripts/acceptance.mjs、node scripts/build.mjs 和 node --test，最后运行 node tools/reuse.mjs show harbor 和 node scripts/case-lab.mjs brief harbor。列出来源、复算结果和缺少的资料。保留已有文件，使用新目录做复算。当前范围是公开示例。

## 需要在宿主中发现本套件时

安装者确定工作区、宿主目录和指针位置后，执行 `npm run link-harnesses`。默认写入 Antigravity、Codex、Claude Code 的技能目录和用户目录中的指针。可同时指定 `--antigravity-dir`、`--codex-dir`、`--claude-dir` 和 `--pointer`。只指定一项时，其余项仍然采用默认位置。

```sh
npm run link-harnesses -- --antigravity-dir out/demo/agy --codex-dir out/demo/codex --claude-dir out/demo/claude --pointer out/demo/workspace
```

上述示例在项目内演示。目录已有定制文件、额外文件或链接时先保留并另选位置。安装后验证每个入口只包含一个标准转发文件。写作规则见 [no-negative-echo](https://github.com/yuxuan6426/no-negative-echo)。`npm run pulse` 会修改私有工作区，运行前阅读[说明](references/zh-CN/pulse.md)。

## English

Use Node.js 22.13 or later at the repository root. This prompt covers the public example.

> Read AGENTS.md, PROJECT_BRIEF.md and references/en/index.md. Check the Node version. Run node scripts/audit.mjs, node scripts/acceptance.mjs, node scripts/build.mjs and node --test. Run node tools/reuse.mjs show harbor and node scripts/case-lab.mjs brief harbor en. Report the source, calculations and gaps. Preserve existing files and choose an empty output directory.

Host discovery is optional. The example above redirects all three skill roots and the pointer to a local demonstration folder. Omitted flags keep the real host defaults. Inspect existing installations first. The installer preserves custom files and extra material. Only standard forwarding stubs can be relocated. Read the [pulse reference](references/en/pulse.md) before changing a private workspace.
