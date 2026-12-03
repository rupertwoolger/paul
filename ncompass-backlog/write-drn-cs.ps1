param(
  [Parameter(Mandatory)][int]$Id,
  [Parameter(Mandatory)][string]$Notes   # the card's notes folder (draft-release-notes.md, customer-summary.txt)
)
# Writes Draft Release Notes (markdown) and Customer Summary on a first delivery - only into EMPTY fields, pinned to the
# revision read, so a person's text is never overwritten. Reports what it skipped.
$ErrorActionPreference = 'Stop'
if ($Id -lt 1000) { throw "refusing id '$Id'" }
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }
$u = "https://findesolutions.visualstudio.com/_apis/wit/workitems/$Id`?api-version=7.1"
$wi = Invoke-RestMethod $u -Headers $h
$drn = (Get-Content "$Notes\draft-release-notes.md" -Raw).Trim()
$cs = (Get-Content "$Notes\customer-summary.txt" -Raw).Trim()
if ($cs.Length -gt 255) { throw "customer summary is $($cs.Length) chars (max 255)" }
if ("$drn $cs" -match '(?i)claude') { throw 'text mentions Claude' }
$ops = @(@{ op = 'test'; path = '/rev'; value = $wi.rev })
if ([string]::IsNullOrWhiteSpace($wi.fields.'Custom.DraftReleaseNotes')) {
  $ops += @{ op = 'add'; path = '/fields/Custom.DraftReleaseNotes'; value = $drn }
  $ops += @{ op = 'add'; path = '/multilineFieldsFormat/Custom.DraftReleaseNotes'; value = 'Markdown' }
} else { 'DRN skipped: field already has text' }
if ([string]::IsNullOrWhiteSpace($wi.fields.'Custom.CustomerSummary')) {
  $ops += @{ op = 'add'; path = '/fields/Custom.CustomerSummary'; value = $cs }
} else { 'Customer Summary skipped: field already has text' }
if ($ops.Count -gt 1) {
  $r = Invoke-RestMethod -Method Patch $u -Headers $h -ContentType 'application/json-patch+json' -Body (ConvertTo-Json -Depth 5 -InputObject $ops)
  "$Id rev $($r.rev): wrote $(($ops.Count - 1)) op(s)"
} else { "$Id nothing to write" }
