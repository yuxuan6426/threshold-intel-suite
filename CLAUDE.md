# Threshold · Claude Code

Read [AGENTS.md](AGENTS.md), [PROJECT_BRIEF.md](PROJECT_BRIEF.md) and the [English references](references/en/index.md). Apply `no-negative-echo` when editing copy.

- Start with `node tools/reuse.mjs list`, then `node tools/reuse.mjs show harbor`. Read the local source and run the requested case.
- Keep example data labelled fictional. Distinguish table discovery, actual amounts and reported rates.
- Use [verification](VERIFICATION.md) for local checks. Installation, pulse, external services and publishing have separate side effects. Run only the operations authorized for the current task.
- Develop on `main`. Each product has its own `gh-pages` branch. Follow the [publication rules](docs/ARCHITECTURE.md).
