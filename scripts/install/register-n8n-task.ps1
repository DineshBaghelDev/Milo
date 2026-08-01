# Registers n8n as a Windows scheduled task that starts at logon.
# Run once as administrator.

$taskName = "Milo n8n"
$vbsPath  = "E:\Projects\Milo\scripts\install\start-n8n.vbs"

$action  = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$vbsPath`""
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit (New-TimeSpan -Hours 0) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -RunLevel Limited -Force | Out-Null
Write-Output "Scheduled task '$taskName' registered. n8n will start at next logon."
Write-Output "To start now: Start-ScheduledTask -TaskName '$taskName'"
