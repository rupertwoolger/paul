# Tonight's data gather for the release runway: three WIQL queries + the active PR list.
# Every output lands next to this script; each file is checked for freshness and row count.
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
# Allens cards join whatever their Coding Version (Rupert, 27 Oct: they live on their own branch; never change their version).
# Charge accepted cards join whatever their Coding Version or iteration (Rupert, 18 Nov, Decision Queue k1118chargeall): every open
# card whose Custom.Billing is exactly "Charge accepted" is listed, so tier 2 is complete. Done ones in the release set still come in
# by version; release-progress.json stays by version only (it feeds the per-release bars, not the lanes).
# the live versions and the "Next Release After Tested OK" placeholder come from backlog.json via the shared config
$rrCfg = if (Test-Path "$sp\release-runway-config.ps1") { "$sp\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
. $rrCfg
Set-Location C:\Work\nc-agent
$t0 = Get-Date

# a placeholder card is coded against the schema branch and has no release yet: it is gathered with the releases, never dropped
$verList = (@($RR.versions) + @($RR.placeholder) | ForEach-Object { "'$_'" }) -join ','
"versions: $verList"
$wCards = "SELECT [System.Id] FROM WorkItems WHERE ([Custom.CodingVersion] IN ($verList) AND [System.State] NOT IN ('Removed')) OR ([System.WorkItemType] IN ('Product Backlog Item','Bug') AND ([System.Tags] CONTAINS 'Allens' OR [System.Title] CONTAINS 'Allens') AND [System.State] NOT IN ('Done','Removed')) OR ([Custom.Billing] = 'Charge accepted' AND [System.State] NOT IN ('Done','Removed')) ORDER BY [System.Id]"
# Custom.Billing (17 Nov 2026): the value "Charge accepted" puts a card in tier 2 of the standing order (export-plan.ps1 Charge)
devops-link query --wiql "$wCards" --fields "System.WorkItemType,System.State,System.Title,System.AssignedTo,System.Tags,Custom.CodingVersion,Custom.Owner,System.Parent,Microsoft.VSTS.Common.Priority,Custom.ServiceJob,Custom.Billing" 1> "$sp\cards-by-version.json"
"cards exit $LASTEXITCODE"

$wTasks = "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Task' AND [System.State] NOT IN ('Done','Removed') ORDER BY [System.Id]"
devops-link query --wiql "$wTasks" --fields "System.State,System.Title,System.AssignedTo,System.Parent,System.ChangedDate" 1> "$sp\open-tasks.json"
"tasks exit $LASTEXITCODE"

$wEst = "SELECT [System.Id] FROM WorkItems WHERE ([Custom.CodingVersion] IN ($verList) AND [System.State] NOT IN ('Done','Removed')) OR ([System.WorkItemType] IN ('Product Backlog Item','Bug') AND ([System.Tags] CONTAINS 'Allens' OR [System.Title] CONTAINS 'Allens') AND [System.State] NOT IN ('Done','Removed')) OR ([Custom.Billing] = 'Charge accepted' AND [System.State] NOT IN ('Done','Removed')) ORDER BY [System.Id]"
devops-link query --wiql "$wEst" --fields "System.State,System.Title,Custom.CodingVersion,Custom.EstimatedTestMins,Custom.EstimatedCodeReviewMins" 1> "$sp\est.json"
"est exit $LASTEXITCODE"

# release progress (22 Oct 2026): every card per version, Done included, with its Area path and closed date - for the
# "% closed" bars and the testing split by area only. It never feeds the ranking or the lanes (cards-by-version.json does).
$wProg = "SELECT [System.Id] FROM WorkItems WHERE [Custom.CodingVersion] IN ($verList) AND [System.State] NOT IN ('Removed') ORDER BY [System.Id]"
devops-link query --wiql "$wProg" --fields "System.WorkItemType,System.State,Custom.CodingVersion,System.AreaPath,Microsoft.VSTS.Common.ClosedDate" 1> "$sp\release-progress.json"
"progress exit $LASTEXITCODE"

# predecessors (30 Nov 2026, Neil's review 22771 waited on test 22766 yet stayed on his running order): every open work
# item's Predecessor links (System.LinkTypes.Dependency-Reverse; the target is the predecessor) in ONE link query, then the
# predecessors' state, assignee and title through workitemsbatch, 200 at a time. preds.json lists one row per link whose
# source is an open task or a gathered card; export.ps1 gates a row on any predecessor not Done/Removed. Successors need nothing.
try {
  $ph = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$($env:DEVOPS_LINK_PAT)")); 'Content-Type' = 'application/json' }
  $wit = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit'
  $want = @{}
  foreach ($f in 'open-tasks.json', 'cards-by-version.json') { foreach ($x in @((Get-Content "$sp\$f" -Raw | ConvertFrom-Json).items)) { if ($x) { $want[[string]$x.id] = 1 } } }
  $wl = "SELECT [System.Id] FROM WorkItemLinks WHERE [Source].[System.State] NOT IN ('Done','Removed') AND [System.Links.LinkType] = 'System.LinkTypes.Dependency-Reverse' MODE (MustContain)"
  $lr = Invoke-RestMethod -Headers $ph -Method Post -Uri "$wit/wiql?api-version=7.0" -Body (@{ query = $wl } | ConvertTo-Json)
  $pairs = @($lr.workItemRelations | Where-Object { $_.rel -and $_.source -and $_.target -and $want.ContainsKey([string]$_.source.id) })
  $pinfo = @{}
  $tids = @($pairs | ForEach-Object { [int]$_.target.id } | Sort-Object -Unique)
  for ($i = 0; $i -lt $tids.Count; $i += 200) {
    $chunk = @($tids[$i..([Math]::Min($i + 199, $tids.Count - 1))])
    $bb = @{ ids = $chunk; fields = @('System.Id', 'System.WorkItemType', 'System.State', 'System.Title', 'System.AssignedTo', 'System.Parent'); errorPolicy = 'Omit' } | ConvertTo-Json -Depth 4
    $br = Invoke-RestMethod -Headers $ph -Method Post -Uri "$wit/workitemsbatch?api-version=7.0" -Body $bb
    foreach ($v in @($br.value)) { if ($v) { $pinfo[[string]$v.id] = $v.fields } }
  }
  $prow = foreach ($pp in $pairs) {
    $f = $pinfo[[string]$pp.target.id]
    [pscustomobject]@{ src = [int]$pp.source.id; id = [int]$pp.target.id; type = $(if ($f) { $f.'System.WorkItemType' } else { '' }); state = $(if ($f) { $f.'System.State' } else { '?' })
      who = $(if ($f -and $f.'System.AssignedTo') { $f.'System.AssignedTo'.displayName } else { '' }); title = $(if ($f) { $f.'System.Title' } else { '' }); parent = $(if ($f) { $f.'System.Parent' } else { $null }) }
  }
  [pscustomobject]@{ items = @($prow) } | ConvertTo-Json -Depth 4 | Out-File "$sp\preds.json" -Encoding utf8
  "preds: $($pairs.Count) predecessor links on gathered items, $($tids.Count) predecessors read ($(@($prow | Where-Object { $_.state -notin 'Done','Removed','Closed' }).Count) still open)"
} catch { "preds FAILED: $($_.Exception.Message)" }

& "$sp\get-prs.ps1"
devops-link pending-version sweep --dry-run --brief 1> "$sp\pending-version.json"; "pending-version exit $LASTEXITCODE  (placeholder cards whose PR completed: set/asked/waiting)"

foreach ($f in 'cards-by-version.json','open-tasks.json','est.json','release-progress.json','pr-detail.json','preds.json') {
  $fi = Get-Item "$sp\$f" -ErrorAction SilentlyContinue
  if (-not $fi) { "MISSING $f"; continue }
  $fresh = $fi.LastWriteTime -ge $t0
  $n = '?'
  try { $j = Get-Content $fi.FullName -Raw | ConvertFrom-Json; if ($j.items) { $n = $j.items.Count } elseif ($j -is [array]) { $n = $j.Count } } catch { $n = 'NOT JSON' }
  "{0,-22} {1,9} bytes  fresh={2}  rows={3}" -f $f, $fi.Length, $fresh, $n
}
