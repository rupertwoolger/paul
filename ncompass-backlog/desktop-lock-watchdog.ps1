# Desktop lock watchdog (Cocoder, 6 Dec 2026).
# The one-instance rule says an agent holds C:\Temp\nc-desktop.lock for at most 40 minutes. Twice (4-6 Dec) an agent's
# NCompass sat at an update prompt and held the lock for 18 and 29 hours, blocking every other screen test.
# Every 5 minutes: if the lock is older than 50 minutes, close any NCompass started from a C:\Work\ test folder
# (never Rupert's own or an installed copy), with its WebView children, remove the lock and log it.
$log = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\desktop-lock-watchdog.log'
while ($true) {
    try {
        $lockFile = 'C:\Temp\nc-desktop.lock'
        if (Test-Path $lockFile) {
            $age = (Get-Date) - (Get-Item $lockFile).LastWriteTime
            if ($age.TotalMinutes -gt 50) {
                $holder = (Get-Content $lockFile -Raw -ErrorAction SilentlyContinue)
                $killed = @()
                Get-Process NCompass -ErrorAction SilentlyContinue | Where-Object { $_.Path -like 'C:\Work\*' } | ForEach-Object {
                    $id = $_.Id
                    Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
                    Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
                    $killed += "$id $($_.Path)"
                }
                Remove-Item $lockFile -Force -ErrorAction SilentlyContinue
                Add-Content $log ("{0} lock held {1:N0} min by [{2}] - removed; closed: {3}" -f (Get-Date -Format s), $age.TotalMinutes, ($holder -replace '\s+', ' '), ($killed -join '; '))
            }
        }
    } catch { Add-Content $log ("{0} error: {1}" -f (Get-Date -Format s), $_.Exception.Message) }
    Start-Sleep -Seconds 300
}
