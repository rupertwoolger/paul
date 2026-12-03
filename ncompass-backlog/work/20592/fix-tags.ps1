$ErrorActionPreference = 'Continue'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$env:BOOKSTACK_TOKEN_ID=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_ID','User')
$env:BOOKSTACK_TOKEN_SECRET=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_SECRET','User')
Set-Location C:\Work\nc-agent
$out = "C:\Users\RupertWoolger\.claude\ncompass-backlog\work\20592"
$fixDir = Join-Path $out 'tagfix'; New-Item -ItemType Directory -Force $fixDir | Out-Null

$fixes = @(
  @{ id=1145; file='01-product-enquiry.html'; code='modProduct_Enquiry' },
  @{ id=1146; file='02-stock-availability.html'; code='modProduct_StockAvailability' },
  @{ id=1148; file='04-label-stack.html'; code='modProduct_ViewPrintLabelStack' },
  @{ id=1149; file='05-groupings.html'; code='modProduct_Groupings' },
  @{ id=1151; file='07-item-history.html'; code='modProduct_ItemHistory' },
  @{ id=1152; file='08-supplier-stock-levels.html'; code='modProduct_StockSupplierLevelDataManagement' },
  @{ id=1153; file='09-transfer-enquiry.html'; code='modProduct_TransferEnquiryTransferGoodsIn' },
  @{ id=1154; file='10-transfer-overview.html'; code='modProduct_TransferOverview' },
  @{ id=1156; file='12-package-claimback-settlements.html'; code='modProduct_SupplierPackageClaimbackSettlements' },
  @{ id=1157; file='13-supplier-returns-settlements.html'; code='modProduct_SupplierReturnsSettlements' },
  @{ id=1158; file='14-edit-item.html'; code='modProduct_EditItem' },
  @{ id=1159; file='15-stock-management-anywhere.html'; code='modApps_StockManagement' },
  @{ id=1160; file='16-add-new-kit.html'; code='modProduct_KitProducts_AddNewKitToStock' },
  @{ id=1161; file='17-bulk-add-kit.html'; code='modProduct_KitProducts_BulkAddKitToStock' },
  @{ id=1163; file='19-lists-enquiry.html'; code='modProduct_Lists_Enquiry' },
  @{ id=1164; file='20-create-list.html'; code='modProduct_Lists_Create' },
  @{ id=1165; file='21-product-prompts.html'; code='modProducts_EditDeleteLIPrompts' }
)

$first = $true
$done = @()
foreach ($f in $fixes) {
  $file = Join-Path "$out\pages" $f.file
  $tags = "guide-covers=" + $f.code + ",review=1y"   # explicit string concatenation - no array/scalar ambiguity
  $getFile = Join-Path $fixDir "get-$($f.id).json"
  devops-link docs get $f.id 1> $getFile 2>$null
  $g = Get-Content $getFile -Raw
  $upd = [regex]::Match($g, '"updatedAt":\s*"([^"]+)"').Groups[1].Value
  if (-not $upd) { Write-Output "STOP: no updatedAt for $($f.id)"; break }
  if ($first) {
    $dry = Join-Path $fixDir "dryrun-$($f.id).json"
    devops-link docs update $f.id --file $file --mode overwrite --base-updated-at $upd --tags $tags --dry-run 1> $dry 2>$null
    Write-Output "DRYRUN exit $LASTEXITCODE for $($f.id)"
    $dt = Get-Content $dry -Raw
    Write-Output ($dt.Substring(0, [Math]::Min(1500, $dt.Length)))
    if ($LASTEXITCODE -ne 0 -or $dt -notmatch '"review"' -or $dt -match '"dropped":\s*\[\s*"') { Write-Output "STOP: dry-run not acceptable"; break }
    $first = $false
  }
  $attempt = 0; $ok = $false
  while (-not $ok -and $attempt -lt 3) {
    $attempt++
    $res = Join-Path $fixDir "update-$($f.id).json"
    devops-link docs update $f.id --file $file --mode overwrite --base-updated-at $upd --tags $tags 1> $res 2>$null
    if ($LASTEXITCODE -eq 0) {
      $j = Get-Content $res -Raw | ConvertFrom-Json
      if ($j.ok) { $ok = $true; $done += [pscustomobject]@{ id=$f.id; tags=@($j.tags | ForEach-Object { "$($_.name)=$($_.value)" }); dropped=@($j.images.dropped) }; Write-Output "FIXED $($f.id) tags: $((@($j.tags | ForEach-Object { "$($_.name)=$($_.value)" })) -join ' | ')" }
      else { Write-Output "attempt ${attempt} - not ok for $($f.id)"; Get-Content $res | Select-Object -First 8 }
    } else {
      Write-Output "attempt ${attempt} - exit $LASTEXITCODE for $($f.id)"; Get-Content $res | Select-Object -First 8
      devops-link docs get $f.id 1> $getFile 2>$null; $g = Get-Content $getFile -Raw; $upd = [regex]::Match($g, '"updatedAt":\s*"([^"]+)"').Groups[1].Value
    }
  }
  if (-not $ok) { Write-Output "FAILED $($f.id) after $attempt attempts - stopping"; break }
}
$done | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $out 'tagfix.json')
Write-Output "fixed $($done.Count) of $($fixes.Count)"
