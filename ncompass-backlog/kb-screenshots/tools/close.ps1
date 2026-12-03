# Closes the NCompass launch.ps1 started from <WorkDir> (pid.txt) and its WebView2 children, then releases the desktop
# lock if it is still the one launch.ps1 took. close.ps1 -WorkDir <scratch folder>
param([Parameter(Mandatory)] [string]$WorkDir)
$procId = [int](Get-Content "$WorkDir\pid.txt" -ErrorAction SilentlyContinue)
if ($procId) {
  $p = Get-Process -Id $procId -ErrorAction SilentlyContinue
  if ($p -and $p.ProcessName -eq 'NCompass') {
    $kids = Get-CimInstance Win32_Process -Filter "ParentProcessId = $procId" | Select-Object -ExpandProperty ProcessId
    $p.CloseMainWindow() | Out-Null
    Start-Sleep 8
    if (-not $p.HasExited) { Stop-Process -Id $procId -Force }
    foreach ($k in $kids) { Stop-Process -Id $k -Force -ErrorAction SilentlyContinue }
  }
}
Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | Where-Object { $_.CommandLine -like "*$WorkDir\profile*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
$label = Get-Content "$WorkDir\lock-label.txt" -ErrorAction SilentlyContinue
if ($label -and (Test-Path C:\Temp\nc-desktop.lock) -and ((Get-Content C:\Temp\nc-desktop.lock -Raw) -like "$label*")) { Remove-Item C:\Temp\nc-desktop.lock }
"closed; lock present: $(Test-Path C:\Temp\nc-desktop.lock)"
