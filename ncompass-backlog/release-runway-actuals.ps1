# Has David been recording actual test minutes? For every Test task he closed in the last 28 days:
# the parent card's estimate, any number-of-minutes he wrote in a comment, and CompletedWork if used.
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$ukTz = [TimeZoneInfo]::FindSystemTimeZoneById('GMT Standard Time')   # UK local time, BST or GMT (26 Oct 2026)
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type' = 'application/json' }
$org = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit"
$wiql = @{ query = "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Task' AND [System.State] = 'Done' AND [System.Title] CONTAINS 'Test' AND [Microsoft.VSTS.Common.ClosedDate] >= @Today - 28 ORDER BY [Microsoft.VSTS.Common.ClosedDate] DESC" } | ConvertTo-Json
$ids = (Invoke-RestMethod -Headers $h -Method Post -Uri "$org/wiql?api-version=7.0" -Body $wiql).workItems.id
"Test tasks closed in 28 days (anyone): $($ids.Count)"
$rows = @()
for ($i = 0; $i -lt $ids.Count; $i += 100) {
  $chunk = $ids[$i..([Math]::Min($i + 99, $ids.Count - 1))]
  $body = @{ ids = @($chunk); fields = @('System.Id','System.Title','System.Parent','System.AssignedTo','Microsoft.VSTS.Common.ClosedDate','Microsoft.VSTS.Common.ClosedBy','Microsoft.VSTS.Scheduling.CompletedWork','Microsoft.VSTS.Scheduling.OriginalEstimate') } | ConvertTo-Json -Depth 4
  $rows += (Invoke-RestMethod -Headers $h -Method Post -Uri "$org/workitemsbatch?api-version=7.0" -Body $body).value
}
$mine = @($rows | Where-Object { ($_.fields.'System.Title' -split ' - ')[0] -eq 'Test' -and $_.fields.'System.AssignedTo'.displayName -eq 'David Fogarty' })
"of which David's Test tasks: $($mine.Count)"
$parents = @($mine | ForEach-Object { $_.fields.'System.Parent' } | Where-Object { $_ } | Sort-Object -Unique)
$est = @{}
for ($i = 0; $i -lt $parents.Count; $i += 100) {
  $chunk = $parents[$i..([Math]::Min($i + 99, $parents.Count - 1))]
  $body = @{ ids = @($chunk); fields = @('System.Id','Custom.EstimatedTestMins','Custom.CodingVersion') } | ConvertTo-Json -Depth 4
  foreach ($v in (Invoke-RestMethod -Headers $h -Method Post -Uri "$org/workitemsbatch?api-version=7.0" -Body $body).value) { $est[[string]$v.id] = $v.fields }
}
$out = foreach ($t in $mine) {
  $f = $t.fields; $p = [string]$f.'System.Parent'
  $c = Invoke-RestMethod -Headers $h -Uri "$org/workItems/$($t.id)/comments?api-version=7.0-preview.3"
  $txt = @($c.comments | Where-Object { $_.createdBy.displayName -eq 'David Fogarty' } | ForEach-Object { ($_.text -replace '<[^>]+>', ' ' -replace '&nbsp;', ' ' -replace '\s+', ' ').Trim() })
  # a stated actual: "<n> min(s)/minutes/m", "<n> hour(s)/hrs/h", "actual ... <n>"
  $mins = $null
  foreach ($s in $txt) {
    if ($s -match '(?i)(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b(?:\s*(?:and\s*)?(\d+)\s*(m|min|mins|minutes)\b)?') { $mins = [int]([double]$Matches[1] * 60 + $(if ($Matches[3]) { [int]$Matches[3] } else { 0 })); break }
    if ($s -match '(?i)(\d+)\s*(m|min|mins|minutes)\b') { $mins = [int]$Matches[1]; break }
  }
  $closed = [datetime]$f.'Microsoft.VSTS.Common.ClosedDate'
  [pscustomobject]@{ task = $t.id; card = $p; ver = $est[$p].'Custom.CodingVersion'; est = $est[$p].'Custom.EstimatedTestMins'; actual = $mins; completedWork = $f.'Microsoft.VSTS.Scheduling.CompletedWork'; closed = [TimeZoneInfo]::ConvertTimeFromUtc($closed.ToUniversalTime(), $ukTz).ToString('ddd dd MMM HH:mm'); day = [TimeZoneInfo]::ConvertTimeFromUtc($closed.ToUniversalTime(), $ukTz).ToString('yyyy-MM-dd ddd'); comments = $txt.Count; firstComment = $(if ($txt.Count) { $txt[0].Substring(0, [Math]::Min(90, $txt[0].Length)) } else { '' }) }
}
$out | Sort-Object closed | Format-Table task, card, ver, est, actual, completedWork, closed, comments, firstComment -AutoSize | Out-String -Width 260
$withActual = @($out | Where-Object { $_.actual -ne $null -and $_.est })
"with a stated actual: $($withActual.Count) of $($out.Count); CompletedWork filled on $(@($out | Where-Object { $_.completedWork }).Count)"
if ($withActual.Count) { "sum actual {0} vs sum estimate {1} -> ratio {2:N2}" -f ($withActual | Measure-Object actual -Sum).Sum, ($withActual | Measure-Object est -Sum).Sum, (($withActual | Measure-Object actual -Sum).Sum / ($withActual | Measure-Object est -Sum).Sum) }
"=== estimated minutes closed per working day (BST) ==="
$out | Group-Object day | Sort-Object Name | ForEach-Object { "{0}  tests {1,2}  estimated {2,5} min  (unestimated {3})" -f $_.Name, $_.Count, ($_.Group | Where-Object { $_.est } | Measure-Object est -Sum).Sum, @($_.Group | Where-Object { -not $_.est }).Count }
$out | ConvertTo-Json -Depth 3 | Out-File "$PSScriptRoot\david-actuals.json" -Encoding utf8
