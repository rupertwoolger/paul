# Apply the SchemaChange tag (Rupert, 5 Oct 2026: "add the tag now, to the main card and the Testing
# child task") to every open card with a schema commit (schema-cards.json) and to each of its OPEN Test
# tasks. Writes go through devops-link, so they are attributed to the Copilot Coding bot. Each write is
# revision-guarded by the CLI. Prints one line per write; a task closed since the list was built is skipped.
$ErrorActionPreference = 'Continue'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$sp = $PSScriptRoot
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$env:DEVOPS_LINK_PAT")); 'Content-Type' = 'application/json' }
$org = "https://findesolutions.visualstudio.com"
Set-Location C:\Work\nc-agent

$cards = Get-Content "$sp\schema-cards.json" -Raw | ConvertFrom-Json
# fresh states for every card and every Test task named, in one batch
$ids = @($cards.id) + @($cards | ForEach-Object { $_.testTasks | ForEach-Object { $_.id } })
$b = @{ ids = @($ids | Sort-Object -Unique); fields = @('System.Id', 'System.WorkItemType', 'System.State', 'System.Tags', 'System.Parent') } | ConvertTo-Json -Depth 4
$fresh = @{}
foreach ($v in (Invoke-RestMethod -Headers $h -Method Post -Uri "$org/NCompass%20Advanced%20Retail/_apis/wit/workitemsbatch?api-version=7.0" -Body $b).value) { $fresh[[string]$v.id] = $v.fields }

$done = @(); $skipped = @(); $failed = @()
function Tag($id, $what) {
  $f = $script:fresh[[string]$id]
  if (-not $f) { $script:skipped += "$id ($what): not found"; return }
  if ($f.'System.State' -in 'Done', 'Removed') { $script:skipped += "$id ($what): $($f.'System.State')"; return }
  if (($f.'System.Tags' -split ';\s*') -contains 'SchemaChange') { $script:skipped += "$id ($what): already tagged"; return }
  $out = devops-link tag $id --add SchemaChange 2>&1 | Out-String
  if ($LASTEXITCODE -eq 0 -and $out -match '"added"') { $script:done += "$id ($what)" } else { $script:failed += "$id ($what): " + ($out.Trim() -replace '\s+', ' ').Substring(0, [Math]::Min(160, $out.Trim().Length)) }
}
foreach ($c in $cards) {
  Tag $c.id "card $($c.ver)"
  foreach ($t in $c.testTasks) { Tag $t.id "test task of $($c.id)" }
}
"TAGGED ($($done.Count)):"; $done | ForEach-Object { "  $_" }
"SKIPPED ($($skipped.Count)):"; $skipped | ForEach-Object { "  $_" }
"FAILED ($($failed.Count)):"; $failed | ForEach-Object { "  $_" }
