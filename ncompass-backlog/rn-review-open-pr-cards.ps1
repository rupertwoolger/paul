param([string]$Out = "$PSScriptRoot\triage-tmp\open-pr-cards.json")
# Read-only: cards with an ACTIVE pull request whose Coding Version is blank or the "Next Release After Tested OK"
# placeholder. A PR linked to a task counts for its parent card. Writes [{id, version, prs:[...]}] and an ids file.
$ErrorActionPreference = 'Stop'
$pat = $env:DEVOPS_LINK_PAT; if (-not $pat) { $pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User') }
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type'='application/json' }
$org = "https://findesolutions.visualstudio.com"; $proj = "$org/NCompass%20Advanced%20Retail"
$prs = @((Invoke-RestMethod -Headers $h -Uri "$proj/_apis/git/pullrequests?searchCriteria.status=active&`$top=1000&api-version=7.0").value)
$link = @{}   # work item id -> list of "PR n -> target [repo]"
foreach ($p in $prs) {
  $wis = @((Invoke-RestMethod -Headers $h -Uri "$proj/_apis/git/repositories/$($p.repository.id)/pullRequests/$($p.pullRequestId)/workitems?api-version=7.0").value)
  foreach ($w in $wis) { $k = [int]$w.id; if (-not $link[$k]) { $link[$k] = @() }; $link[$k] += ("PR {0}{1} -> {2} [{3}]" -f $p.pullRequestId, $(if ($p.isDraft) { ' (draft)' } else { '' }), ($p.targetRefName -replace 'refs/heads/', ''), $p.repository.name) }
}
$ids = @($link.Keys)
$items = @(); for ($i = 0; $i -lt $ids.Count; $i += 100) { $c = @($ids[$i..([Math]::Min($i + 99, $ids.Count - 1))]); $items += (Invoke-RestMethod -Headers $h -Method Post -Uri "$proj/_apis/wit/workitemsbatch?api-version=7.0" -Body (@{ ids = $c; fields = @('System.Id','System.WorkItemType','System.State','System.Parent','Custom.CodingVersion') } | ConvertTo-Json)).value }
$byId = @{}; foreach ($x in $items) { $byId[[int]$x.id] = $x }
# fold tasks into their parent cards
$cardPrs = @{}
foreach ($k in $ids) {
  $x = $byId[$k]; if (-not $x) { continue }
  $card = if ($x.fields.'System.WorkItemType' -eq 'Task') { [int]$x.fields.'System.Parent' } else { $k }
  if (-not $card) { continue }
  if (-not $cardPrs[$card]) { $cardPrs[$card] = @() }; $cardPrs[$card] += $link[$k]
}
$cids = @($cardPrs.Keys)
$cards = @(); for ($i = 0; $i -lt $cids.Count; $i += 100) { $c = @($cids[$i..([Math]::Min($i + 99, $cids.Count - 1))]); $cards += (Invoke-RestMethod -Headers $h -Method Post -Uri "$proj/_apis/wit/workitemsbatch?api-version=7.0" -Body (@{ ids = $c; fields = @('System.Id','System.WorkItemType','System.State','Custom.CodingVersion') } | ConvertTo-Json)).value }
$keep = @($cards | Where-Object {
  $v = "$($_.fields.'Custom.CodingVersion')".Trim()
  $_.fields.'System.WorkItemType' -ne 'Task' -and $_.fields.'System.State' -notin 'Done','Removed' -and ($v -eq '' -or $v -eq 'Next Release After Tested OK')
} | ForEach-Object { [pscustomobject]@{ id = [int]$_.id; version = "$($_.fields.'Custom.CodingVersion')"; state = $_.fields.'System.State'; prs = @($cardPrs[[int]$_.id] | Sort-Object -Unique) } } | Sort-Object id)
$keep | ConvertTo-Json -Depth 4 | Out-File $Out -Encoding utf8
($keep.id -join ',') | Out-File ($Out -replace '\.json$', '-ids.txt') -Encoding ascii
Write-Output ("active PRs: {0}; cards behind them: {1}; with no version or the placeholder: {2} (blank {3}, placeholder {4})" -f $prs.Count, $cids.Count, $keep.Count, @($keep | Where-Object { -not $_.version }).Count, @($keep | Where-Object { $_.version }).Count)
