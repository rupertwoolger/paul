# -Version 11.18 (cards on that version), or -Where "<WIQL condition on cards>", or -IdsFile <file of card ids, comma separated>.
param([string]$Version = '11.18', [string]$Out = "$PSScriptRoot\rel1118.json", [string]$Where, [string]$IdsFile)
$ErrorActionPreference = 'Stop'
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type'='application/json' }
$base = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit"

function Wiql($q) { (Invoke-RestMethod -Headers $h -Method Post -Uri "$base/wiql?api-version=7.0" -Body (@{query=$q}|ConvertTo-Json)).workItems.id }
function Batch($ids, $fields) {
  $all = @()
  for ($i=0; $i -lt $ids.Count; $i+=100) {
    $chunk = @($ids[$i..([Math]::Min($i+99,$ids.Count-1))])
    $body = @{ ids=$chunk; fields=$fields } | ConvertTo-Json -Depth 4
    $all += (Invoke-RestMethod -Headers $h -Method Post -Uri "$base/workitemsbatch?api-version=7.0" -Body $body).value
  }
  $all
}

$cardFields = 'System.Id','System.WorkItemType','System.State','System.Title','System.AssignedTo','Custom.CodingVersion','Custom.Owner','Microsoft.VSTS.Common.Priority','System.Tags','Custom.DraftReleaseNotes','Custom.ReleaseNotesContent'
# open cards on the version
$cond = if ($Where) { $Where } else { "[Custom.CodingVersion]='$Version'" }
$cardIds = if ($IdsFile) { @((Get-Content $IdsFile -Raw).Trim() -split '[,\s]+' | Where-Object { $_ } | ForEach-Object { [int]$_ }) }
  else { @(Wiql "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject]=@project AND $cond AND [System.WorkItemType]<>'Task' AND [System.State] NOT IN ('Removed')") }
# all open tasks
$taskIds = @(Wiql "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject]=@project AND [System.WorkItemType]='Task' AND [System.State] NOT IN ('Done','Removed')")
$tasks = Batch $taskIds @('System.Id','System.State','System.Title','System.AssignedTo','System.Parent','System.ChangedDate')
$cards = Batch $cardIds $cardFields
$cardSet = @{}; foreach ($c in $cards) { $cardSet[[string]$c.id] = $c }

$rows = foreach ($c in $cards) {
  $f = $c.fields
  $open = @($tasks | Where-Object { [string]$_.fields.'System.Parent' -eq [string]$c.id } | ForEach-Object {
    [pscustomobject]@{ id=$_.id; state=$_.fields.'System.State'; title=$_.fields.'System.Title'; kind=(($_.fields.'System.Title' -split ' - ')[0]); who=$(if($_.fields.'System.AssignedTo'){$_.fields.'System.AssignedTo'.displayName}else{'(unassigned)'}); whoMail=$(if($_.fields.'System.AssignedTo'){$_.fields.'System.AssignedTo'.uniqueName}else{''}) } })
  [pscustomobject]@{
    id=$c.id; type=$f.'System.WorkItemType'; state=$f.'System.State'; title=$f.'System.Title'; version="$($f.'Custom.CodingVersion')"
    assigned=$(if($f.'System.AssignedTo'){$f.'System.AssignedTo'.displayName}else{''})
    owner=$(if($f.'Custom.Owner'){$f.'Custom.Owner'.displayName}else{''})
    prio=$f.'Microsoft.VSTS.Common.Priority'; tags=$f.'System.Tags'
    hasDraft=[bool]$f.'Custom.DraftReleaseNotes'; hasContent=[bool]$f.'Custom.ReleaseNotesContent'
    openTasks=$open
  }
}
$rows | ConvertTo-Json -Depth 6 | Out-File $Out -Encoding utf8
Write-Output "cards=$($cards.Count) openTasksTotal=$($taskIds.Count) -> $Out"
