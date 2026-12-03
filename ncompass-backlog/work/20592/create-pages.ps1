$ErrorActionPreference = 'Continue'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$env:BOOKSTACK_TOKEN_ID=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_ID','User')
$env:BOOKSTACK_TOKEN_SECRET=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_SECRET','User')
Set-Location C:\Work\nc-agent
$out = "C:\Users\RupertWoolger\.claude\ncompass-backlog\work\20592"
$chapter = 1144

$pages = @(
  @{ file='01-product-enquiry.html'; name='Product Enquiry'; covers=@('modProduct_Enquiry') },
  @{ file='02-stock-availability.html'; name='Stock Availability'; covers=@('modProduct_StockAvailability') },
  @{ file='03-transferring-stock.html'; name='Transfer Stock (Within Branch and Between Branches)'; covers=@('modProduct_TransferWithinBranch','modProduct_TransferBetweenBranches') },
  @{ file='04-label-stack.html'; name='View/Print Label Stack'; covers=@('modProduct_ViewPrintLabelStack') },
  @{ file='05-groupings.html'; name='Groupings'; covers=@('modProduct_Groupings') },
  @{ file='06-product-balances.html'; name='Product Balances (Item Balances and Balance)'; covers=@('modProduct_ItemBalances','modProduct_Balance') },
  @{ file='07-item-history.html'; name='Item History'; covers=@('modProduct_ItemHistory') },
  @{ file='08-supplier-stock-levels.html'; name='Supplier Stock Level Data Management'; covers=@('modProduct_StockSupplierLevelDataManagement') },
  @{ file='09-transfer-enquiry.html'; name='Transfer Enquiry / Transfer Goods In'; covers=@('modProduct_TransferEnquiryTransferGoodsIn') },
  @{ file='10-transfer-overview.html'; name='Transfer Overview'; covers=@('modProduct_TransferOverview') },
  @{ file='11-return-to-supplier-disposal.html'; name='Return to Supplier and Disposal'; covers=@('modProduct_ReturnToSupplier','modProduct_Disposal') },
  @{ file='12-package-claimback-settlements.html'; name='Supplier Package Claimback Settlements'; covers=@('modProduct_SupplierPackageClaimbackSettlements') },
  @{ file='13-supplier-returns-settlements.html'; name='Supplier Returns - Settlements'; covers=@('modProduct_SupplierReturnsSettlements') },
  @{ file='14-edit-item.html'; name='Edit Item'; covers=@('modProduct_EditItem') },
  @{ file='15-stock-management-anywhere.html'; name='Stock management (NCompass Anywhere)'; covers=@('modApps_StockManagement') },
  @{ file='16-add-new-kit.html'; name='Add New Kit To Stock'; covers=@('modProduct_KitProducts_AddNewKitToStock') },
  @{ file='17-bulk-add-kit.html'; name='Bulk Add Kit To Stock'; covers=@('modProduct_KitProducts_BulkAddKitToStock') },
  @{ file='18-new-product.html'; name='New Product (fully-tracked, count-only and non-controlled)'; covers=@('modProduct_NewProduct_NewFullTrackedProduct','modProduct_NewProduct_NewCountOnlyProduct','modProduct_NewProduct_NewNonControlledProduct') },
  @{ file='19-lists-enquiry.html'; name='Lists Enquiry'; covers=@('modProduct_Lists_Enquiry') },
  @{ file='20-create-list.html'; name='Create List'; covers=@('modProduct_Lists_Create') },
  @{ file='21-product-prompts.html'; name='Product Prompts (Edit/Delete Product Prompts)'; covers=@('modProducts_EditDeleteLIPrompts') }
)

$results = @()
$first = $true
foreach ($p in $pages) {
  $file = Join-Path "$out\pages" $p.file
  $tags = (($p.covers | ForEach-Object { "guide-covers=$_" }) + 'review=1y') -join ','
  if ($first) {
    $dry = Join-Path $out ("create-dryrun-" + $p.file + ".json")
    devops-link docs create --name $p.name --chapter $chapter --file $file --tags $tags --dry-run 1> $dry 2>$null
    Write-Output "DRYRUN exit $LASTEXITCODE for $($p.name)"
    Get-Content $dry | Select-Object -First 40
    if ($LASTEXITCODE -ne 0) { Write-Output "STOP: dry-run failed"; break }
    $first = $false
  }
  $attempt = 0; $ok = $false
  while (-not $ok -and $attempt -lt 3) {
    $attempt++
    $resFile = Join-Path $out ("create-" + $p.file + ".json")
    devops-link docs create --name $p.name --chapter $chapter --file $file --tags $tags 1> $resFile 2>$null
    $code = $LASTEXITCODE
    if ($code -eq 0) {
      $j = Get-Content $resFile -Raw | ConvertFrom-Json
      if ($j.ok -and $j.id) {
        $ok = $true
        $results += [pscustomobject]@{ id=$j.id; name=$p.name; url=$j.url; tags=@($j.tags | ForEach-Object { "$($_.name)=$($_.value)" }); guideCovers=$p.covers; action='created' }
        Write-Output "CREATED $($j.id) $($p.name) -> $($j.url)"
      } else { Write-Output "attempt ${attempt} - no ok/id in output for $($p.name)"; Get-Content $resFile | Select-Object -First 10 }
    } else { Write-Output "attempt ${attempt} - exit $code for $($p.name)"; Get-Content $resFile | Select-Object -First 10 }
  }
  if (-not $ok) { Write-Output "FAILED after $attempt attempts: $($p.name) - stopping"; break }
}
@{ chapterId=$chapter; pages=$results } | ConvertTo-Json -Depth 5 | Set-Content (Join-Path $out 'pages.json')
Write-Output "pages.json written with $($results.Count) pages"
