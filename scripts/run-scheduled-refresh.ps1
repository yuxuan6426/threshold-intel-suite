$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..\..')).Path
$runner = Join-Path $PSScriptRoot 'pipeline.mjs'
if ((Split-Path -Leaf (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))) -ne 'suites') {
  throw 'Use the scheduled runner only from <project>/suites/threshold-intel-suite.'
}
$status = & node $runner status --project-root $repo
if ($LASTEXITCODE -ne 0 -or -not ($status | ConvertFrom-Json).productionReady) {
  throw 'Missing production project scripts.'
}
$log = Join-Path $repo '.local\scheduled-refresh.log'

Set-Location -LiteralPath $repo
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'Never'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$env:PYTHONUTF8 = '1'
$env:THRESHOLD_AGENT_HARNESS = 'Windows Task Scheduler'
$env:THRESHOLD_AGENT_MODEL = 'N/A (deterministic pipeline)'

New-Item -ItemType Directory -Path (Split-Path -Parent $log) -Force | Out-Null
"$(Get-Date -Format o) threshold scheduled refresh" | Set-Content -LiteralPath $log -Encoding utf8
& node $runner run --online --with-matlab --project-root $repo --branch gh-pages --publish-target github-pages *>> $log
exit $LASTEXITCODE
