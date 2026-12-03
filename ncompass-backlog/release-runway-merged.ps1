# Which open cards on the live releases already have their code merged into a release branch? (Rupert, 5 Oct:
# "work which is already merged in needs to be finished first".) For every open card: its linked PRs
# across repositories (NCompass, Sync Tool, WaS, NCM), each PR's status and target. A card is MERGED
# when any linked PR is completed into a releases/* branch (or a lower release since merged up); it is
# IN FLIGHT when it has only active PRs; otherwise NO PR. A direct commit naming the card on its own
# release branch (word-bounded id, first-parent) is recorded as onBranch - a fallback signal only. A
# "Next Release After Tested OK" card has no release yet: its own branch is the schema branch (config).
# Writes merged.json beside this script: { "<cardId>": { merged, state, prs:[{id,repo,status,tgt,draft}], onBranch } }
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$rrCfg = if (Test-Path "$sp\release-runway-config.ps1") { "$sp\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
. $rrCfg
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type' = 'application/json' }
$org = "https://findesolutions.visualstudio.com"
$gitExe = "$env:LOCALAPPDATA\Programs\Git\cmd\git.exe"
$t0 = Get-Date

$cards = (Get-Content "$sp\cards-by-version.json" -Raw | ConvertFrom-Json).items | Where-Object { $_.fields.'System.State' -notin 'Done', 'Removed' }
$ids = @($cards.id)
$rel = @{}
for ($i = 0; $i -lt $ids.Count; $i += 100) {
  $b = @{ ids = @($ids[$i..([Math]::Min($i + 99, $ids.Count - 1))]); '$expand' = 'relations' } | ConvertTo-Json -Depth 4
  $r = Invoke-RestMethod -Headers $h -Method Post -Uri "$org/NCompass%20Advanced%20Retail/_apis/wit/workitemsbatch?api-version=7.0" -Body $b
  foreach ($w in $r.value) { $rel[[string]$w.id] = @($w.relations | Where-Object { $_.url -like 'vstfs:///Git/PullRequestId/*' } | ForEach-Object { ($_.url -split '%2F')[-1] }) }
}
"relations fetched for $($rel.Count) cards"

$prCache = @{}
function PrInfo($id) {
  if ($prCache.ContainsKey($id)) { return $prCache[$id] }
  try {
    $p = Invoke-RestMethod -Headers $h -Uri "$org/_apis/git/pullrequests/$id`?api-version=7.1"
    $info = [pscustomobject]@{ id = [int]$id; repo = $p.repository.name; project = $p.repository.project.name; status = $p.status; tgt = ($p.targetRefName -replace 'refs/heads/', ''); draft = [bool]$p.isDraft; closed = $p.closedDate }
  } catch { $info = [pscustomobject]@{ id = [int]$id; repo = '?'; project = '?'; status = 'unknown'; tgt = ''; draft = $false; closed = $null } }
  $prCache[$id] = $info
  return $info
}

& $gitExe -C C:\Work\nc-agent fetch origin --quiet 2>$null
$out = @{}
foreach ($c in $cards) {
  # NB $pid is a reserved PowerShell variable - never use it as a loop variable
  $prs = @(foreach ($prn in $rel[[string]$c.id]) { PrInfo $prn })
  $ver = $c.fields.'Custom.CodingVersion'
  $mergedPrs = @($prs | Where-Object { $_.status -eq 'completed' -and $_.tgt -match '^releases/' })
  $active = @($prs | Where-Object { $_.status -eq 'active' })
  # An active PR in ANY repository (Sync Tool, WaS, NCM as well as NCompass) means the card's code is not all merged,
  # even when another repository's PR is completed (26 Oct: 22014's Sync Tool PR 3705 was still active, the card was
  # listed as finished and closed by hand, and the done-check had to reopen it). It reads 'in flight', partlyMerged.
  $state = if ($active.Count) { 'in flight' } elseif ($mergedPrs.Count) { 'merged' } else { 'no PR' }
  $partlyMerged = [bool]($active.Count -and $mergedPrs.Count)
  $onBranch = $false
  $br = $null
  if ($ver -match '^11\.(\d\d)$') { $br = "origin/releases/11$($Matches[1])" }
  elseif (RRIsPlaceholder $ver) { $br = "origin/$($RR.schemaBranch)" }
  if ($br) {
    $hits = & $gitExe -C C:\Work\nc-agent log $br --first-parent --since='2026-06-01' -E --grep="(^|[^0-9])$($c.id)([^0-9]|$)" --format='%h' 2>$null
    $onBranch = [bool]@($hits).Count
  }
  $out[[string]$c.id] = @{ merged = ($state -eq 'merged'); state = $state; ver = $ver; onBranch = $onBranch; partlyMerged = $partlyMerged; activePrs = $active.Count
    prs = @($prs | ForEach-Object { @{ id = $_.id; repo = $_.repo; status = $_.status; tgt = $_.tgt; draft = $_.draft } }) }
}
$out | ConvertTo-Json -Depth 5 | Out-File "$sp\merged.json" -Encoding utf8
$g = $out.Values | Group-Object state
"merged.json: $($out.Count) cards - " + (($g | ForEach-Object { "$($_.Name) $($_.Count)" }) -join ', ') + " · PR lookups $($prCache.Count) · $([int]((Get-Date) - $t0).TotalSeconds)s"
