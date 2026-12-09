# Card 25480 screenshot run, version 4 (Win32 + MSAA driving). Windows PowerShell 5.1 64-bit. One desktop-lock hold:
# launch NCompass on NCompass25480Test, show the feed's Order Import tab, run the feed on the sample file, show the
# orders it made; always close NCompass and release the lock.
$ErrorActionPreference = 'Continue'
. 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\25480\ui25480.ps1'
$d = $script:W
$wt = 'C:\Work\nc-25480'
$bin = "$wt\NCompass.System\NCompass\bin\debug"
$lock = 'C:\Temp\nc-desktop.lock'
$tag = '25480 screenshots'
$db = 'NCompass25480Test'
function Hw($e) { if ($e) { [IntPtr]$e.Current.NativeWindowHandle } else { [IntPtr]::Zero } }
function Sql([string]$q) { sqlcmd -S 'localhost\NCOMPASS' -E -C -W -h -1 -d $db -Q "SET NOCOUNT ON; $q" }
function Clear-Dialogs([int]$p, [string]$tagName) {
  foreach ($dl in @(Dialogs $p)) { $t = DlgText $dl; Log "$tagName dialog [$($dl.Current.Name)]: $t"; Shot $dl "$tagName-dialog"; if (-not (PressName $dl '^&?(OK|No|Close)$')) { [void](PressName $dl '^&?(Yes|Cancel)$') } }
}

