<#
  Starts NCompass (a build output folder) against one test database, under the one-NCompass-at-a-time desktop lock,
  with its own profile and the WebView2 debugging port on (so cdpshot.js can capture browser-hosted screens).
  Leaves it running; close.ps1 closes it and releases the lock. Windows PowerShell 5.1.

  launch.ps1 -Bin <folder with NCompass.exe> -Worktree <repo worktree> -Database <Name...Test> -WorkDir <scratch folder> -Label "<who and why>"

  WorkDir gets status.txt (progress), pid.txt, main.txt ("<pid> <main hwnd>") and profile\. The WebUI must be built with
  `ng build --base-href /ncompass.webui/` and copied to <Bin>\ncompass.webui\ (this script copies dist\ncompass.webui\*
  from the worktree when it is there) - a plain `ng build` gives blank pages inside NCompass.
  Run it detached (Start-Process) and poll status.txt: NCompass inherits the console, so a piped call never returns.
#>
param([Parameter(Mandatory)] [string]$Bin, [Parameter(Mandatory)] [string]$Worktree, [Parameter(Mandatory)] [string]$Database,
      [Parameter(Mandatory)] [string]$WorkDir, [string]$Label = 'KB screenshots', [int]$DebugPort = 9333, [int]$PortStart = 55400)
$ErrorActionPreference = 'Continue'
$e2e = "$Worktree\NCompass.WebUI\ncompass.webui\e2e"
$win = "$e2e\runner\win.ps1"
$ps32 = 'C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe'
$ps64 = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'
New-Item -ItemType Directory -Force $WorkDir | Out-Null
$status = "$WorkDir\status.txt"
$profileDir = "$WorkDir\profile"
function Note($t) { Add-Content $status "$(Get-Date -Format 'HH:mm:ss') $t" }
function Win { param([Parameter(ValueFromRemainingArguments)] $a) & $ps64 -NoProfile -ExecutionPolicy Bypass -File $win @a }
function DbOfProcess([int]$procId) {
  $q = "SET NOCOUNT ON; SELECT DISTINCT DB_NAME(database_id) FROM sys.dm_exec_sessions WHERE host_process_id = $procId AND database_id > 0"
  (sqlcmd -S '.\NCOMPASS' -E -C -h -1 -W -Q $q) | Where-Object { $_ -and $_.Trim() } | ForEach-Object { $_.Trim() }
}
Set-Content $status "started $(Get-Date -Format 'HH:mm:ss')"

if ($Database -notlike '*Test') { Note 'database name must end Test'; exit 9 }
try { $fs = [IO.File]::Open('C:\Temp\nc-desktop.lock', 'CreateNew', 'Write'); $w = New-Object IO.StreamWriter($fs); $w.Write("$Label $(Get-Date -Format 'yyyy-MM-dd HH:mm')"); $w.Close() }
catch { Note "desktop lock busy: $(Get-Content C:\Temp\nc-desktop.lock -Raw)"; exit 9 }
Set-Content "$WorkDir\lock-label.txt" $Label
if (Get-Process NCompass -ErrorAction SilentlyContinue) { Note 'another NCompass is running'; Remove-Item C:\Temp\nc-desktop.lock; exit 9 }

if (Test-Path "$Worktree\NCompass.WebUI\ncompass.webui\dist\ncompass.webui") {
  New-Item -ItemType Directory -Force "$Bin\ncompass.webui" | Out-Null
  Copy-Item "$Worktree\NCompass.WebUI\ncompass.webui\dist\ncompass.webui\*" "$Bin\ncompass.webui\" -Recurse -Force
}
$local = "$profileDir\AppData\Local"; $roam = "$profileDir\AppData\Roaming"; $temp = "$profileDir\Temp"
foreach ($d in @($local, $roam, $temp)) { New-Item -ItemType Directory -Force $d | Out-Null }
Remove-Item "$temp\EBWebView" -Recurse -Force -ErrorAction SilentlyContinue

& $ps32 -NoProfile -ExecutionPolicy Bypass -File "$e2e\runner\locate-mdb.ps1" -Template "$Worktree\NCompass.System\NCompass\Resources\locate.mdb" -Target "$local\Calculus Software Solutions\NCompass\locate.mdb" -Server 'localhost\NCOMPASS' -Database $Database -WorkstationId 9001 *> "$WorkDir\locate.log"
if ($LASTEXITCODE -ne 0) { Note "locate-mdb failed ($LASTEXITCODE) - not launching"; Remove-Item C:\Temp\nc-desktop.lock; exit 9 }
Note 'locate ok'
Set-Content "$Bin\config.yaml" "# $Label`nportRange:`n  start: $PortStart`n  end: $($PortStart + 99)`n"

$psi = New-Object Diagnostics.ProcessStartInfo "$Bin\NCompass.exe"
$psi.Arguments = "--allowmultiple --configfile `"$Bin\config.yaml`" /user:9001:E2ETEST"
$psi.WorkingDirectory = $Bin
$psi.UseShellExecute = $false
foreach ($k in @{USERPROFILE = $profileDir; LOCALAPPDATA = $local; APPDATA = $roam; TEMP = $temp; TMP = $temp; WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-port=$DebugPort"}.GetEnumerator()) { $psi.EnvironmentVariables[$k.Key] = $k.Value }
$proc = [Diagnostics.Process]::Start($psi)
Note "started pid $($proc.Id)"
Set-Content "$WorkDir\pid.txt" $proc.Id

$main = $null
for ($i = 0; $i -lt 120 -and -not $main; $i++) {
  Start-Sleep 5
  if ($proc.HasExited) { Note "NCompass exited with $($proc.ExitCode)"; break }
  $dbs = @(DbOfProcess $proc.Id)
  if ($dbs | Where-Object { $_ -ne $Database -and $_ -ne 'master' }) { Note "CONNECTED TO $($dbs -join ',') - killing"; $proc.Kill(); break }
  $wins = (Win windows $proc.Id) | ConvertFrom-Json
  foreach ($x in $wins | Where-Object { $_.kind -eq 'top' -and $_.class -eq '#32770' }) {
    $joined = (((Win tree $x.hwnd) | ConvertFrom-Json) | ForEach-Object { $_.name }) -join ' | '
    Note "dialog '$($x.title)': $joined (db: $($dbs -join ','))"
    $want = $null
    if ($joined -match 'Your system has been updated') { $want = 'No' }
    elseif ($joined -match 'database needs to be updated') { if ($dbs -contains $Database) { $want = 'Yes' } else { Note 'update prompt but connection not confirmed yet - waiting' } }
    elseif ($joined -match 'closed on all other machines') { $want = 'OK' }
    if ($want) { try { Win button $x.hwnd $want | Out-Null; Note "clicked $want" } catch { Note "click $want failed: $_" } }
  }
  $big = $wins | Where-Object { $_.kind -eq 'top' -and $_.class -ne '#32770' } | Sort-Object { $_.rect.width * $_.rect.height } -Descending | Select-Object -First 1
  if ($big -and $big.title -match 'NCompass' -and $big.rect.width -gt 600 -and $i -gt 3) {
    Start-Sleep 5
    Set-Content "$WorkDir\main.txt" "$($proc.Id) $($big.hwnd)"
    Note "main ready pid $($proc.Id) hwnd $($big.hwnd) db $((DbOfProcess $proc.Id) -join ',')"
    $main = $big
  }
}
if (-not $main) { Note 'no main window' }
