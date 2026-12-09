# Card 25480 - continue the screenshot run on an NCompass this card already started (same lock hold).
param([int]$NcPid, [string]$LockAtText)
$ErrorActionPreference = 'Continue'
. 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\25480\ui25480.ps1'
$d = $script:W
$lock = 'C:\Temp\nc-desktop.lock'
$tag = '25480 screenshots'
$db = 'NCompass25480Test'
$lockAt = [datetime]$LockAtText
$deadline = $lockAt.AddMinutes(37)
$ncPid = $NcPid
$proc = Get-Process -Id $ncPid
$wd = $null
try {
  $main = WaitId $ncPid 'MDIContainer' 10
  Log "attached to NCompass $ncPid; main window found: $([bool]$main)"

  # 5. The feed (now its columns exist) and the sample file in its folder
  $r = sqlcmd -S 'localhost\NCOMPASS' -E -C -b -W -s '|' -d $db -v "FeedFolder=`"$d\feed-in`"" -i "$d\setup-25480.sql" 2>&1
  Log "setup: $($r -join ' ; ')"
  Copy-Item "$d\VisionSales_Jobs_20261206.csv" "$d\feed-in\" -Force

  # 6. Administration > Product Feeds: the feed's Order Import tab
  if (Menu $ncPid 'Administration', 'Product Feeds...') {
    $f = WaitId $ncPid 'frmProductFeedAdmin' 20; Start-Sleep 2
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
    $a = WaitId $ncPid 'frmFeedAutoLoadSpreadsheet' 20; Start-Sleep 2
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
    $q = WaitId $ncPid 'frmInvoiceEnquiry' 30; Start-Sleep 3
    foreach ($dl in @(Dialogs $ncPid)) { Log "enquiry dialog: $(DlgText $dl)"; [void](PressName $dl '^&?OK$') }
    SetText (ById $q 'txtCustRef') 'WEB ORDER TEST25480'
    [void](Press (ById $q 'cmdSearch')); Start-Sleep 6
    Shot $q '3-sales-enquiry'
    $grid = ById $q 'dgMatches'
    $row = ByName $grid 'Row 0'
    if ($row) { try { $row.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select() } catch { } }
    PressAsync (ById $q 'cmdDisplayInvoice')
    $inv = WaitId $ncPid 'frmInvoice' 30; Start-Sleep 4
    foreach ($dl in @(Dialogs $ncPid)) { Log "invoice dialog: $(DlgText $dl)"; Shot $dl 'invoice-dialog'; [void](PressName $dl '^&?(OK|No)$') }
    Shot $inv '4-imported-order'
    PressAsync (ById $inv 'cmdShowStatus'); Start-Sleep 3
    $st = WaitId $ncPid 'frmSaleStatusUpdate' 5
    if (-not $st) { $st = WaitId $ncPid 'ctlSaleStatusUpdate' 3 }
    if ($st) { Shot $st '5-sale-status' } else { Shot $main '5-sale-status-main' }
    foreach ($w in TopWins $ncPid) { if ($w.Current.AutomationId -like '*Status*') { [void](Press (ById $w 'cmdClose')) } }
    $cl = ById $main 'cmdClose'
    Start-Sleep 1
    PressAsync (ById $inv 'cmdNotes'); Start-Sleep 2
    $vn = FindMenuItem @(TopWins $ncPid | Where-Object { $_.Current.AutomationId -ne 'MDIContainer' -and $_.Current.ClassName -ne '#32770' }) 'View Notes...'
    if (-not $vn) { $vn = FindMenuItem @(TopWins $ncPid | Where-Object { $_.Current.AutomationId -ne 'MDIContainer' -and $_.Current.ClassName -ne '#32770' }) 'Add Notes...' }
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
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -like '*watchdog-25480*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}
