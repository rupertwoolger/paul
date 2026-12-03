$sp = $PSScriptRoot
$rrCfg = if (Test-Path "$sp\release-runway-config.ps1") { "$sp\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
. $rrCfg
$j = (Get-Content "$sp\cards-by-version.json" -Raw | ConvertFrom-Json).items
$items = foreach ($x in $j) { [pscustomobject]@{ id=$x.id; type=$x.fields.'System.WorkItemType'; state=$x.fields.'System.State'; title=$x.fields.'System.Title'; assigned=$(if($x.fields.'System.AssignedTo'){$x.fields.'System.AssignedTo'.displayName}else{''}); tags=$x.fields.'System.Tags'; ver=$x.fields.'Custom.CodingVersion'; owner=$(if($x.fields.'Custom.Owner'){$x.fields.'Custom.Owner'.displayName}else{''}); prio=$x.fields.'Microsoft.VSTS.Common.Priority'; sj=$(if($x.fields.'Custom.ServiceJob'){ "$($x.fields.'Custom.ServiceJob')".Trim() } else { '' }); billing=$(if($x.fields.'Custom.Billing'){ "$($x.fields.'Custom.Billing')".Trim() } else { '' }) } }
$t = (Get-Content "$sp\open-tasks.json" -Raw | ConvertFrom-Json).items
# kind is the text before the first " - ". A Merge task (test-then-merge, 5 Oct) is any title starting
# "Merge after Testing" (the generated "... Completed Successfully - <card>" or the hand-typed "Merge After
# Testing"), or the older hand-typed "Merge and build" / "Merge pull request and build once tested";
# isMerge marks it whatever the spelling. "Merge Schema Branch" is a different, older kind.
$tasks = foreach ($x in $t) { [pscustomobject]@{ id=$x.id; state=$x.fields.'System.State'; title=$x.fields.'System.Title'; who=$(if($x.fields.'System.AssignedTo'){$x.fields.'System.AssignedTo'.displayName}else{'(unassigned)'}); parent=$x.fields.'System.Parent'; kind=(($x.fields.'System.Title' -split ' - ')[0]); isMerge=[bool]($x.fields.'System.Title' -match '^M[ae]rge (after testing|and (build|compile)|(open )?pull request)'); changed=$x.fields.'System.ChangedDate' } }
$e = (Get-Content "$sp\est.json" -Raw | ConvertFrom-Json).items
$est = foreach ($x in $e) { [pscustomobject]@{ id=$x.id; test=$x.fields.'Custom.EstimatedTestMins'; cr=$x.fields.'Custom.EstimatedCodeReviewMins' } }
$cardById=@{}; foreach($r in $items){$cardById[[string]$r.id]=$r}
$rel = foreach ($x in $tasks) { if ($x.parent -and $cardById.ContainsKey([string]$x.parent)) { $x | Add-Member -NotePropertyName ver -NotePropertyValue $cardById[[string]$x.parent].ver -Force; $x } }
$items | Export-Clixml "$sp\rows2.xml"; $rel | Export-Clixml "$sp\reltasks.xml"; $est | Export-Clixml "$sp\est.xml"
$prevItems = Import-Clixml "$sp\prev\rows2.xml"; $pById=@{}; foreach($r in $prevItems){$pById[[string]$r.id]=$r}
Write-Output "=== card state / version changes since the previous snapshot (prev/) ==="
foreach ($r in $items) { $p=$pById[[string]$r.id]; if ($p -and ($p.state -ne $r.state -or $p.ver -ne $r.ver)) { Write-Output ("  #{0} {1}->{2} {3,-18} -> {4,-18} {5}" -f $r.id,(RRLabel $p.ver),(RRLabel $r.ver),$p.state,$r.state,$r.title.Substring(0,[Math]::Min(44,$r.title.Length))) } }
$newCards = $items | Where-Object { -not $pById.ContainsKey([string]$_.id) }
Write-Output ("=== cards new to $($RR.range) / Next release since the previous snapshot: " + $newCards.Count + " ===")
$newCards | ForEach-Object { Write-Output ("  #{0} {1} {2,-18} {3} | {4}" -f $_.id,(RRLabel $_.ver),$_.state,$_.title.Substring(0,[Math]::Min(44,$_.title.Length)),$_.assigned) }
Write-Output "=== ready tests by version / ready reviews by reviewer ==="
$rel | Where-Object { $_.kind -eq 'Test' -and $_.state -in 'Ready to Start','In Progress' } | Group-Object ver | Sort-Object Name | ForEach-Object { Write-Output ("  tests {0}: {1}" -f (RRLabel $_.Name),$_.Count) }
$rel | Where-Object { $_.kind -eq 'Code Review' -and $_.state -in 'Ready to Start','In Progress' } | Group-Object who | Sort-Object Name | ForEach-Object { Write-Output ("  reviews {0}: {1}" -f $_.Name,$_.Count) }
Write-Output "=== key cards: open tasks ==="
$byParent=@{}; foreach($x in $rel){$k=[string]$x.parent; if(-not $byParent[$k]){$byParent[$k]=@()}; $byParent[$k]+=$x}
foreach ($p in '21820','21677','21405','21472','15221','18895','21343','21737','21708','21225','21747','21749','20009','1280','21742','21781','21057','18296','21183','21713','21723','19568','15210','13613','21606','18944','14196','19098','20062','21167','19970','20725','20726','21290','20718','14731','18620','18066','19744','21369','21195','20839','21265','18435','14082','19860','16310','18998','16004','19861','20272','20838','21618') {
  $open = @($byParent[$p] | Where-Object { $_.state -notin 'Done','Removed' } | ForEach-Object { "{0}[{1}:{2}]" -f $_.kind,$_.state,(($_.who -split ' ')[0]) })
  $c = $cardById[$p]
  Write-Output ("  #{0,-6} [{1,-16}] {2}" -f $p, $(if($c){$c.state}else{'?'}), $(if($open.Count){$open -join '  '}else{'(nothing open)'}))
}
Write-Output "=== release-notes-only cards, with drafted flag ==="
$rnIds = @(); foreach ($k in $byParent.Keys) { $ts=$byParent[$k]; if (@($ts | Where-Object { $_.kind -notin 'Update release notes','Internal Release Notes' }).Count -eq 0) { $rnIds += [int]$k } }
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")); 'Content-Type'='application/json' }
$drafted = @{}
if ($rnIds.Count -gt 0) {
  $body = @{ ids = @($rnIds); fields = @('System.Id','Custom.CodingVersion','System.Title','Custom.DraftReleaseNotes','Custom.ReleaseNotesContent') } | ConvertTo-Json -Depth 4
  $r = Invoke-RestMethod -Headers $h -Method Post -Uri "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitemsbatch?api-version=7.0" -Body $body
  foreach ($v in $r.value) { $d = [bool]($v.fields.'Custom.DraftReleaseNotes' -or $v.fields.'Custom.ReleaseNotesContent'); $drafted[[string]$v.id]=$d; Write-Output ("  #{0,-6} {1} [{2}] {3}" -f $v.id,(RRLabel $v.fields.'Custom.CodingVersion'),$(if($d){'drafted'}else{'WRITE  '}),$v.fields.'System.Title'.Substring(0,[Math]::Min(50,$v.fields.'System.Title'.Length))) }
}
$drafted | ConvertTo-Json | Out-File "$sp\rn-drafted.json" -Encoding utf8
Write-Output "=== headline PR statuses ==="
$repo="8c8a7ee4-94fc-445f-83ad-a7a6bab23930"
foreach ($id in 3583,3548,3596,3607,3611,3578,3521,3602,3537,3612,3613,3615,3616,3559,3422,3517,3500,3551,3608,3610,2925) {
  try { $q = Invoke-RestMethod -Headers $h -Uri "https://findesolutions.visualstudio.com/_apis/git/repositories/$repo/pullrequests/$id`?api-version=7.0"; Write-Output ("  PR {0} {1,-10} {2,-5} -> {3}  {4}" -f $id,$q.status,$(if($q.isDraft){'draft'}else{'live'}),($q.targetRefName -replace 'refs/heads/',''),$q.title.Substring(0,[Math]::Min(44,$q.title.Length))) } catch { Write-Output "  PR $id unreadable" }
}
