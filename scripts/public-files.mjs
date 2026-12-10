export const exampleFiles = [
  'examples/store.json',
  'examples/trade-evidence-case.json',
  'examples/growth-inbox.json',
  'examples/variants/primary-zh-CN.json',
  'examples/variants/primary-en.json',
  'examples/variants/secondary-zh-CN.json',
  'examples/variants/secondary-en.json',
];

export const staticFiles = [
  'index.html',
  'licenses/LICENSE.txt',
  'licenses/NOTICE.txt',
  'primary-zh-CN.html',
  'primary-zh-CN.json',
  'primary-en.html',
  'primary-en.json',
  'secondary-zh-CN.html',
  'secondary-zh-CN.json',
  'secondary-en.html',
  'secondary-en.json',
];

const skillPrefix = "skills/threshold-intel-suite/";
export const sourceFiles = [
  '.gitignore',
  'AGENTS.md',
  'CLAUDE.md',
  'INSTALL_PROMPT.md',
  'LICENSE',
  'NOTICE',
  'PROJECT_BRIEF.md',
  'README.md',
  'VERIFICATION.md',
  'package.json',
  ...exampleFiles,
  'src/domain.mjs',
  'src/kernel/evidence-case.mjs',
  'src/kernel/evidence-planner.mjs',
  'scripts/evidence.mjs',
  'scripts/check-evidence.mjs',
  ...['audit-engine.mjs', 'growth-ledger.mjs', 'harness-linker.mjs', 'heartbeat-engine.mjs', 'manifest-guard.mjs', 'pulse-engine.mjs', 'receipt-contract.mjs', 'workspace-pointer.mjs', 'zip-archive.mjs'].map((f) => 'src/kernel/' + f),
  ...['acceptance.mjs', 'audit.mjs', 'build.mjs', 'export.mjs', 'growth.mjs', 'link-harnesses.mjs', 'public-files.mjs', 'pulse.mjs', 'release.mjs', 'serve.mjs', 'setup-env.ps1', 'setup-env.sh']
    .map((f) => 'scripts/' + f),
  ...['index.md', 'positioning.md', 'workflow.md', 'growth.md', 'pulse.md', 'evidence.md'].flatMap((f) => [
    'references/zh-CN/' + f,
    'references/en/' + f,
  ]),
  skillPrefix + 'SKILL.md',
  skillPrefix + 'delivery.json',
];
