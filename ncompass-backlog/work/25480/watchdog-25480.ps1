$until = [datetime]'2026-12-07T03:06:41'
while ((Get-Date) -lt $until) { if (-not (Get-Process -Id 64184 -ErrorAction SilentlyContinue)) { exit 0 }; Start-Sleep 15 }
Stop-Process -Id 64184 -Force -ErrorAction SilentlyContinue
if ((Get-Content 'C:\Temp\nc-desktop.lock' -ErrorAction SilentlyContinue) -like '25480 screenshots*') { Remove-Item 'C:\Temp\nc-desktop.lock' -Force }