$end = (Get-Date).AddMinutes(120); $got = $false
while ((Get-Date) -lt $end) {
  if ([math]::Floor((Get-PSDrive C).Free / 1GB) -ge 8 -and -not (Test-Path $lock)) {
    try { $fs = [IO.File]::Open($lock, 'CreateNew'); $b = [Text.Encoding]::ASCII.GetBytes("$tag $(Get-Date -Format s)"); $fs.Write($b, 0, $b.Length); $fs.Close(); $got = $true; break } catch { }
  }
  Start-Sleep -Seconds 2
}
if (-not $got) { Log 'no free desktop in 120 min'; exit 3 }
$gone = (Get-Date).AddMinutes(3); while ((Get-Process NCompass -ErrorAction SilentlyContinue) -and (Get-Date) -lt $gone) { Start-Sleep 2 }
if (Get-Process NCompass -ErrorAction SilentlyContinue) { Remove-Item $lock -Force; Log 'another NCompass still running after 3 min - lock released, giving up'; exit 4 }
$lockAt = Get-Date
$deadline = $lockAt.AddMinutes(36)
Log 'lock taken'
$proc = $null; $wd = $null
try {
  $prof = "$d\profile"; $local = "$prof\AppData\Local"; $roam = "$prof\AppData\Roaming"; $temp = "$prof\Temp"
  $lo = & "$env:SystemRoot\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$wt\NCompass.WebUI\ncompass.webui\e2e\runner\locate-mdb.ps1" `
    -Template "$wt\NCompass.System\NCompass\Resources\locate.mdb" -Target "$local\Calculus Software Solutions\NCompass\locate.mdb" `
    -Server 'localhost\NCOMPASS' -Database $db -WorkstationId 9001 2>&1
  if ($LASTEXITCODE -ne 0) { Log "locate-mdb failed ($LASTEXITCODE): $($lo -join ' ') - nothing launched"; return }
  $cfg = "$bin\config.yaml"
  "portRange:`n  start: 55440`n  end: 55459`n" | Set-Content $cfg -Encoding ASCII
  $psi = New-Object System.Diagnostics.ProcessStartInfo "$bin\NCompass.exe"
  $psi.Arguments = "--allowmultiple --configfile `"$cfg`" /user:9001:E2ETEST"
  $psi.WorkingDirectory = $bin; $psi.UseShellExecute = $false; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
  foreach ($kv in @{ USERPROFILE = $prof; LOCALAPPDATA = $local; APPDATA = $roam; TEMP = $temp; TMP = $temp }.GetEnumerator()) { $psi.EnvironmentVariables[$kv.Key] = $kv.Value }
  $proc = [Diagnostics.Process]::Start($psi)
  $out = [IO.File]::Open("$d\nc-stdout.log", 'Append', 'Write', 'ReadWrite'); $err = [IO.File]::Open("$d\nc-stderr.log", 'Append', 'Write', 'ReadWrite')
  [void]$proc.StandardOutput.BaseStream.CopyToAsync($out); [void]$proc.StandardError.BaseStream.CopyToAsync($err)
  $p = $proc.Id
  Log "started NCompass pid $p"
  "`$until = [datetime]'$($lockAt.AddMinutes(40).ToString('s'))'`r`nwhile ((Get-Date) -lt `$until) { if (-not (Get-Process -Id $p -ErrorAction SilentlyContinue)) { exit 0 }; Start-Sleep 15 }`r`nStop-Process -Id $p -Force -ErrorAction SilentlyContinue`r`nif ((Get-Content '$lock' -ErrorAction SilentlyContinue) -like '$tag*') { Remove-Item '$lock' -Force }" | Set-Content "$d\watchdog-25480.ps1" -Encoding ASCII
  $wd = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$d\watchdog-25480.ps1`""

  # Start-up prompts (database update only when every session is on our database)
  $seen = @{}; $ready = $false; $startEnd = (Get-Date).AddMinutes(10)
  while ((Get-Date) -lt $startEnd -and -not $proc.HasExited) {
    foreach ($dl in @(Dialogs $p)) {
      $t = DlgText $dl; $key = "$($dl.Current.Name)|$t"
      if (-not $seen.ContainsKey($key)) { $seen[$key] = Get-Date; Log "startup dialog [$($dl.Current.Name)]: $t" }
      if ($t -like '*database needs to be updated*') {
        $dbs = @(sqlcmd -S 'localhost\NCOMPASS' -E -C -h -1 -W -Q "SET NOCOUNT ON; SELECT DISTINCT DB_NAME(database_id) FROM sys.dm_exec_sessions WHERE host_process_id=$p" | Where-Object { $_ })
        if ($dbs.Count -ge 1 -and @($dbs | Where-Object { $_ -ne $db }).Count -eq 0) { [void](PressName $dl '^&?Yes$'); Log 'update: Yes' } else { Log "NOT our database ($($dbs -join ',')) - stopping"; return }
      }
      elseif ($t -like '*closed on all other machines*' -or $t -like '*Unable to check for software updates*') { [void](PressName $dl '^&?OK$') }
      elseif ($t -like '*newer version of NCompass*' -or $t -like '*system has been updated*') { if (-not (PressName $dl '^&?No$')) { [void](PressName $dl '^&?(OK|Cancel)$') } }
      elseif (((Get-Date) - $seen[$key]).TotalSeconds -gt 90) { Log "unanswered prompt for 90 s: $t - stopping"; return }
    }
    $main = MainWin $p
    if ($main -and (ById $main 'cmdNewSale')) { $ready = $true; break }
    Start-Sleep -Milliseconds 800
  }
  if (-not $ready) { Log 'start-up never reached Quick Links - stopping'; return }
  Start-Sleep 4
  Clear-Dialogs $p 'startup2'
  $tip = ById $main 'frmTip'; if ($tip) { PressAsync (ById $tip 'cmdOK') }
  Start-Sleep 1
  Log 'startup done'

  # 1. Administration > Product Feeds: the feed's Order Import tab
  $r = sqlcmd -S 'localhost\NCOMPASS' -E -C -b -W -s '|' -d $db -v "FeedFolder=`"$d\feed-in`"" -i "$d\setup-25480.sql" 2>&1
  Log "setup: $(($r | Select-Object -Last 2) -join ' ; ')"
  if (Menu $p 'Administration', 'Product Feeds...') {
    $f = WaitForm $p 'listProductFeed' 20; Start-Sleep 2
    Log "feed list index $([Shot25480]::SelectString((Hw (ById $f 'listProductFeed')), 'TEST-25480 Vision Sales orders', $true))"; Start-Sleep 2
    [Shot25480]::ClickAt((Hw (ById $f 'tcProductFeed')), 211, 18); Start-Sleep 2
    Shot $f '1-feed-order-import-tab'
    PressAsync (ById $f 'cmdEdit'); Start-Sleep 2
    Shot $f '1b-feed-order-import-tab-editing'
    PressAsync (ById $f 'cmdCancel'); Start-Sleep 2
    Clear-Dialogs $p 'feed-cancel'
    PressAsync (ById $f 'cmdClose'); Start-Sleep 1
  }

  # 2. Products > Product Pricing > Automatic Product Feeds: Process Now on the sample file
  $already = [int]((Sql "SELECT COUNT(*) FROM WebOrder WHERE SourceOrderID LIKE 'TEST25480-20%' AND OrderStatusCode=61") | Select-Object -First 1) -ge 3
  if (-not $already) { Copy-Item "$d\VisionSales_Jobs_20261208.csv" "$d\feed-in\" -Force }
  if (-not $already -and (Get-Date) -lt $deadline -and (Menu $p 'Products', 'Product Pricing', 'Automatic Product Feeds...')) {
    $a = WaitForm $p 'cmbFeedDefinition' 20; Start-Sleep 1
    [void][Shot25480]::ShowWindow((Hw $a), 3); Start-Sleep 1
    Log "feed combo index $([Shot25480]::SelectString((Hw (ById $a 'cmbFeedDefinition')), 'TEST-25480 Vision Sales orders', $false))"; Start-Sleep 2
    Shot $a '2-run-feed'
    PressAsync (ById $a 'cmdRunFeed')
    $runEnd = (Get-Date).AddMinutes(5)
    while ((Get-Date) -lt $runEnd) {
      Clear-Dialogs $p 'run'
      if ([int]((Sql "SELECT COUNT(*) FROM WebOrder WHERE SourceOrderID LIKE 'TEST25480-20%' AND OrderStatusCode=61") | Select-Object -First 1) -ge 3) { break }
      Start-Sleep 3
    }
    Start-Sleep 3
    Log "orders: $((Sql "SELECT SourceOrderID + '=' + ISNULL(NCompassOrderNumber3,'?') + '/' + CAST(OrderStatusCode AS varchar(5)) FROM WebOrder WHERE SourceOrderID LIKE 'TEST25480-20%' ORDER BY SourceOrderID") -join ', ')"
    PressAsync (ById $a 'cmdClose'); Start-Sleep 1
  }

  # 3. Sales > Sales Enquiry: the three orders; then order 001 with its status and notes
  if ((Get-Date) -lt $deadline -and (Menu $p 'Sales', 'Sales Enquiry...')) {
    $q = WaitForm $p 'dgMatches' 30; Start-Sleep 3
    Clear-Dialogs $p 'enquiry'
    [void][Shot25480]::ShowWindow((Hw $q), 3); Start-Sleep 1
    [Shot25480]::SetText((Hw (ById $q 'txtCustRef')), 'WEB ORDER TEST25480-20')
    PressAsync (ById $q 'cmdSearch'); Start-Sleep 8
    Shot $q '3-sales-enquiry'
    [Shot25480]::ClickAt((Hw (ById $q 'dgMatches')), 120, 52); Start-Sleep 1
    PressAsync (ById $q 'cmdDisplayInvoice')
    $inv = WaitForm $p 'cmdShowStatus' 30; Start-Sleep 5
    Clear-Dialogs $p 'invoice'
    [void][Shot25480]::ShowWindow((Hw $inv), 3); Start-Sleep 2
    Shot $inv '4-imported-order'
    PressAsync (ById $inv 'cmdShowStatus'); Start-Sleep 4
    $st = FormOf (WaitId $p 'cmbAssignedTo' 5)
    if ($st) { Shot $st '5-sale-status'; PressAsync (ById $st 'cmdClose'); Start-Sleep 1 } else { Shot $main '5-sale-status-main' }
    Clear-Dialogs $p 'status'
    PressAsync (ById $inv 'cmdNotes'); Start-Sleep 2
    $done = $false
    foreach ($h in [Shot25480]::Tops([uint32]$p)) { if (-not $done -and $h -ne (Hw $main) -and [Shot25480]::Cls($h) -ne '#32770') { if ([Shot25480]::AccDo($h, 'View Notes...') -eq 'ok') { $done = $true } } }
    Log "view notes: $done"; Start-Sleep 4
    Clear-Dialogs $p 'notes'
    Shot $main '6-sale-notes'
  }
} finally {
  if ($proc -and -not $proc.HasExited) {
    $m = MainWin $proc.Id; if ($m) { Shot $m 'end' }
    $kids = Get-CimInstance Win32_Process -Filter "ParentProcessId=$($proc.Id)" | Select-Object -ExpandProperty ProcessId
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    foreach ($k in $kids) { Stop-Process -Id $k -Force -ErrorAction SilentlyContinue }
    Log "closed NCompass $($proc.Id)"
  }
  Start-Sleep 2
  Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { $_.CommandLine -like '*work\25480\profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  if ((Get-Content $lock -ErrorAction SilentlyContinue) -like "$tag*") { Remove-Item $lock -Force; Log "lock released after $([math]::Round(((Get-Date) - $lockAt).TotalMinutes, 1)) min" }
  if ($wd -and -not $wd.HasExited) { Stop-Process -Id $wd.Id -Force -ErrorAction SilentlyContinue }
}
