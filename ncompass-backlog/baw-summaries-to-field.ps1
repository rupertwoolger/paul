# One-off (2026-10-27): copy baw-status-summaries.json into Custom.CustomerSummary on each card, only where
# the field is empty. Rev-pinned PATCH as the bot; read back. -DryRun lists what would be written.
param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$pat = $env:DEVOPS_LINK_PAT; if (-not $pat) { $pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User') }
$auth = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat"))
$base = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitems"
$sum = Get-Content (Join-Path $PSScriptRoot 'baw-status-summaries.json') -Raw -Encoding utf8 | ConvertFrom-Json
$written = 0; $kept = 0; $failed = 0
foreach ($p in $sum.PSObject.Properties | Where-Object { $_.Name -match '^\d+$' }) {
  $id = [int]$p.Name; $text = "$($p.Value)".Trim()
  try {
    $w = Invoke-RestMethod -Headers @{ Authorization = $auth } -Uri "$base/$id`?fields=Custom.CustomerSummary&api-version=7.1"
    if ("$($w.fields.'Custom.CustomerSummary')".Trim()) { $kept++; continue }
    if ($DryRun) { "would write $id"; $written++; continue }
    $body = ConvertTo-Json -Depth 3 @(@{ op = 'test'; path = '/rev'; value = $w.rev }, @{ op = 'add'; path = '/fields/Custom.CustomerSummary'; value = $text })
    $null = Invoke-RestMethod -Method Patch -Headers @{ Authorization = $auth } -ContentType 'application/json-patch+json' -Uri "$base/$id`?api-version=7.1" -Body $body
    $back = (Invoke-RestMethod -Headers @{ Authorization = $auth } -Uri "$base/$id`?fields=Custom.CustomerSummary&api-version=7.1").fields.'Custom.CustomerSummary'
    if ("$back".Trim() -ne $text) { throw "read-back differs" }
    $written++
  } catch { $failed++; "FAILED $id : $($_.Exception.Message)" }
}
"written $written, already filled (kept) $kept, failed $failed"
