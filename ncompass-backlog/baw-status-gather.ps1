# BAW Development Status - data gather.
# Runs the customer-facing saved query (PBIs + Bugs + their child Tasks) and then a second query
# for EVERY child task of those cards, because the saved query only returns the tasks that match
# its own filter (Done tasks are missing) and the stage logic needs all of them.
# Outputs land next to this script: baw-cards.json, baw-tasks.json.
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$t0 = Get-Date

# Shared Queries > BAW customer status query (given by Rupert 2026-10-02)
$queryId = 'b7ac99e6-ddd5-4212-b6d8-b26d76be1a9a'

devops-link query --id $queryId --fields "System.Id,System.Title,System.WorkItemType,System.State,System.Parent,Custom.CodingVersion,System.Description,Microsoft.VSTS.TCM.ReproSteps,System.Tags,Custom.ServiceJob,Custom.CustomerSummary" 1> "$sp\baw-cards.json"
"cards exit $LASTEXITCODE"

$j = Get-Content "$sp\baw-cards.json" -Raw | ConvertFrom-Json
$ids = ($j.items | Where-Object { $_.workItemType -ne 'Task' } | ForEach-Object { $_.id }) -join ','
if ([string]::IsNullOrEmpty($ids)) { "NO CARDS - aborting"; exit 1 }
$wiql = "SELECT [System.Id],[System.Title],[System.State],[System.Parent] FROM WorkItems WHERE [System.WorkItemType]='Task' AND [System.Parent] IN ($ids)"
devops-link query --wiql $wiql --fields "System.Id,System.Title,System.State,System.Parent,System.WorkItemType" 1> "$sp\baw-tasks.json"
"tasks exit $LASTEXITCODE"

foreach ($f in 'baw-cards.json','baw-tasks.json') {
  $fi = Get-Item "$sp\$f" -ErrorAction SilentlyContinue
  if (-not $fi) { "MISSING $f"; continue }
  $fresh = $fi.LastWriteTime -ge $t0
  $n = '?'
  try { $x = Get-Content $fi.FullName -Raw | ConvertFrom-Json; $n = $x.items.Count } catch { $n = 'NOT JSON' }
  "{0,-16} {1,9} bytes  fresh={2}  rows={3}" -f $f, $fi.Length, $fresh, $n
}
