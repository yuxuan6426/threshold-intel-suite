#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
export npm_config_cache="$root/.cache/npm"

if [ -f "$root/environment.yml" ] && command -v conda >/dev/null 2>&1; then
  export CONDA_ENVS_PATH="$root/.conda"
  export CONDA_PKGS_DIRS="$root/.cache/conda-pkgs"
  export CONDA_REGISTER_ENVS=false
  if [ ! -d "$CONDA_ENVS_PATH/threshold-intel-suite" ]; then
    conda env create --file environment.yml
  fi
  conda run --no-capture-output -n "threshold-intel-suite" node scripts/audit.mjs
  conda run --no-capture-output -n "threshold-intel-suite" node scripts/acceptance.mjs
  exit 0
fi

if ! command -v node >/dev/null 2>&1; then
  echo '需要 Node.js >= 22.13.0。' >&2
  exit 1
fi
node scripts/audit.mjs
node scripts/acceptance.mjs
echo '环境与验收校验就绪（零外部依赖模式）。'
