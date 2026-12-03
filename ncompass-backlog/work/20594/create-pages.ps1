param([switch]$DryRunOnly)
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$env:BOOKSTACK_TOKEN_ID=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_ID','User')
$env:BOOKSTACK_TOKEN_SECRET=[Environment]::GetEnvironmentVariable('BOOKSTACK_TOKEN_SECRET','User')
Set-Location C:\Work\nc-agent
$out = "C:\Users\RupertWoolger\.claude\ncompass-backlog\work\20594"
$chapterId = 1181
$bugs = Get-Content (Join-Path $out "bugs-result.json") -Raw | ConvertFrom-Json
$finalDir = Join-Path $out "pages-final"
New-Item -ItemType Directory -Force $finalDir | Out-Null

$pages = @(
  @{ file="p01-digital-ticket-enquiry.html"; name="Digital Ticket Enquiry"; covers=@("modProduct_PriceTicketing_DigitalTicketEnquiry") },
  @{ file="p02-link-digital-ticket.html"; name="Link Digital Ticket"; covers=@("modProduct_PriceTicketing_LinkDigitalTicket") },
  @{ file="p03-view-print-ticket-stack.html"; name="View Print Ticket Stack (Print/Update Tickets)"; covers=@("modProduct_PriceTicketing_ViewPrintTicketStack") },
  @{ file="p04-ticket-designer.html"; name="Ticket Designer"; covers=@("modProduct_PriceTicketing_TicketDesigner") },
  @{ file="p05-price-changes.html"; name="Price Changes and Price Changes for Display Stock"; covers=@("modProduct_ProductPricing_PriceChanges","modProduct_ProductPricing_PriceChangesStock") },
  @{ file="p06-automatic-product-feeds.html"; name="Automatic Product Feeds"; covers=@("modProduct_ProductPricing_AutomaticProductFeeds") },
  @{ file="p07-automatic-sale-pricing.html"; name="Automatic Sale Pricing (Prepare Automatic Sale Prices)"; covers=@("modProduct_ProductPricing_AutomaticSalePricing") },
  @{ file="p08-pricing-review.html"; name="Pricing Review (Auto Pricing Preview)"; covers=@("modProduct_ProductPricing_PricingReview") },
  @{ file="p09-automatic-pricing-rules.html"; name="Automatic Pricing Rules (Price Rule Enquiry and Manage Price Rule)"; covers=@("modProduct_ProductPricing_AutomaticPricingRules") },
  @{ file="p10-competitor-data-import.html"; name="Competitor Data Import"; covers=@("modProduct_ProductPricing_CompetitorDataImport") },
  @{ file="p11-cost-prices.html"; name="Cost Prices (Product Cost Prices and Margin Support)"; covers=@("modProduct_ProductPricing_CostPrices") },
  @{ file="p12-import-from-spreadsheet.html"; name="Import From Spreadsheet"; covers=@("modProduct_ProductPricing_ImportFromSpreadsheet") },
  @{ file="p13-margin-support-enquiry.html"; name="Margin Support Enquiry"; covers=@("modProduct_ProductPricing_MarginSupportEnquiry") },
  @{ file="p14-margin-support-maintenance.html"; name="Margin Support Maintenance"; covers=@("modProduct_ProductPricing_MarginSupportMaintenance") },
  @{ file="p15-retail-prices.html"; name="Retail Prices (Product Retail Pricing)"; covers=@("modProduct_ProductPricing_RetailPrices") },
  @{ file="p16-margin-calculator.html"; name="Margin Calculator"; covers=@("modProduct_ProductPricing_MarginCalculator") },
  @{ file="p17-competitor-pricing.html"; name="Competitor Pricing (Price Comparison History)"; covers=@("modProduct_ProductPricing_CompetitorPricing") }
)

$resultsPath = Join-Path $out "pages-result.json"
$results = @()
if (Test-Path $resultsPath) { $results = @(Get-Content $resultsPath -Raw | ConvertFrom-Json) }

$first = $true
foreach ($p in $pages) {
    if ($results | Where-Object { $_.file -eq $p.file -and $_.id }) { continue }
    $src = Join-Path (Join-Path $out "pages") $p.file
    $html = Get-Content $src -Raw -Encoding UTF8
    foreach ($b in $bugs) { $html = $html.Replace("{{" + $b.key + "}}", [string]$b.id) }
    if ($html -match "\{\{B\d\d\}\}") { Write-Host "UNRESOLVED placeholder in $($p.file)"; break }
    $dst = Join-Path $finalDir $p.file
    [IO.File]::WriteAllText($dst, $html, [Text.UTF8Encoding]::new($false))
    $tags = (@($p.covers | ForEach-Object { "guide-covers=$_" }) + @("review=1y")) -join ","
    $cli = @("docs","create","--name",$p.name,"--chapter","$chapterId","--file",$dst,"--tags",$tags)
    if ($first) {
        Write-Host "== DRY RUN $($p.file)"
        $dry = & devops-link @cli --dry-run 2>$null | Out-String
        Write-Host $dry
        $first = $false
        if ($DryRunOnly) { break }
    }
    $ok = $false
    for ($i = 0; $i -lt 3 -and -not $ok; $i++) {
        $o = & devops-link @cli 2>$null | Out-String
        if ($LASTEXITCODE -eq 0 -and $o) {
            try { $j = $o | ConvertFrom-Json } catch { $j = $null }
            if ($j -and $j.id) {
                $ok = $true
                $results += [pscustomobject]@{ file=$p.file; id=$j.id; name=$p.name; url=$j.url; tags=$j.tags; guideCovers=$p.covers; action="created" }
                $results | ConvertTo-Json -Depth 6 | Set-Content $resultsPath -Encoding UTF8
                Write-Host "== CREATED $($j.id) $($p.name) tags=$(($j.tags | ForEach-Object { $_.name + '=' + $_.value }) -join ',')"
            }
        }
        if (-not $ok) { Write-Host "  attempt $($i+1) failed: $($o.Substring(0,[Math]::Min(300,$o.Length)))" }
    }
    if (-not $ok) { Write-Host "FAILED $($p.file) - stopping"; break }
}
Write-Host "== DONE $($results.Count) pages"
