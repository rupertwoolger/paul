param([string]$Version = '11.19', [string]$Out = "$PSScriptRoot\pending1119.json")
# Read-only: classify every open card on $Version as merged (a completed PR into releases/*) or not.
$ErrorActionPreference = 'Stop'
$pat = $env:DEVOPS_LINK_PAT; if (-not $pat) { $pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User') }
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type'='application/json' }
$org = "https://findesolutions.visualstudio.com"
$base = "$org/NCompass%20Advanced%20Retail/_apis/wit"

$ids = @((Invoke-RestMethod -Headers $h -Method Post -Uri "$base/wiql?api-version=7.0" -Body (@{ query = "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject]=@project AND [Custom.CodingVersion]='$Version' AND [System.WorkItemType]<>'Task' AND [System.State] NOT IN ('Done','Removed')" } | ConvertTo-Json)).workItems.id)
$prCache = @{}
function PrFor($id) {
  if (-not $prCache.ContainsKey($id)) {
    try { $p = Invoke-RestMethod -Headers $h -Uri "$org/_apis/git/pullrequests/$id`?api-version=7.0"; $prCache[$id] = [pscustomobject]@{ id=$id; status=$p.status; target=($p.targetRefName -replace 'refs/heads/',''); repo=$p.repository.name; title=$p.title } }
    catch { $prCache[$id] = [pscustomobject]@{ id=$id; status='unreadable'; target=''; repo=''; title='' } }
  }
  $prCache[$id]
}
function Links($w) {
  $prs = @(); $commits = 0
  foreach ($r in @($w.relations)) {
    if ($r.rel -eq 'ArtifactLink' -and $r.url -match 'PullRequestId/[^/]+%2F[^%]+%2F(\d+)$') { $prs += [int]$Matches[1] }
    elseif ($r.rel -eq 'ArtifactLink' -and $r.url -match '/Git/Commit/') { $commits++ }
  }
  @{ prs = $prs; commits = $commits }
}

$rows = foreach ($id in $ids) {
  $w = Invoke-RestMethod -Headers $h -Uri "$base/workitems/$id`?`$expand=relations&api-version=7.1"
  $l = Links $w; $prIds = @($l.prs); $commits = $l.commits
  $kids = @($w.relations | Where-Object { $_.rel -eq 'System.LinkTypes.Hierarchy-Forward' } | ForEach-Object { [int]($_.url -split '/')[-1] })
  foreach ($k in $kids) { $kw = Invoke-RestMethod -Headers $h -Uri "$base/workitems/$k`?`$expand=relations&api-version=7.1"; $kl = Links $kw; $prIds += $kl.prs; $commits += $kl.commits }
  $prs = @($prIds | Sort-Object -Unique | ForEach-Object { PrFor $_ })
  $merged = @($prs | Where-Object { $_.status -eq 'completed' -and $_.target -like 'releases/*' })
  [pscustomobject]@{
    id = $id; type = $w.fields.'System.WorkItemType'; state = $w.fields.'System.State'; title = $w.fields.'System.Title'
    assigned = $(if ($w.fields.'System.AssignedTo') { $w.fields.'System.AssignedTo'.displayName } else { '' })
    tags = "$($w.fields.'System.Tags')"; rev = $w.rev; commitLinks = $commits
    prs = @($prs | ForEach-Object { "PR $($_.id) $($_.status) -> $($_.target) [$($_.repo)]" })
    merged = [bool]$merged.Count; mergedInto = @($merged | ForEach-Object { $_.target } | Sort-Object -Unique)
  }
}
$rows | ConvertTo-Json -Depth 5 | Out-File $Out -Encoding utf8
Write-Output "open cards: $($rows.Count) merged: $(@($rows | Where-Object merged).Count) -> $Out"
