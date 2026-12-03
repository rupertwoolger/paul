$sp = $PSScriptRoot
# the schema branch, the live versions and the "Next Release After Tested OK" placeholder come from backlog.json via the shared
# config. A placeholder card is coded against the schema branch with no release chosen yet: it is "merged" against the schema
# branch (Merged) and its pull request is the one into the schema branch (PrPick). Unmerged, it ranks AFTER every card with an
# explicit release (Rank tier 1); once merged it is tier 0 with the release it went into.
$rrCfg = if (Test-Path "$sp\release-runway-config.ps1") { "$sp\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
. $rrCfg
$rows = Import-Clixml "$sp\rows2.xml"; $rel = Import-Clixml "$sp\reltasks.xml"; $est = Import-Clixml "$sp\est.xml"
$estById=@{}; foreach($e in $est){$estById[[string]$e.id]=$e}
$cardById=@{}; foreach($r in $rows){$cardById[[string]$r.id]=$r}
$prs = Get-Content "$sp\pr-detail.json" -Raw | ConvertFrom-Json
$prByWi=@{}
foreach($p in $prs){ foreach($w in ($p.wi -split ',' | Where-Object {$_})) { if(-not $prByWi[$w]){$prByWi[$w]=@()}; $prByWi[$w]+=$p } }
$byParent=@{}
foreach($x in $rel){ $k=[string]$x.parent; if(-not $byParent[$k]){$byParent[$k]=@()}; $byParent[$k]+=$x }

# ---- the standing order (Rupert, 17 Nov 2026; see Rank) -------------------------------------------
# code already merged into a release branch (lowest release first) -> committed to a release, not merged (lowest
# first) -> chargeable (Billing "Charge accepted", any stage) -> customer card at PR stage (Reliant, Smiths, BAW,
# Allens) -> Service Job Number set -> the rest; inside each: Priority -> schema change -> shortest first -> card id.
# Cards called out by name (the P0 items) sit above it; the narrative places those by hand.
# merged.json (merged.ps1): each card's PRs across repositories. sj.json: Custom.ServiceJob and fresh tags.
# schema-cards.json: cards whose commits reserve a schema step - the stand-in until the SchemaChange tag
# is on every such card (the tag was applied to 21 cards on 5 Oct; the tag alone decides from then on).
$mergedRaw = if (Test-Path "$sp\merged.json") { Get-Content "$sp\merged.json" -Raw | ConvertFrom-Json } else { $null }
$sjRaw = if (Test-Path "$sp\sj.json") { Get-Content "$sp\sj.json" -Raw | ConvertFrom-Json } else { $null }
$schemaList = if (Test-Path "$sp\schema-cards.json") { @((Get-Content "$sp\schema-cards.json" -Raw | ConvertFrom-Json) | ForEach-Object { [string]$_.id }) } else { @() }
function Merged($p){
  # The card's code is on its release branch: a completed pull request into a release branch of any of
  # the repositories (releases/1118; releases/51.11.17 for the Sync Tool; v/2.12 WaS; v/1.2 NCM) AND no
  # pull request still active into the card's own version branch. 21405 (EWS) has two housekeeping PRs
  # completed into releases/1118 while its code, PR 3578, is a draft - that is not merged. Sibling
  # repo-note PRs into OTHER releases (19098's 3587 -> 1119) do not hold a card back.
  # A card with no pull request at all but a first-parent commit naming it on its release branch
  # (merged.ps1's onBranch) counts as merged - the direct-commit fixes.
  if (-not $mergedRaw) { return $false }
  $m = $mergedRaw.$p; if (-not $m) { return $false }
  # 11.18 -> 1118; a placeholder card's own branch is the schema branch (other non-numeric values stay as they were)
  $own = if (RRIsPlaceholder $m.ver) { $RR.schemaDigits } else { "$($m.ver)" -replace '\D', '' }
  $done = @($m.prs | Where-Object { $_.status -eq 'completed' -and $_.tgt -match '^(releases/|v/)' })
  $openOwn = @($m.prs | Where-Object { $_.status -eq 'active' -and (($_.tgt -replace '\D', '') -like "*$own") })
  if ($done.Count -and -not $openOwn.Count) { return $true }
  if (-not @($m.prs).Count -and $m.onBranch) { return $true }
  return $false
}
function TagsOf($c){
  $fresh = if ($sjRaw) { $sjRaw.([string]$c.id) } else { $null }
  $raw = if ($fresh -and $fresh.tags) { $fresh.tags } else { "$($c.tags)" }
  return @(($raw -split ';') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
}
function Cust($c){
  $t = TagsOf $c
  if ($t -contains 'Reliant' -or $t -contains 'ReliantSprint' -or $c.title -match '^\s*Reliant') { return 0 }
  if ($t -contains 'BAW' -or $c.title -match '^\s*BAW') { return 1 }
  if ($t -contains 'Smiths' -or $c.title -match '^\s*Smiths') { return 3 }
  # Allens joined the customer group on 14 Oct (Rupert); the title often starts "Allens -" with no tag
  if ($t -contains 'Allens' -or $c.title -match '^\s*Allens') { return 4 }
  return 2
}
function Schema($c){ $t = TagsOf $c; return ($t -contains 'SchemaChange') -or ($schemaList -contains [string]$c.id) }
# a Service Job number has digits: "n/a" (on 6 cards, 6 Oct) is a blank, not a job
function Sj($c){
  $v = ''
  if ($sjRaw) { $f = $sjRaw.([string]$c.id); if ($f -and $f.sj) { $v = "$($f.sj)".Trim() } }
  if (-not $v -and $c.PSObject.Properties['sj'] -and $c.sj) { $v = "$($c.sj)".Trim() }
  if ($v -notmatch '\d') { return '' }
  return $v
}
# a placeholder card ranks with the schema-branch release; any other non-numeric value sorts last (99)
function VerN($v){ if (RRIsPlaceholder $v) { $v = $RR.schemaVersion }; if($v -match '^\d+\.(\d+)$'){ return [int]$Matches[1] } else { return 99 } }
# a card carries an explicit release only when its Coding Version is a number (11.18); the placeholder and blanks do not
function HasVer($v){ return ("$v" -match '^\d+\.\d+$') }
# "in PR stage": the card already has a pull request (any state) - its code is written and waiting to be got over the line.
# pr-detail.json holds NCompass Advanced Retail PRs only, so a PR in another repository (an Allens Sync Tool PR into its own
# branch - 23838, 17 Nov) is read from merged.json, which covers every repository; an abandoned PR there does not count.
function HasPr($p){
  if (@($prByWi[[string]$p] | Where-Object { $_ }).Count -gt 0) { return $true }
  $m = if ($mergedRaw) { $mergedRaw.([string]$p) } else { $null }
  return (@($m.prs | Where-Object { $_ -and $_.status -ne 'abandoned' }).Count -gt 0)
}
# chargeable work (Rupert, 17 Nov 2026): Custom.Billing reads exactly "Charge accepted" (live value; -eq ignores case).
# "Waiting acceptance", "To Quote", "To Spec", "Charge billed" and "No charge" are not chargeable-and-accepted.
function Charge($c){ if (-not $c) { return $false }; return [bool]($c.PSObject.Properties['billing'] -and ("$($c.billing)".Trim() -eq 'Charge accepted')) }
# the release a merged card's code is in: its own release (numeric Coding Version, or the schema branch's for a placeholder);
# failing that (an Allens own-branch version), the lowest release branch a completed PR went into; otherwise last (99)
function MergedVerN($c, $p){
  $v = VerN $c.ver; if ($v -lt 99) { return $v }
  $m = if ($mergedRaw) { $mergedRaw.$p } else { $null }
  $tv = @($m.prs | Where-Object { $_.status -eq 'completed' } | ForEach-Object { if ("$($_.tgt)" -match '^releases/(?:51\.)?11\.?(\d\d)$') { [int]$Matches[1] } })
  if ($tv.Count) { return ($tv | Measure-Object -Minimum).Minimum }
  return 99
}
# the sort key as one string, so every queue sorts the same way: lower sorts first.
# Tier first (Rupert, 17 Nov 2026; replaces the 27 Oct order): 0 = code already merged into a release branch (Merged),
# lowest release first; 1 = committed to a release (numeric Coding Version), not merged, lowest release first;
# 2 = chargeable (Billing "Charge accepted") at any stage, PR or not; 3 = a customer card already at PR stage, Reliant,
# then Smiths, then BAW, then Allens; 4 = a Service Job number; 5 = everything else. Inside every tier: Priority, then
# SchemaChange (the queues then sort shortest test / review, then card id). "Merged" is no longer a tie-break: it is tier 0.
function CustOrder($cust){ switch ($cust) { 0 {0} 3 {1} 1 {2} 4 {3} default {9} } }
function Tier($c, $p){
  if (Merged $p) { return 0 }
  if (HasVer $c.ver) { return 1 }
  if (Charge $c) { return 2 }
  if ((Cust $c) -ne 2 -and (HasPr $p)) { return 3 }
  if (Sj $c) { return 4 }
  return 5
}
function Rank($c, $p, $prio){
  $tail = '{0}{1}' -f $prio, $(if (Schema $c) {0} else {1})
  switch (Tier $c $p) {
    0 { return ('0{0:D2}{1}' -f (MergedVerN $c $p), $tail) }
    1 { return ('1{0:D2}{1}' -f (VerN $c.ver), $tail) }
    2 { return ('2{0}' -f $tail) }
    3 { return ('3{0}{1}' -f (CustOrder (Cust $c)), $tail) }
    4 { return ('4{0}' -f $tail) }
    default { return ('5{0}' -f $tail) }
  }
}
function EstT($p){ $e=$estById[$p]; if($e -and $e.test){ return [int]$e.test } else { return $null } }
function EstC($p){ $e=$estById[$p]; if($e -and $e.cr){ return [int]$e.cr } else { return $null } }
function PrPick($p, $ver){
  # @($null) has Count 1, so filter nulls out or a card with no PR comes back as a pick with id $null
  $all = @($prByWi[$p] | Where-Object { $_ }); if ($all.Count -eq 0) { return $null }
  $want = if (RRIsPlaceholder $ver) { $RR.schemaBranch } else { "releases/" + ($ver -replace '\.','') }
  $prim = @($all | Where-Object { $_.tgt -eq $want } | Sort-Object id) | Select-Object -First 1
  if (-not $prim) { $prim = @($all | Where-Object { $_.tgt -like 'releases/*' } | Sort-Object id) | Select-Object -First 1 }
  if (-not $prim) { $prim = @($all | Sort-Object id) | Select-Object -First 1 }
  $sib = @($all | Where-Object { $_.id -ne $prim.id } | Sort-Object id | ForEach-Object { [pscustomobject]@{ id=$_.id; tgt=$_.tgt; merge=$_.mergeStatus } })
  return [pscustomobject]@{ id=$prim.id; tgt=$prim.tgt; merge=$prim.mergeStatus; draft=$prim.draft; sib=$sib }
}
# Predecessor links (30 Nov 2026): preds.json (gather) lists each open task's and card's Predecessor links. A row is gated
# while ANY predecessor is not Done/Removed/Closed; Preds returns those, naming the predecessor's assignee by first name, its kind
# (a task's title before " - "; "card" for a PBI/Bug) and its card, for build.js to show the row as waiting. A predecessor of
# the person's own still gates (a sequence): build.js says "after <id>" for it. A task row takes its own task's links; a
# card row (release-notes-only) takes the card's.
$predBySrc = @{}
if (Test-Path "$sp\preds.json") {
  foreach ($q in @((Get-Content "$sp\preds.json" -Raw | ConvertFrom-Json).items)) {
    if (-not $q -or $q.state -in 'Done','Removed','Closed') { continue }   # Closed: an Impediment's finished state
    $k = [string]$q.src; if (-not $predBySrc[$k]) { $predBySrc[$k] = @() }
    $isTask = $q.type -eq 'Task'
    $predBySrc[$k] += [pscustomobject]@{ id=[int]$q.id; card=$(if ($isTask -and $q.parent) { [int]$q.parent } else { [int]$q.id }); kind=$(if ($isTask) { (("$($q.title)" -split ' - ')[0]) } else { 'card' }); who=$(if ($q.who) { ("$($q.who)" -split ' ')[0] } else { '' }); state=$q.state; title="$($q.title)" }
  }
}
function Preds($id){ $l = $predBySrc[[string]$id]; if ($l) { return ,@($l) } else { return $null } }
function SortKeyT($x){ if($x.test){ $x.test } else { 9999 } }
function SortKeyM($x){ if($x.mins){ $x.mins } else { 9999 } }

$reviews = @{}
foreach ($who in 'Ian Woodcock','Neil Cumpstey','Joe Fisk','Rupert Woolger') {
  $list = foreach ($t in ($rel | Where-Object { $_.kind -eq 'Code Review' -and $_.who -eq $who -and $_.state -in 'Ready to Start','In Progress' })) {
    $p=[string]$t.parent; $c=$cardById[$p]; $pk = PrPick $p $c.ver
    $other = @($byParent[$p] | Where-Object { $_.kind -in 'Queries','Coding' -and $_.state -notin 'Done','Removed' } | ForEach-Object { "{0}:{1}" -f $_.kind,(($_.who -split ' ')[0]) })
    $prio = $(if($c.prio){[int]$c.prio}else{9})
    [pscustomobject]@{ card=[int]$p; title=$c.title; ver=$c.ver; vern=(VerN $c.ver); cust=(Cust $c); merged=(Merged $p); schema=(Schema $c); sj=(Sj $c); charge=(Charge $c); rank=(Rank $c $p $prio); cardState=$c.state; prio=$prio; test=(EstT $p); cr=(EstC $p); state=$t.state; pr=$pk; flags=($other -join ','); preds=(Preds $t.id) }
  }
  $reviews[($who -split ' ')[0]] = @($list | Sort-Object rank, { SortKeyT $_ }, card)
}

$dlist = foreach ($t in ($rel | Where-Object { $_.kind -eq 'Test' -and $_.who -eq 'David Fogarty' -and $_.state -in 'Ready to Start','In Progress' })) {
  $p=[string]$t.parent; $c=$cardById[$p]
  $blk = @($byParent[$p] | Where-Object { $_.kind -in 'Coding','Code Review','Compile code' -and $_.state -notin 'Done','Removed' } | ForEach-Object { "{0}:{1}" -f $_.kind,(($_.who -split ' ')[0]) })
  $prio = $(if($c.prio){[int]$c.prio}else{9})
  [pscustomobject]@{ card=[int]$p; title=$c.title; ver=$c.ver; vern=(VerN $c.ver); cust=(Cust $c); merged=(Merged $p); schema=(Schema $c); sj=(Sj $c); charge=(Charge $c); rank=(Rank $c $p $prio); cardState=$c.state; prio=$prio; mins=(EstT $p); state=$t.state; blocked=($blk -join ','); preds=(Preds $t.id) }
}
$david = @($dlist | Sort-Object rank, { SortKeyM $_ }, card)

$core = @('Neil Cumpstey','Ian Woodcock','Joe Fisk','David Fogarty','Rupert Woolger')
$others = @{}
# the support testers work the two oldest releases (config supportVersions) and the Next-release (placeholder) cards.
# Until 20 Oct the placeholder joined only while the schema branch was one of those two releases, so when the schema
# branch moved to 1119 (16 Oct) every support tester's Next-release queue went silently empty on the page.
# Allens cards (27 Oct) join too whatever their Coding Version: they live on their own branch.
# Charge accepted cards (18 Nov, k1118chargeall) join too whatever their Coding Version: the gather lists every one of them.
$supportVers = @($RR.supportVersions) + @($RR.placeholder)
foreach ($g in ($rel | Where-Object { ($_.ver -in $supportVers -or (Cust $cardById[[string]$_.parent]) -eq 4 -or (Charge $cardById[[string]$_.parent])) -and $_.who -notin $core -and $_.state -in 'Ready to Start','In Progress' } | Group-Object who)) {
  $olist = foreach ($t in $g.Group) {
    $p=[string]$t.parent; $c=$cardById[$p]
    $mins = $null; if ($t.kind -eq 'Test') { $mins = EstT $p }
    $kr = 2; if ($t.kind -eq 'Test') { $kr = 0 } elseif ($t.kind -match 'Quer|Spec|Review|Arrange|Provide') { $kr = 1 }
    $prio = $(if($c.prio){[int]$c.prio}else{9})
    # a support tester's test is gated like David's: coding or a review still open on the card (Ian, 20 Oct 2026 - the
    # page lists it under "Waiting on others", naming who, instead of numbering it on the tester's running order)
    $blk = @(); if ($t.kind -eq 'Test') { $blk = @($byParent[$p] | Where-Object { $_.kind -in 'Coding','Code Review','Compile code' -and $_.state -notin 'Done','Removed' } | ForEach-Object { "{0}:{1}" -f $_.kind,(($_.who -split ' ')[0]) }) }
    [pscustomobject]@{ kind=$t.kind; state=$t.state; ver=$c.ver; vern=(VerN $c.ver); cust=(Cust $c); merged=(Merged $p); schema=(Schema $c); sj=(Sj $c); charge=(Charge $c); rank=(Rank $c $p $prio); cardState=$c.state; card=[int]$p; title=$c.title; mins=$mins; kr=$kr; blocked=($blk -join ','); preds=(Preds $t.id) }
  }
  # tests before questions before documentation (a test gates a merge or a close), then the standing order
  $others[$g.Name] = @($olist | Sort-Object kr, rank, { SortKeyM $_ }, card)
}

# ---- Merge tasks (test then merge, 5 Oct 2026) ----------------------------------------------------
# The developer's "Merge after Testing Completed Successfully" task is the step that completes the pull
# request once the test passes. Ready to Start / In Progress = on the developer's list now (merges);
# To Do = waits on the tester, on nobody's list yet (mergesWaiting). The PR comes from merged.json (any
# repository) so a Sync Tool / WaS merge links to the right project; conflicts from pr-detail (NCompass).
# ageDays counts working days since the task last changed - the nearest thing to "moved to Ready" the
# query carries - so a merge left in Ready to Start across a working day is flagged (a conflict is not minutes).
$prConf = @{}; foreach ($p in $prs) { $prConf[[string]$p.id] = $p.mergeStatus }
function WorkDays($from, $to) { $n = 0; $d = ([datetime]$from).Date.AddDays(1); while ($d -le ([datetime]$to).Date) { if ($d.DayOfWeek -notin 'Saturday','Sunday') { $n++ }; $d = $d.AddDays(1) }; return $n }
$merges = @{}; $mergesWaiting = @{}
foreach ($g in ($rel | Where-Object { $_.isMerge } | Group-Object who)) {
  $mlist = foreach ($t in $g.Group) {
    $p=[string]$t.parent; $c=$cardById[$p]
    $m = if ($mergedRaw) { $mergedRaw.$p } else { $null }
    $active = @(); if ($m) { $active = @($m.prs | Where-Object { $_.status -eq 'active' } | ForEach-Object { [pscustomobject]@{ id=[int]$_.id; repo=$_.repo; tgt=$_.tgt; draft=[bool]$_.draft } }) }
    if (-not $active.Count -and $prByWi[$p]) { $active = @($prByWi[$p] | Where-Object { $_ } | ForEach-Object { [pscustomobject]@{ id=[int]$_.id; repo='NCompass Advanced Retail'; tgt=$_.tgt; draft=[bool]$_.draft } }) }
    $conf = [bool]@($active | Where-Object { $prConf[[string]$_.id] -eq 'conflicts' }).Count
    $tester = @($byParent[$p] | Where-Object { $_.kind -eq 'Test' -and $_.state -notin 'Done','Removed' } | ForEach-Object { ($_.who -split ' ')[0] }) -join ', '
    $otherOpen = @($byParent[$p] | Where-Object { -not $_.isMerge -and $_.kind -notin 'Update release notes','Internal Release Notes' -and $_.state -notin 'Done','Removed' }).Count
    # a merge is gated by the chain: coding, review or test still open on the card means it is not mergeable yet, whatever its state says
    $blk = @($byParent[$p] | Where-Object { $_.kind -in 'Coding','Code Review','Test','Compile code' -and $_.state -notin 'Done','Removed' } | ForEach-Object { "{0}:{1}" -f $_.kind,(($_.who -split ' ')[0]) })
    $prio = $(if($c.prio){[int]$c.prio}else{9})
    $age = $null; $since = ''
    if ($t.changed) { try { $age = WorkDays $t.changed (Get-Date); $since = ([datetime]$t.changed).ToLocalTime().ToString('ddd d MMM HH:mm') } catch { } }
    [pscustomobject]@{ card=[int]$p; task=$t.id; title=$c.title; ver=$c.ver; vern=(VerN $c.ver); cust=(Cust $c); merged=(Merged $p); schema=(Schema $c); sj=(Sj $c); charge=(Charge $c); rank=(Rank $c $p $prio); cardState=$c.state; prio=$prio; state=$t.state; prs=$active; conflicts=$conf; tester=$tester; awaiting=($otherOpen -eq 0); blocked=($blk -join ','); ageDays=$age; readySince=$since; preds=(Preds $t.id) }
  }
  # one row per card: four cards carry both an older hand-typed merge task and the generated one (the
  # retro pass of 5 Oct did not recognise the old spelling). Keep the most advanced state, note the twin.
  $byCard = @{}
  foreach ($r in $mlist) {
    $k = [string]$r.card
    if (-not $byCard[$k]) { $byCard[$k] = $r; continue }
    $keep = $byCard[$k]; $rankOf = @{ 'In Progress' = 0; 'Ready to Start' = 1; 'To Do' = 2 }
    if ($rankOf[$r.state] -lt $rankOf[$keep.state]) { $byCard[$k] = $r; $r | Add-Member -NotePropertyName twin -NotePropertyValue $keep.task -Force } else { $keep | Add-Member -NotePropertyName twin -NotePropertyValue $r.task -Force }
  }
  $mlist = @($byCard.Values)
  $key = ($g.Name -split ' ')[0]
  $merges[$key] = @($mlist | Where-Object { $_.state -in 'Ready to Start','In Progress' } | Sort-Object rank, card)
  $mergesWaiting[$key] = @($mlist | Where-Object { $_.state -eq 'To Do' } | Sort-Object rank, card)
}
$twins = @($merges.Values + $mergesWaiting.Values | ForEach-Object { $_ } | Where-Object { $_.PSObject.Properties['twin'] } | ForEach-Object { "$($_.card) (tasks $($_.task) and $($_.twin))" })
# cards whose only open work is the merge (and perhaps a release note): tested, awaiting release - never release-notes-only
$mergeOnly = @($rel | Where-Object { $_.isMerge -and $_.state -notin 'Done','Removed' } | ForEach-Object { [string]$_.parent } | Sort-Object -Unique | Where-Object { $k=$_; @($byParent[$k] | Where-Object { -not $_.isMerge -and $_.kind -notin 'Update release notes','Internal Release Notes' -and $_.state -notin 'Done','Removed' }).Count -eq 0 } | ForEach-Object { [int]$_ })

$writeSet = @()
$rnlist = foreach ($k in $byParent.Keys) {
  $ts = $byParent[$k]
  $nonRn = @($ts | Where-Object { $_.kind -notin 'Update release notes','Internal Release Notes' })
  if ($nonRn.Count -eq 0) { $c=$cardById[$k]; $prio = $(if($c.prio){[int]$c.prio}else{9}); [pscustomobject]@{ card=[int]$k; ver=$c.ver; vern=(VerN $c.ver); cust=(Cust $c); merged=(Merged $k); schema=(Schema $c); sj=(Sj $c); charge=(Charge $c); rank=(Rank $c $k $prio); title=$c.title; drafted=(-not ($writeSet -contains [int]$k)); preds=(Preds $k) } }
}
$rnOnly = @($rnlist | Sort-Object rank, card)

$data = [pscustomobject]@{
  generatedAt = (Get-Date).ToString('yyyy-MM-dd HH:mm')
  schemaBranch = $RR.schemaBranch   # backlog.json runSchemaBranch at export time; build.js prints it in the masthead (Rupert, 19 Oct)
  prCount = $prs.Count
  prs = @($prs | ForEach-Object { [pscustomobject]@{ id=$_.id; tgt=$_.tgt; wi=$_.wi; draft=$_.draft; merge=$_.mergeStatus; title=$_.title; by=$_.by } })
  reviews = $reviews; davidTests = $david; others = $others; rnOnly = $rnOnly
  merges = $merges; mergesWaiting = $mergesWaiting; mergeOnly = $mergeOnly; mergeTwins = $twins
}
$data | ConvertTo-Json -Depth 8 | Out-File "$sp\plan-data.json" -Encoding utf8
Write-Output ("plan-data.json: " + (Get-Item "$sp\plan-data.json").Length + " bytes")
Write-Output ("reviews: " + (($reviews.Keys | ForEach-Object { "$_=$($reviews[$_].Count)" }) -join ' '))
Write-Output ("david: " + $david.Count + "  others: " + $others.Keys.Count + "  rnOnly: " + $rnOnly.Count)
Write-Output ("merges ready: " + (($merges.Keys | Sort-Object | ForEach-Object { "$_=$($merges[$_].Count)" }) -join ' ') + "  waiting on a test: " + (($mergesWaiting.Keys | Sort-Object | ForEach-Object { "$_=$($mergesWaiting[$_].Count)" }) -join ' ') + "  awaiting release (merge-only cards): " + $mergeOnly.Count)
if ($twins.Count) { Write-Output ("cards with two merge tasks (an older hand-typed one and the generated one): " + ($twins -join ', ')) }
