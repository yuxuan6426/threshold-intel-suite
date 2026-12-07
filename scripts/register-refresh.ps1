param([datetime]$At = [datetime]::Today.AddHours(3))
$ErrorActionPreference = 'Stop'

$taskName = 'Threshold-Cockpit-Refresh'
$pwshPath = (Get-Command pwsh -ErrorAction Stop).Source
$worker = Join-Path $PSScriptRoot 'run-scheduled-refresh.ps1'
if (!(Test-Path -LiteralPath $worker -PathType Leaf)) { throw 'Threshold scheduled worker is missing' }
$account = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $worker + '"'
$task = Get-ScheduledTask -TaskName $taskName -TaskPath '\' -ErrorAction SilentlyContinue
if ($task -and ($task.Actions.Count -ne 1 -or $task.Actions[0].Arguments -cne $arguments)) {
    throw "Task $taskName is already registered for another checkout"
}
$action = New-ScheduledTaskAction -Execute $pwshPath -Argument $arguments -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$principal = New-ScheduledTaskPrincipal -UserId $account -LogonType Interactive
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2)
Register-ScheduledTask -TaskName $taskName -TaskPath '\' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
Get-ScheduledTaskInfo -TaskName $taskName -TaskPath '\' | Select-Object TaskName,NextRunTime,LastTaskResult
