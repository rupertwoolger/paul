<#
  sprint-tag-seed.ps1 - add the "Sprint" tag to every open Dalzells, BAW, Reliant and Allens card (card 25144, Rupert 1 Dec 2026).

  Dry run by default: lists what it would tag. Add -Apply to write.
    pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\runway-order-tools\sprint-tag-seed.ps1
    pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\runway-order-tools\sprint-tag-seed.ps1 -Apply

  A card counts when it is a PBI or Bug, not Done or Removed, and either carries one of the customer tags
  (Dalzells, Dalzell, BAW, Reliant, ReliantSprint, Allens - whole tags, any case) or its title names the customer
  (starts with it, or has it in brackets or after a slash, e.g. "[BAW] ...", "(Allens)", "Knees/Reliant").
  Every other tag is kept. Writes as the Copilot Coding bot (DEVOPS_LINK_PAT), each guarded on the card's revision.
#>
param(
  [switch]$Apply,
  [string[]]$Customers = @('Dalzells', 'BAW', 'Reliant', 'Allens'),
  [int[]]$Exclude = @()
)

$ErrorActionPreference = 'Stop'
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
if (-not $pat) { throw 'DEVOPS_LINK_PAT is not set for this user.' }

$auth = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }
$api = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit'

# Tag spellings and title words per customer
$tagNames = @{
  Dalzells = @('dalzells', 'dalzell')
  BAW      = @('baw')
  Reliant  = @('reliant', 'reliantsprint')
  Allens   = @('allens')
}
$titleWords = @{
  Dalzells = 'dalzells?'
  BAW      = 'baw'
  Reliant  = 'reliant'
  Allens   = 'allens'
}

$or = ($Customers | ForEach-Object {
    $c = $_
    @($tagNames[$c] | ForEach-Object { "[System.Tags] contains '$_'" }) + @("[System.Title] contains '$($titleWords[$c] -replace '[^a-z]', '')'")
  }) -join ' or '
$wiql = "select [System.Id] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.WorkItemType] in ('Product Backlog Item', 'Bug') and [System.State] not in ('Done', 'Removed') and ($or)"

$found = Invoke-RestMethod -Method Post -Headers $auth -ContentType 'application/json' -Uri "$api/wiql?api-version=7.1" -Body (@{ query = $wiql } | ConvertTo-Json)
$ids = @($found.workItems.id | Where-Object { $Exclude -notcontains $_ })

$cards = @()
for ($i = 0; $i -lt $ids.Count; $i += 200) {
  $chunk = $ids[$i..([Math]::Min($i + 199, $ids.Count - 1))]
  $body = @{ ids = $chunk; fields = @('System.Title', 'System.Tags', 'System.State', 'System.Rev') } | ConvertTo-Json
  $cards += (Invoke-RestMethod -Method Post -Headers $auth -ContentType 'application/json' -Uri "$api/workitemsbatch?api-version=7.1" -Body $body).value
}

function Get-Customer($card) {
  $tags = @(([string]$card.fields.'System.Tags') -split ';' | ForEach-Object { $_.Trim().ToLower() } | Where-Object { $_ })
  $title = [string]$card.fields.'System.Title'

  foreach ($c in $Customers) {
    if (@($tagNames[$c] | Where-Object { $tags -contains $_ }).Count) { return $c }
    if ($title -match "(?i)(^\s*|[\[\(/]\s*)$($titleWords[$c])\b") { return $c }
  }

  return $null
}

$plan = foreach ($card in $cards) {
  $customer = Get-Customer $card
  $tags = @(([string]$card.fields.'System.Tags') -split ';' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  $hasSprint = @($tags | Where-Object { $_ -ieq 'Sprint' }).Count -gt 0

  [pscustomobject]@{
    Id        = $card.id
    Customer  = $customer
    HasSprint = $hasSprint
    Tags      = $tags
    Title     = [string]$card.fields.'System.Title'
  }
}

$toTag = @($plan | Where-Object { $_.Customer -and -not $_.HasSprint })
$already = @($plan | Where-Object { $_.Customer -and $_.HasSprint })
$skipped = @($plan | Where-Object { -not $_.Customer })

Write-Host ("Open cards matched: {0}; to tag: {1}; already tagged: {2}; matched by the search but not a customer card (left alone): {3}" -f $plan.Count, $toTag.Count, $already.Count, $skipped.Count)
$toTag | Group-Object Customer | ForEach-Object { Write-Host ("  {0}: {1}" -f $_.Name, $_.Count) }
$toTag | Sort-Object Customer, Id | ForEach-Object { Write-Host ("  {0,-8} {1,6}  {2}" -f $_.Customer, $_.Id, $_.Title) }
if ($skipped.Count) {
  Write-Host 'Left alone (the search matched a word, but the tags/title rule did not):'
  $skipped | ForEach-Object { Write-Host ("  {0,6}  {1}" -f $_.Id, $_.Title) }
}

if (-not $Apply) {
  Write-Host 'Dry run - nothing written. Add -Apply to tag these cards.'
  return
}

$ok = 0
$failed = @()
foreach ($p in $toTag) {
  $done = $false

  for ($attempt = 1; $attempt -le 2 -and -not $done; $attempt++) {
    $card = Invoke-RestMethod -Headers $auth -Uri "$api/workitems/$($p.Id)?fields=System.Tags,System.Rev&api-version=7.1"
    $tags = @(([string]$card.fields.'System.Tags') -split ';' | ForEach-Object { $_.Trim() } | Where-Object { $_ })

    if (@($tags | Where-Object { $_ -ieq 'Sprint' }).Count) { $done = $true; continue }

    $newTags = (@($tags) + 'Sprint') -join '; '
    $patch = ConvertTo-Json -InputObject @(
      @{ op = 'test'; path = '/rev'; value = $card.fields.'System.Rev' },
      @{ op = 'replace'; path = '/fields/System.Tags'; value = $newTags }
    )

    try {
      Invoke-RestMethod -Method Patch -Headers $auth -ContentType 'application/json-patch+json' -Uri "$api/workitems/$($p.Id)?api-version=7.1" -Body $patch | Out-Null
      $done = $true
    } catch {
      if ($attempt -eq 2) { $failed += $p.Id }
    }
  }

  if ($done) { $ok++ }
}

Write-Host ("SPRINT TAG (card 25144): tagged {0}, failed {1}{2}" -f $ok, $failed.Count, $(if ($failed.Count) { ' - ' + ($failed -join ', ') } else { '' }))
