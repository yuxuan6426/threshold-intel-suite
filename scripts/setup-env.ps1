# 工作区隔离环境初始化（零全局污染）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$env:npm_config_cache = Join-Path $root '.cache/npm'

if (Test-Path (Join-Path $root 'environment.yml')) {
  $conda = Get-Command conda -ErrorAction SilentlyContinue
  if ($conda) {
    $env:CONDA_ENVS_PATH = Join-Path $root '.conda'
    $env:CONDA_PKGS_DIRS = Join-Path $root '.cache/conda-pkgs'
    $env:CONDA_REGISTER_ENVS = 'false'
    if (-not (Test-Path (Join-Path $env:CONDA_ENVS_PATH 'threshold-intel-suite'))) {
      conda env create --file environment.yml
      if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }
    conda run --no-capture-output -n threshold-intel-suite node scripts/audit.mjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    conda run --no-capture-output -n threshold-intel-suite node scripts/acceptance.mjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    exit 0
  }
}

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw '需要 Node.js >= 22.13.0。' }
$ver = [version](node --version).TrimStart('v')
if ($ver -lt [version]'22.13.0') { throw "Node.js $ver 低于 22.13.0。" }
node scripts/audit.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
node scripts/acceptance.mjs
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host '环境与验收校验就绪（零外部依赖模式）。'
