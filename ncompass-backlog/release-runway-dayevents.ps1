# What actually happened on one working day, for the plan-vs-actual review:
# tasks closed, tasks raised (send-backs), cards closed, PRs completed. Writes day-events.json beside
# this script. Usage: dayevents.ps1 -Day 2026-09-30   (the date of the plan being reviewed)
param([Parameter(Mandatory = $true)][string]$Day)
$rrCfg = if (Test-Path "$PSScriptRoot\release-runway-config.ps1") { "$PSScriptRoot\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
. $rrCfg
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type' = 'application/json' }
$org = "https://findesolutions.visualstudio.com"
$wit = "$org/NCompass%20Advanced%20Retail/_apis/wit"
$next = ([datetime]::ParseExact($Day, 'yyyy-MM-dd', $null)).AddDays(1).ToString('yyyy-MM-dd')
# ADO returns UTC; the team works in UK time, so an event's day is its UK day (BST or GMT, from the time zone rules - 26 Oct 2026)
$ukTz = [TimeZoneInfo]::FindSystemTimeZoneById('GMT Standard Time')
function Bst($v) { if (-not $v) { return $null }; [TimeZoneInfo]::ConvertTimeFromUtc(([datetime]$v).ToUniversalTime(), $ukTz).ToString('yyyy-MM-ddTHH:mm') }

function Wiql($q) { @((Invoke-RestMethod -Headers $h -Method Post -Uri "$wit/wiql?api-version=7.0" -Body (@{ query = $q } | ConvertTo-Json)).workItems.id) }
function Batch($ids, $fields) {
  $out = @()
  for ($i = 0; $i -lt $ids.Count; $i += 100) {
    $b = @{ ids = @($ids[$i..([Math]::Min($i + 99, $ids.Count - 1))]); fields = $fields } | ConvertTo-Json -Depth 4
    $out += (Invoke-RestMethod -Headers $h -Method Post -Uri "$wit/workitemsbatch?api-version=7.0" -Body $b).value
  }
  $out
}
# NB PowerShell names are case-insensitive: $f in the loops below would clobber a list called $F
$name = { param($p) if ($p) { $p.displayName } else { '' } }
$wantFields = @('System.Id','System.WorkItemType','System.Title','System.State','System.Parent','System.AssignedTo','Microsoft.VSTS.Common.ClosedBy','Microsoft.VSTS.Common.ClosedDate','System.CreatedBy','System.CreatedDate')

# a day either side, then keep what falls on the BST day
$closedIds = Wiql "SELECT [System.Id] FROM WorkItems WHERE [Microsoft.VSTS.Common.ClosedDate] >= '$(([datetime]$Day).AddDays(-1).ToString('yyyy-MM-dd'))' AND [Microsoft.VSTS.Common.ClosedDate] < '$(([datetime]$next).AddDays(1).ToString('yyyy-MM-dd'))' AND [System.State] = 'Done'"
$createdIds = Wiql "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Task' AND [System.CreatedDate] >= '$(([datetime]$Day).AddDays(-1).ToString('yyyy-MM-dd'))' AND [System.CreatedDate] < '$(([datetime]$next).AddDays(1).ToString('yyyy-MM-dd'))'"

$closed = foreach ($v in (Batch $closedIds $wantFields)) { $f = $v.fields; $at = Bst $f.'Microsoft.VSTS.Common.ClosedDate'
  if ($at -and $at.StartsWith($Day)) { [pscustomobject]@{ id = $v.id; type = $f.'System.WorkItemType'; title = $f.'System.Title'; parent = $f.'System.Parent'; assigned = (& $name $f.'System.AssignedTo'); by = (& $name $f.'Microsoft.VSTS.Common.ClosedBy'); at = $at } } }
$created = foreach ($v in (Batch $createdIds $wantFields)) { $f = $v.fields; $at = Bst $f.'System.CreatedDate'
  if ($at -and $at.StartsWith($Day)) { [pscustomobject]@{ id = $v.id; title = $f.'System.Title'; parent = $f.'System.Parent'; state = $f.'System.State'; assigned = (& $name $f.'System.AssignedTo'); by = (& $name $f.'System.CreatedBy'); at = $at } } }

# items removed that day: planned work withdrawn rather than done or missed (2 Oct: Joe removed 21582
# and its tasks, moving the work to a new card, 21820). A task closed on a LATER day is not this.
$removedIds = @(Wiql "SELECT [System.Id] FROM WorkItems WHERE [System.State] = 'Removed' AND [Microsoft.VSTS.Common.StateChangeDate] >= '$(([datetime]$Day).AddDays(-1).ToString('yyyy-MM-dd'))' AND [Microsoft.VSTS.Common.StateChangeDate] < '$(([datetime]$next).AddDays(1).ToString('yyyy-MM-dd'))'" | Where-Object { $_ })
$removed = foreach ($v in (Batch $removedIds @('System.Id','System.WorkItemType','System.Title','System.Parent','System.AssignedTo','System.ChangedBy','Microsoft.VSTS.Common.StateChangeDate'))) { $f = $v.fields; $at = Bst $f.'Microsoft.VSTS.Common.StateChangeDate'
  if ($at -and $at.StartsWith($Day)) { [pscustomobject]@{ id = $v.id; type = $f.'System.WorkItemType'; title = $f.'System.Title'; parent = $f.'System.Parent'; assigned = (& $name $f.'System.AssignedTo'); by = (& $name $f.'System.ChangedBy'); at = $at } } }

$prs = @()
foreach ($repo in @(@{ p = 'NCompass%20Advanced%20Retail'; r = '8c8a7ee4-94fc-445f-83ad-a7a6bab23930'; tag = 'NCompass' }, @{ p = 'Magento%20Sync%20Tool'; r = 'Magento%20Sync%20Tool'; tag = 'Sync Tool' })) {
  $list = (Invoke-RestMethod -Headers $h -Uri "$org/$($repo.p)/_apis/git/repositories/$($repo.r)/pullrequests?searchCriteria.status=completed&`$top=100&api-version=7.0").value
  foreach ($p in $list) { $at = Bst $p.closedDate
    if ($at -and $at.StartsWith($Day)) {
      $wi = try { ((Invoke-RestMethod -Headers $h -Uri "$org/$($repo.p)/_apis/git/repositories/$($repo.r)/pullrequests/$($p.pullRequestId)/workitems?api-version=7.0").value | ForEach-Object { $_.id }) -join ',' } catch { '' }
      # the list omits closedBy (every PR read "by  at" on 5 Oct); the single-PR read carries it
      $by = $p.closedBy.displayName
      if (-not $by) { try { $by = (Invoke-RestMethod -Headers $h -Uri "$org/$($repo.p)/_apis/git/repositories/$($repo.r)/pullrequests/$($p.pullRequestId)?api-version=7.0").closedBy.displayName } catch { } }
      $prs += [pscustomobject]@{ id = $p.pullRequestId; repo = $repo.tag; title = $p.title; tgt = ($p.targetRefName -replace 'refs/heads/',''); by = $by; author = $p.createdBy.displayName; at = $at; wi = $wi }
    } }
}

# Test then merge (5 Oct): for every PR completed that day, the state of its cards' Merge and Test
# tasks, so the review can tell a merge made through the chain (Merge task closed) from one made outside
# it (no Merge task, or still open), and a merge made before the test passed (Test task still open).
$prCards = @($prs | ForEach-Object { $_.wi -split ',' } | Where-Object { $_ } | Sort-Object -Unique)
if ($prCards.Count) {
  $chainIds = @(Wiql "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Task' AND [System.Parent] IN ($($prCards -join ',')) AND ([System.Title] CONTAINS 'Merge' OR [System.Title] CONTAINS 'Test')" | Where-Object { $_ })
  $chain = foreach ($v in (Batch $chainIds @('System.Id','System.Title','System.State','System.Parent','System.AssignedTo','Microsoft.VSTS.Common.ClosedDate'))) { $f = $v.fields; $title = [string]$f.'System.Title'
    $kind = if ($title -match '^M[ae]rge (after testing|and (build|compile)|(open )?pull request)') { 'merge' } elseif ($title -match '^Test\b') { 'test' } else { $null }
    if ($kind) { [pscustomobject]@{ id = $v.id; kind = $kind; parent = $f.'System.Parent'; state = $f.'System.State'; assigned = (& $name $f.'System.AssignedTo'); closedAt = (Bst $f.'Microsoft.VSTS.Common.ClosedDate') } } }
  foreach ($p in $prs) { $ids = @($p.wi -split ',' | Where-Object { $_ } | ForEach-Object { [int]$_ }); $p | Add-Member -NotePropertyName chain -NotePropertyValue @($chain | Where-Object { $ids -contains $_.parent }) -Force }
}

# release-train merges that day (git, not the board): who merged which release into which
$gitExe = "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
& $gitExe -C C:\Work\nc-agent fetch origin --quiet 2>$null
$git = @()
# Only a merge INTO a later release branch that names a LOWER release is a train step. "Merge branch
# 'releases/1118' of https://... into releases/1118" is someone syncing their local 1118 — it counted as
# the merge-up on the first 30 Sep run and credited an item that had not been done. The train is every
# live release branch but the oldest (config), so a new branch joins it without an edit here.
foreach ($b in @($RR.branches | Select-Object -Skip 1)) {
  $target = [int]($b -replace '\D', '')
  $lines = & $gitExe -C C:\Work\nc-agent log --first-parent --merges --since="$Day 00:00:00 +0100" --until="$next 00:00:00 +0100" --format='%h|%an|%ci|%s' "origin/$b" 2>$null
  foreach ($l in @($lines)) {
    $p = $l -split '\|', 4
    if ($p.Count -ne 4) { continue }
    $source = [regex]::Matches($p[3], '\b11\d\d\b') | ForEach-Object { [int]$_.Value } | Where-Object { $_ -lt $target } | Select-Object -First 1
    if ($source) { $git += [pscustomobject]@{ branch = $b; from = "releases/$source"; sha = $p[0]; by = $p[1]; at = ([datetime]$p[2]).ToString('yyyy-MM-ddTHH:mm'); subject = $p[3] } }
  }
}

# estimates for every card the day touched, so off-plan work can be sized like planned work
$cards = @(@($closed | ForEach-Object { if ($_.type -eq 'Task') { $_.parent } else { $_.id } }) + @($created | ForEach-Object { $_.parent }) | Where-Object { $_ } | Sort-Object -Unique)
$est = @{}
foreach ($v in (Batch $cards @('System.Id','Custom.EstimatedTestMins','Custom.EstimatedCodeReviewMins'))) {
  $est[[string]$v.id] = @{ test = $v.fields.'Custom.EstimatedTestMins'; cr = $v.fields.'Custom.EstimatedCodeReviewMins' }
}

[pscustomobject]@{ day = $Day; gathered = (Get-Date).ToString('yyyy-MM-ddTHH:mm'); closed = @($closed); created = @($created); removed = @($removed); prs = @($prs); git = @($git); est = $est } |
  ConvertTo-Json -Depth 6 | Out-File (Join-Path $PSScriptRoot 'day-events.json') -Encoding utf8
"day-events.json: {0} closed, {1} raised, {2} removed, {3} PRs completed, {4} train merges on {5}" -f @($closed).Count, @($created).Count, @($removed).Count, $prs.Count, $git.Count, $Day
