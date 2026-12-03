<#
.SYNOPSIS
  Bulk-approve Rupert's release notes: copy each card's Draft Release Notes into Release Notes
  Content (the final field the release merge uses) and close the "Update release notes" task.

.EXAMPLE
  .\approve-release-notes.ps1                       # list 11.18's open release-notes tasks with each draft
  .\approve-release-notes.ps1 -All -DryRun          # show what approving everything would write
  .\approve-release-notes.ps1 -All                  # approve every listed card that has a draft
  .\approve-release-notes.ps1 -Ids 21799,22411      # approve just these cards
  .\approve-release-notes.ps1 -Version 11.19        # another release
  .\approve-release-notes.ps1 -Ids 15417 -WithoutTask   # a card with no release-notes task (e.g. a Done
                                                    # card whose draft was never reviewed): Content only
  .\approve-release-notes.ps1 -Ids 20100 -InternalOnly   # internal only: Content left blank, task closed
  .\approve-release-notes.ps1 -Ids 21799 -MarkdownDir <dir>   # write <dir>\<card>.md (edited on the
                                                    # review page) instead of the draft

.NOTES
  - A card whose Release Notes Content is already filled in keeps it (your edit wins); its task is
    still closed. A card with no draft is skipped and its task left open - write that one by hand.
  - Approve a card after editing its draft: edit Release Notes Content on the card yourself, then
    run this for it - the existing Content is kept and only the task is closed.
  - Writes go through devops-link (the Copilot Coding PAT), so the revisions show as the bot.
  - Only the task is closed; the card's own state is left alone (other tasks may still be open).
