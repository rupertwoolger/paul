# Card 25480 screenshot run (6 Dec 2026). Windows PowerShell 5.1 64-bit. One desktop-lock hold: launch NCompass on
# NCompass25480Test (database update answered only when NCompass is on that database), create the test feed, show its
# settings, run it on the sample file, show the orders it made, then always close NCompass and release the lock.
param([switch]$StopAfterStartup)
$ErrorActionPreference = 'Continue'
. 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\25480\ui25480.ps1'
$d = $script:W
$wt = 'C:\Work\nc-25480'
$bin = "$wt\NCompass.System\NCompass\bin\debug"
$lock = 'C:\Temp\nc-desktop.lock'
$tag = '25480 screenshots'
$db = 'NCompass25480Test'

# 1. Free desktop and at least 8 GB free, then take the lock atomically (wait up to 60 min)
$end = (Get-Date).AddMinutes(120); $got = $false
while ((Get-Date) -lt $end) {
  $freeGB = [math]::Floor((Get-PSDrive C).Free / 1GB)
  if ($freeGB -ge 8 -and -not (Test-Path $lock)) {
    try { $fs = [IO.File]::Open($lock, 'CreateNew'); $b = [Text.Encoding]::ASCII.GetBytes("$tag $(Get-Date -Format s)"); $fs.Write($b, 0, $b.Length); $fs.Close(); $got = $true; break } catch { }
  }
  Start-Sleep -Seconds 2
}
if (-not $got) { Log 'no free desktop (or under 8 GB free) in 120 min'; exit 3 }
$lockAt = Get-Date
$deadline = $lockAt.AddMinutes(36)
$gone = (Get-Date).AddMinutes(3); while ((Get-Process NCompass -ErrorAction SilentlyContinue) -and (Get-Date) -lt $gone) { Start-Sleep 2 }
if (Get-Process NCompass -ErrorAction SilentlyContinue) { Remove-Item $lock -Force; Log "lock taken but another NCompass still running after 3 min - released, giving up"; exit 4 }
Log "lock taken"
$proc = $null; $wd = $null
try {
  # 2. Own profile and locate.mdb for our database; abort if locate-mdb fails (never fall back to NCompassDev)
  $prof = "$d\profile"; $local = "$prof\AppData\Local"; $roam = "$prof\AppData\Roaming"; $temp = "$prof\Temp"
  foreach ($p in $local, $roam, $temp) { New-Item -ItemType Directory -Force $p | Out-Null }
  $lo = & "$env:SystemRoot\SysWOW64\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$wt\NCompass.WebUI\ncompass.webui\e2e\runner\locate-mdb.ps1" `
    -Template "$wt\NCompass.System\NCompass\Resources\locate.mdb" -Target "$local\Calculus Software Solutions\NCompass\locate.mdb" `
    -Server 'localhost\NCOMPASS' -Database $db -WorkstationId 9001 2>&1
  if ($LASTEXITCODE -ne 0) { Log "locate-mdb failed ($LASTEXITCODE): $($lo -join ' ') - nothing launched"; return }
  $cfg = "$bin\config.yaml"
  "portRange:`n  start: 55440`n  end: 55459`n" | Set-Content $cfg -Encoding ASCII

  # 3. Launch with output to files
  $psi = New-Object System.Diagnostics.ProcessStartInfo "$bin\NCompass.exe"
  $psi.Arguments = "--allowmultiple --configfile `"$cfg`" /user:9001:E2ETEST"
  $psi.WorkingDirectory = $bin; $psi.UseShellExecute = $false; $psi.RedirectStandardOutput = $true; $psi.RedirectStandardError = $true
  foreach ($kv in @{ USERPROFILE = $prof; LOCALAPPDATA = $local; APPDATA = $roam; TEMP = $temp; TMP = $temp }.GetEnumerator()) { $psi.EnvironmentVariables[$kv.Key] = $kv.Value }
  $proc = [Diagnostics.Process]::Start($psi)
  $out = [IO.File]::Open("$d\nc-stdout.log", 'Append', 'Write', 'ReadWrite'); $err = [IO.File]::Open("$d\nc-stderr.log", 'Append', 'Write', 'ReadWrite')
  [void]$proc.StandardOutput.BaseStream.CopyToAsync($out); [void]$proc.StandardError.BaseStream.CopyToAsync($err)
  $ncPid = $proc.Id
  Log "started NCompass pid $ncPid"
  # Watchdog: kills this NCompass and frees the lock 40 min after the lock was taken, even if this script dies
  $wdScript = "$d\watchdog-25480.ps1"
  @"
`$until = [datetime]'$($lockAt.AddMinutes(40).ToString('s'))'
while ((Get-Date) -lt `$until) { if (-not (Get-Process -Id $ncPid -ErrorAction SilentlyContinue)) { exit 0 }; Start-Sleep 15 }
Stop-Process -Id $ncPid -Force -ErrorAction SilentlyContinue
if ((Get-Content '$lock' -ErrorAction SilentlyContinue) -like '$tag*') { Remove-Item '$lock' -Force }
"@ | Set-Content $wdScript -Encoding ASCII
  $wd = Start-Process powershell.exe -WindowStyle Hidden -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$wdScript`""

  # 4. Start-up prompts
  $seen = @{}; $main = $null; $startEnd = (Get-Date).AddMinutes(10)
  while ((Get-Date) -lt $startEnd -and -not $proc.HasExited) {
    foreach ($dl in @(Dialogs $ncPid)) {
      $t = DlgText $dl; $title = $dl.Current.Name; $key = "$title|$t"
      if (-not $seen.ContainsKey($key)) { $seen[$key] = Get-Date; Log "startup dialog [$title]: $t"; Shot $dl "startup-dlg$($seen.Count)" }
      if ($t -like '*database needs to be updated*') {
        $dbs = @(sqlcmd -S 'localhost\NCOMPASS' -E -C -h -1 -W -Q "SET NOCOUNT ON; SELECT DISTINCT DB_NAME(database_id) FROM sys.dm_exec_sessions WHERE host_process_id=$ncPid" | Where-Object { $_ })
        Log "update asked; sessions on: $($dbs -join ',')"
        if ($dbs.Count -ge 1 -and @($dbs | Where-Object { $_ -ne $db }).Count -eq 0) { [void](PressName $dl '^&?Yes$'); Log 'update: Yes'; Start-Sleep 3 }
        else { Log 'NOT our database - stopping'; return }
      }
      elseif ($t -like '*closed on all other machines*' -or $t -like '*Unable to check for software updates*') { [void](PressName $dl '^&?OK$') }
      elseif ($t -like '*newer version of NCompass*' -or $t -like '*system has been updated*') { if (-not (PressName $dl '^&?No$')) { [void](PressName $dl '^&?(OK|Cancel)$') } }
      elseif (((Get-Date) - $seen[$key]).TotalSeconds -gt 90) { Log "unanswered prompt for 90 s: $t - stopping"; return }
    }
    $ql = WaitId $ncPid 'cmdNewSale' 1
    if ($ql) { $main = WaitId $ncPid 'MDIContainer' 2; break }
    Start-Sleep -Milliseconds 800
  }
  if (-not $main) { Log 'start-up never reached Quick Links - stopping'; return }
  Start-Sleep 3
  foreach ($dl in @(Dialogs $ncPid)) { Log "startup dialog2: $(DlgText $dl)"; if (-not (PressName $dl '^&?No$')) { [void](PressName $dl '^&?OK$') } }
  
  $steps = sqlcmd -S 'localhost\NCOMPASS' -E -C -W -h -1 -d $db -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM sys.columns WHERE object_id IN (OBJECT_ID('ProductFeed'),OBJECT_ID('WebOrder')) AND name IN ('OrderImport_InvoiceCustomerCode','OrderImport_SaleStatusCode','OrderImport_SaleCategoryCode','OrderImport_SaleAssignedToSalespersonCode','OrderImport_SaleHistoryNote','OrderImport_ModelSwap','SaleStatusCode','SaleCategoryCode','SaleAssignedToSalespersonCode','SaleHistoryNote')"
  Log "startup done; card columns present: $($steps -join '')/10"
  Shot $main 'startup'
  if ($StopAfterStartup) { return }

  # 5. The feed (now its columns exist) and the sample file in its folder
  $r = sqlcmd -S 'localhost\NCOMPASS' -E -C -b -W -s '|' -d $db -v "FeedFolder=`"$d\feed-in`"" -i "$d\setup-25480.sql" 2>&1
  Log "setup: $($r -join ' ; ')"
  Copy-Item "$d\VisionSales_Jobs_20261206.csv" "$d\feed-in\" -Force

  # 6. Administration > Product Feeds: the feed's Order Import tab
  if (Menu $ncPid 'Administration', 'Product Feeds...') {
    $f = WaitForm $ncPid 'listProductFeed' 20; Start-Sleep 2
    [void](SelectItem (ById $f 'listProductFeed') 'TEST-25480 Vision Sales orders'); Start-Sleep 2
    [void](SelectItem $f 'Order Import'); Start-Sleep 1
    Shot $f '1-feed-order-import-tab'
    [void](Press (ById $f 'cmdEdit')); Start-Sleep 1
    Shot $f '1b-feed-order-import-tab-editing'
    [void](Press (ById $f 'cmdCancel')); Start-Sleep 1
    foreach ($dl in @(Dialogs $ncPid)) { Log "after cancel: $(DlgText $dl)"; [void](PressName $dl '^&?(No|OK)$') }
    [void](Press (ById $f 'cmdClose')); Start-Sleep 1
  }

  # 7. Products > Product Pricing > Automatic Product Feeds: run the feed on the file in its folder
  if ((Get-Date) -lt $deadline -and (Menu $ncPid 'Products', 'Product Pricing', 'Automatic Product Feeds...')) {
    $a = WaitForm $ncPid 'cmbFeedDefinition' 20; Start-Sleep 2
    [void](ComboPick (ById $a 'cmbFeedDefinition') 'TEST-25480 Vision Sales orders'); Start-Sleep 2
    Shot $a '2-run-feed'
    PressAsync (ById $a 'cmdRunFeed')
    $runEnd = (Get-Date).AddMinutes(6)
    while ((Get-Date) -lt $runEnd) {
      foreach ($dl in @(Dialogs $ncPid)) { $t = DlgText $dl; Log "run dialog: $t"; Shot $dl 'run-dialog'; [void](PressName $dl '^&?(OK|Close|Ignore)$') }
      $n = sqlcmd -S 'localhost\NCOMPASS' -E -C -W -h -1 -d $db -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM WebOrder WHERE SourceOrderID LIKE 'TEST25480-%' AND OrderStatusCode=61"
      if ([int]($n | Select-Object -First 1) -ge 3) { break }
      Start-Sleep 3
    }
    Start-Sleep 3
    Log "orders imported: $(sqlcmd -S 'localhost\NCOMPASS' -E -C -W -h -1 -d $db -Q "SET NOCOUNT ON; SELECT COUNT(*) FROM WebOrder WHERE SourceOrderID LIKE 'TEST25480-%' AND OrderStatusCode=61")"
    [void](Press (ById $a 'cmdClose')); Start-Sleep 1
  }

  # 8. Sales > Sales Enquiry: the three orders, then the first one opened
  if ((Get-Date) -lt $deadline -and (Menu $ncPid 'Sales', 'Sales Enquiry...')) {
    $q = WaitForm $ncPid 'dgMatches' 30; Start-Sleep 3
    foreach ($dl in @(Dialogs $ncPid)) { Log "enquiry dialog: $(DlgText $dl)"; [void](PressName $dl '^&?OK$') }
    SetText (ById $q 'txtCustRef') 'WEB ORDER TEST25480'
    [void](Press (ById $q 'cmdSearch')); Start-Sleep 6
    Shot $q '3-sales-enquiry'
    $grid = ById $q 'dgMatches'
    $row = ByName $grid 'Row 0'
    if ($row) { try { $row.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select() } catch { } }
    PressAsync (ById $q 'cmdDisplayInvoice')
    $inv = WaitForm $ncPid 'cmdShowStatus' 30; Start-Sleep 4
    foreach ($dl in @(Dialogs $ncPid)) { Log "invoice dialog: $(DlgText $dl)"; Shot $dl 'invoice-dialog'; [void](PressName $dl '^&?(OK|No)$') }
    Shot $inv '4-imported-order'
    PressAsync (ById $inv 'cmdShowStatus'); Start-Sleep 3
    $st = $null
    
    if ($st) { Shot $st '5-sale-status' } else { Shot $main '5-sale-status-main' }
    foreach ($w in TopWins $ncPid) { if ($w.Current.AutomationId -like '*Status*') { [void](Press (ById $w 'cmdClose')) } }
    $cl = ById $main 'cmdClose'
    Start-Sleep 1
    PressAsync (ById $inv 'cmdNotes'); Start-Sleep 2
    $vn = FindMenuItem @(Popups $ncPid) 'View Notes...'
    if (-not $vn) { $vn = FindMenuItem @(Popups $ncPid) 'Add Notes...' }
    [void](Press $vn); Start-Sleep 4
    foreach ($w in TopWins $ncPid) { Log "window: $($w.Current.AutomationId) '$($w.Current.Name)'" }
    Shot $main '6-sale-notes'
  }
} finally {
  if ($proc -and -not $proc.HasExited) {
    Shot (WaitId $proc.Id 'MDIContainer' 1) 'end'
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
