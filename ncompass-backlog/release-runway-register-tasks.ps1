# Registers the headless Release Runway jobs in Task Scheduler. PREPARED, NOT RUN (2 Nov 2026): do not run it while the
# headless CLI offers no Artifact tools - `pwsh -File release-runway-headless.ps1 -Mode smoke` and the probe line in
# release-runway-headless.log tell you. Until then the in-session crons stay the only jobs.
#   pwsh -NoProfile -File release-runway-register-tasks.ps1            register (or replace) both tasks
#   pwsh -NoProfile -File release-runway-register-tasks.ps1 -Remove    remove them
# Both run as the signed-in user, only when the user is logged on (the CLI uses that user's claude.ai sign-in; nothing is
# stored in the task), weekdays, with the state folder as the working folder.
param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$sp = $PSScriptRoot
$names = 'NCompass Release Runway (evening)', 'NCompass BAW status refresh'
if ($Remove) { foreach ($n in $names) { Unregister-ScheduledTask -TaskName $n -Confirm:$false -ErrorAction SilentlyContinue }; 'removed'; exit 0 }

$pwsh = (Get-Command pwsh).Source
$user = "$env:USERDOMAIN\$env:USERNAME"
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
$days = 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'
$set = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -MultipleInstances IgnoreNew

# the evening plan: 18:03 weekdays, at most 90 minutes
$a1 = New-ScheduledTaskAction -Execute $pwsh -Argument "-NoProfile -File `"$sp\release-runway-headless.ps1`" -Mode evening" -WorkingDirectory $sp
$t1 = New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At '18:03'
$s1 = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 90)
Register-ScheduledTask -TaskName $names[0] -Action $a1 -Trigger $t1 -Principal $principal -Settings $s1 -Description 'Rebuilds and publishes the Release Runway for the next working day (release-runway-headless.ps1 -Mode evening).' -Force | Out-Null

# the customer page: 08:00, 12:00 and 15:00 weekdays, at most 30 minutes; a model starts only when the page changed
$a2 = New-ScheduledTaskAction -Execute $pwsh -Argument "-NoProfile -File `"$sp\release-runway-headless.ps1`" -Mode baw" -WorkingDirectory $sp
$t2 = @('08:00', '12:00', '15:00') | ForEach-Object { New-ScheduledTaskTrigger -Weekly -DaysOfWeek $days -At $_ }
$s2 = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
Register-ScheduledTask -TaskName $names[1] -Action $a2 -Trigger $t2 -Principal $principal -Settings $s2 -Description 'Refreshes the BAW Development Status page (release-runway-headless.ps1 -Mode baw).' -Force | Out-Null

Get-ScheduledTask -TaskName $names | Select-Object TaskName, State | Format-Table -AutoSize | Out-String