#>
param(
  [string]$Version = '11.18',
  [int[]]$Ids,
  [switch]$All,
  [switch]$DryRun,
  [string]$MarkdownDir,
  [switch]$WithoutTask,
  [switch]$InternalOnly,
  [switch]$AnyVersion,   # match your release-notes tasks on any Coding Version (with -Ids)
  [string]$Assignee = 'rhw@findesolutions.com'
)
$ErrorActionPreference = 'Stop'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
if (-not $env:DEVOPS_LINK_PAT) { $env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User') }
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$env:DEVOPS_LINK_PAT")); 'Content-Type'='application/json' }
$base = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit"
$work = Join-Path $PSScriptRoot "triage-tmp\approve-rn"
New-Item -ItemType Directory -Force $work | Out-Null

function Batch($ids, $fields) {
  $all = @()
  for ($i = 0; $i -lt $ids.Count; $i += 100) {
    $chunk = @($ids[$i..([Math]::Min($i + 99, $ids.Count - 1))])
    $all += (Invoke-RestMethod -Headers $h -Method Post -Uri "$base/workitemsbatch?api-version=7.0" -Body (@{ ids = $chunk; fields = $fields } | ConvertTo-Json -Depth 4)).value
  }
  $all
}

# 1. Open "Update release notes" tasks assigned to you, joined to cards on the version.
$wiql = "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.WorkItemType] = 'Task' " +
        "AND [System.Title] CONTAINS 'Update release notes' AND [System.AssignedTo] = '$Assignee' AND [System.State] NOT IN ('Done','Removed')"
$taskIds = @((Invoke-RestMethod -Headers $h -Method Post -Uri "$base/wiql?api-version=7.0" -Body (@{ query = $wiql } | ConvertTo-Json)).workItems.id)
$tasks = if ($taskIds.Count) { Batch $taskIds @('System.Id','System.Title','System.State','System.Parent') } else { @() }
$parentIds = @(@($tasks | ForEach-Object { $_.fields.'System.Parent' }) + $(if ($WithoutTask) { @($Ids) } else { @() }) | Where-Object { $_ } | Sort-Object -Unique)
$cards = @{}; if ($parentIds.Count) { foreach ($c in (Batch $parentIds @('System.Id','System.Title','System.State','Custom.CodingVersion'))) { $cards[[int]$c.id] = $c } }
$queue = @($tasks | Where-Object { $p = [int]$_.fields.'System.Parent'; $cards.ContainsKey($p) -and ($AnyVersion -or "$($cards[$p].fields.'Custom.CodingVersion')" -eq $Version) } |
  ForEach-Object { [pscustomobject]@{ card = [int]$_.fields.'System.Parent'; task = [int]$_.id; taskState = $_.fields.'System.State'; cardState = $cards[[int]$_.fields.'System.Parent'].fields.'System.State' } } |
  Sort-Object card)
# -WithoutTask: named cards with no open release-notes task of yours get their Content written; nothing is closed.
if ($WithoutTask -and $Ids) {
  $queue = @($queue) + @($Ids | Where-Object { $_ -notin $queue.card -and $cards.ContainsKey([int]$_) } |
    ForEach-Object { [pscustomobject]@{ card = [int]$_; task = 0; taskState = ''; cardState = $cards[[int]$_].fields.'System.State' } })
}
if ($queue.Count -eq 0) { Write-Output "No open release-notes tasks for $Assignee on $Version."; return }

# 2. Drafts, converted to the Markdown that would be written.
$json = & node (Join-Path $PSScriptRoot 'approve-release-notes.js') $work @($queue.card | Sort-Object -Unique)
if ($LASTEXITCODE -ne 0) { throw "Draft fetch failed." }
$notes = @{}; foreach ($n in ($json | ConvertFrom-Json)) { $notes[[int]$n.id] = $n }
# Wording approved on the review page (one <card>.md per card) replaces the draft.
if ($MarkdownDir) {
  foreach ($k in @($notes.Keys)) {
    $f = Join-Path $MarkdownDir "$k.md"
    if (Test-Path $f) { $notes[$k] | Add-Member -NotePropertyName fromPage -NotePropertyValue $true -Force; $notes[$k].file = $f; $notes[$k].hasDraft = $true; $notes[$k].markdown = (Get-Content $f -Raw -Encoding utf8).Trim() }
  }
}

$listOnly = -not $All -and -not $Ids
if ($Ids) {
  $unknown = @($Ids | Where-Object { $_ -notin $queue.card })
  if ($unknown) { Write-Warning ("Not in the $Version queue (no open release-notes task of yours; add -WithoutTask to write Content only): " + ($unknown -join ', ')) }
}
$selected = if ($All -or $listOnly) { $queue } else { @($queue | Where-Object { $_.card -in $Ids }) }

$results = @()
foreach ($q in $selected) {
  $n = $notes[$q.card]
  $line = "#{0}  {1}   (task {2}, card {3})" -f $q.card, $n.title, $q.task, $q.cardState
  if ($listOnly) {
    Write-Output ""; Write-Output ("=" * 100); Write-Output $line
    if ($n.hasContent) { Write-Output "  Release Notes Content already set - approving keeps it and closes the task." }
    elseif (-not $n.hasDraft) { Write-Output "  NO DRAFT - write this one by hand." }
    else { Write-Output "-- would be written to Release Notes Content:"; Write-Output $n.markdown }
    continue
  }

  if ($InternalOnly) {
    # Internal only: Release Notes Content stays blank (the release notes document leaves the card out); just close the task.
    if (-not $q.task) { $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = 'internal only, nothing to do' }; continue }
    if ($DryRun) { $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = 'dry run: internal only, task -> Done' }; continue }
    $o = & devops-link state $q.task --state Done 2>$null
    $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = $(if ($LASTEXITCODE -eq 0) { 'internal only, task Done' } else { "FAILED: task close failed: $o" }) }
    continue
  }
  $action = if ($n.hasContent) { 'kept existing Content' } elseif ($n.fromPage) { 'approved text written' } elseif ($n.hasDraft) { 'draft copied' } else { 'SKIPPED - no draft' }
  if (-not $n.hasContent -and -not $n.hasDraft) { $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = $action }; continue }
  if ($DryRun) { $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = "dry run: $action$(if ($q.task) { ', task -> Done' } else { ', no task' })" }; continue }

  try {
    if (-not $n.hasContent) {
      $o = & devops-link update $q.card --field Custom.ReleaseNotesContent --file $n.file --format markdown --mode overwrite 2>$null
      if ($LASTEXITCODE -ne 0) { throw "update failed: $o" }
      $back = (Invoke-RestMethod -Headers $h -Uri "$base/workitems/$($q.card)?fields=Custom.ReleaseNotesContent&api-version=7.1").fields.'Custom.ReleaseNotesContent'
      if (-not "$back".Trim()) { throw "Content still empty after the write" }
    }
    if ($q.task) {
      $o = & devops-link state $q.task --state Done 2>$null
      if ($LASTEXITCODE -ne 0) { throw "task close failed: $o" }
    }
    $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = "$action$(if ($q.task) { ', task Done' } else { ', no task to close' })" }
  } catch {
    $results += [pscustomobject]@{ card = $q.card; task = $q.task; result = "FAILED: $($_.Exception.Message)" }
  }
}

if ($listOnly) {
  Write-Output ""; Write-Output ("{0} card(s) waiting on $Version. Approve: -All, or -Ids <card,card>. Add -DryRun to preview." -f $queue.Count)
} else {
  $results | Format-Table -AutoSize | Out-String -Width 200 | Write-Output
}
