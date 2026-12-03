# Release Runway - everything mechanical after the narrative, in two calls (2 Nov 2026, token optimisation item 2).
#   pwsh -NoProfile -File release-runway-finish.ps1 -Phase build -Run <run folder> [-DqTitle "From the Release Runway (3 Nov)"] [-SkipBaw]
#       -> applies overlay.json to the previous narrative (narrative.json + narrative.tpl.json), builds the page, runs
#          paul-help and builds again, patches the ledger, runs every check (SMOKE, NOTES, MERGE, BAW, script parse,
#          duplicate ids, weekday labels), writes the Decision Queue docs for dq-options.json, and refreshes BAW.
#          Prints a short digest: the lines that matter, then READY TO PUBLISH or the failures. Detail in *-out.txt.
#   pwsh -NoProfile -File release-runway-finish.ps1 -Phase saveback -Run <run folder> [-BawPublished]
#       -> after the runway publish: saves the page, hero, narrative (+ template and overlay), day review, carry-over,
#          options and snapshot back to the state folder; toolchain files the run edited go back too (with a backup);
#          -BawPublished records the BAW page as live. Prints one line.
#   The work order (card 25144; Rupert, 1 Dec 2026 - the runway's only DevOps write): -Phase build first runs the nightly
#   maintenance (release-runway-order.js), which keeps Backlog Priority on the open cards and their tasks and writes
#   order-values.json, from which the page lists each person's tasks. It does nothing until the seed has run.
#   pwsh -NoProfile -File release-runway-finish.ps1 -Phase order -Run <run folder> [-WhatIf]
#       -> the maintenance alone: -WhatIf prints what it would write; without it, a re-run after a failure.
#   pwsh -NoProfile -File release-runway-finish.ps1 -Phase seed -Run <run folder> [-WhatIf]
#       -> the one-off seed: numbers every open card and task, sets the seed marker, then sorts the 12 shared queries
#          (release-runway-order-queries.js). -WhatIf: counts per tier and band, and the queries' before and after.
param(
  [Parameter(Mandatory = $true)][ValidateSet('build', 'saveback', 'order', 'seed')][string]$Phase,
  [Parameter(Mandatory = $true)][string]$Run,
  [string]$DqTitle,
  [switch]$SkipBaw,
  [switch]$BawPublished,
  [switch]$WhatIf
)
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
if (-not (Test-Path (Join-Path $Run 'run.json'))) { 'ERROR: -Run must be a folder made by release-runway-prep.ps1'; exit 3 }
$R = Get-Content (Join-Path $Run 'run.json') -Raw | ConvertFrom-Json
Set-Location $Run
function Last([string]$text, [int]$n = 1) { (($text -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last $n) -join ' / ' }
# the work order in DevOps (release-runway-order.js): returns its ORDER lines
function Order([switch]$Dry, [switch]$Seed) {
  $a = @((Join-Path $sp 'release-runway-order.js'), '--run', $Run); if ($Seed) { $a += '--seed' }; if ($Dry) { $a += '--dry-run' }
  $o = node @a 2>&1 | Out-String
  $ln = @(($o -split "`r?`n") | Where-Object { $_ -match '^(ORDER|  )' })
  if ($ln.Count) { $ln } else { "ORDER failed: $(Last $o 2)" }
}
if ($Phase -eq 'order') { Order -Dry:$WhatIf; exit 0 }
if ($Phase -eq 'seed') {
  $o = @(Order -Seed -Dry:$WhatIf); $o
  if ($WhatIf) { node (Join-Path $sp 'release-runway-order-queries.js') --dry-run }
  elseif ($o -match 'marker set') { node (Join-Path $sp 'release-runway-order-queries.js') }
  else { 'QUERIES not changed: the seed did not complete' }
  exit 0
}

if ($Phase -eq 'build') {
  $fail = @(); $lines = @()
  if (-not (Test-Path 'overlay.json')) { 'ERROR: write overlay.json in the run folder first (references/narrative-overlay.md)'; exit 3 }
  $ov = node narrative-overlay.js prev.tpl.json overlay.json narrative.json --facts . --template narrative.tpl.json 2>&1 | Out-String
  $ovx = $LASTEXITCODE
  Set-Content 'overlay-out.txt' $ov -Encoding utf8
  if ($ovx -ne 0) { "OVERLAY REFUSED (exit $ovx):"; $ov.TrimEnd(); 'Fix overlay.json and run -Phase build again.'; exit 2 }
  $lines += 'OVERLAY ' + ((($ov -split "`r?`n") | Where-Object { $_.Trim() }) -join "`n  ")
  # the work order in DevOps (card 25144): maintained before the build, which lists each person's tasks in that order
  $lines += (Order) -join "`n  "

  $b = node build.js 2>&1 | Out-String; $bx = $LASTEXITCODE
  Set-Content 'build-out.txt' $b -Encoding utf8
  if ($bx -ne 0 -or $b -match 'REFUSING') {
    "BUILD REFUSED (exit $bx):"; (($b -split "`r?`n") | Where-Object { $_ -match 'REFUS|ERROR|Error|^\s{2}\S' } | Select-Object -First 25) -join "`n"
    'Fix overlay.json (or steering) and run -Phase build again.'; exit 2
  }
  if (Test-Path 'hero-cards.json') {
    $ph = node paul-help.js 2>&1 | Out-String
    Set-Content 'paul-help-out.txt' $ph -Encoding utf8
    $b = node build.js 2>&1 | Out-String; $bx = $LASTEXITCODE
    Set-Content 'build-out.txt' $b -Encoding utf8
    if ($bx -ne 0) { "BUILD REFUSED on the second build (exit $bx): $(Last $b 5)"; exit 2 }
  }
  $pl = node patch-ledger.js release-runway.html 2>&1 | Out-String
  $keep = ($b -split "`r?`n") | Where-Object { $_ -match "^(WARNING|who's in|timeline|written|awaiting release|hero|release progress|skeleton|gone fishing|Paul|tester order)" -or $_ -match 'blocker reminders' } | ForEach-Object { if ($_.Length -gt 400) { $_.Substring(0, 400) + '…' } else { $_ } }
  $lines += 'BUILD ' + ($keep -join "`n  ")
  $lines += 'LEDGER ' + (Last $pl)

  # checks: each must end with its OK line
  $checks = [ordered]@{
    'SMOKE OK' = { node smoke.js release-runway.html }
    'NOTES OK' = { node notes-test.js release-runway.html }
    'MERGE OK' = { node merge-test.js }
    'BAW OK'   = { node (Join-Path $sp 'baw-status-test.js') }
  }
  foreach ($k in $checks.Keys) {
    $o = & $checks[$k] 2>&1 | Out-String
    Set-Content ("check-" + ($k -replace ' OK', '').ToLower() + '-out.txt') $o -Encoding utf8
    if ($o -notmatch [regex]::Escape($k)) { $fail += "$k missing: $(Last $o 6)" }
  }
  $html = Get-Content 'release-runway.html' -Raw
  $sc = [regex]::Matches($html, '(?s)<script>(.*?)</script>')
  if ($sc.Count -ne 1) { $fail += "page has $($sc.Count) <script> blocks (expected 1)" }
  else { Set-Content '_c.js' $sc[0].Groups[1].Value -Encoding utf8; $pc = node --check _c.js 2>&1 | Out-String; if ($LASTEXITCODE -ne 0) { $fail += "page script does not parse: $(Last $pc 3)" }; Remove-Item '_c.js' -ErrorAction SilentlyContinue }
  $dups = [regex]::Matches($html, 'type="checkbox" id="([^"]*)"') | ForEach-Object { $_.Groups[1].Value } | Group-Object | Where-Object { $_.Count -gt 1 } | ForEach-Object { $_.Name }
  if ($dups) { $fail += "duplicate checkbox ids: $($dups -join ', ')" }
  $wk = ([regex]::Matches($html, '\b(Monday|Tuesday|Wednesday|Thursday|Friday)\b') | Group-Object Value | ForEach-Object { "$($_.Name) $($_.Count)" }) -join ', '
  $lines += "CHECKS $(if ($fail) { 'FAILED' } else { 'SMOKE OK, NOTES OK, MERGE OK, BAW OK, script parses, no duplicate ids' }); full weekday names on the page (plan is $(([datetime]$R.plan).ToString('dddd'))): $(if ($wk) { $wk } else { 'none' })"

  # Decision Queue docs for today's new decisions (step 5a): written to dq-docs, sent with one ArtifactData batch
  if (Test-Path 'dq-options.json') {
    if (-not $DqTitle) { $DqTitle = "From the Release Runway ($(([datetime]$R.plan).ToString('d MMM')))" }
    $ex = Join-Path $R.dbDir 'runwayDecisions'
    $dqArgs = @((Join-Path $sp 'dq-runway-db.js'), 'narrative.json', 'dq-options.json', $DqTitle, (Join-Path $Run 'dq-docs'))
    if (Test-Path $ex) { $dqArgs += @('--existing', $ex) }
    $w = node @dqArgs 2>(Join-Path $Run 'dq-err.txt') | Out-String
    $lines += "DQ WRITES (pass as ArtifactData batch writes, url https://claude.ai/artifact/M4kxChd56pwjKZkZ29dgL9): $($w.Trim())"
  } else { $lines += 'DQ no dq-options.json: no new decisions for the Decision Queue' }

  if (-not $SkipBaw) {
    $bw = pwsh -NoProfile -File (Join-Path $sp 'baw-refresh.ps1') 2>&1 | Out-String; $bwx = $LASTEXITCODE
    $lines += "BAW exit $bwx $($bw.Trim())"
  }
  $tail = if ($fail) { @('NOT READY:') + ($fail | ForEach-Object { "  $_" }) } else { @("READY TO PUBLISH $Run\release-runway.html") }
  Set-Content 'finish-build-out.txt' (($lines + $tail) -join "`n") -Encoding utf8
  $lines -join "`n"
  $tail -join "`n"
  exit $(if ($fail) { 2 } else { 0 })
}

# ======================= saveback
$stamp = Get-Date -Format 'yyyyMMdd-HHmm'
$done = @()
function Back([string]$name) { $p = Join-Path $sp $name; if (Test-Path $p) { Copy-Item $p "$p.bak-$stamp" -Force } }
$sfx = ''; $i = 0
while (Test-Path (Join-Path $sp "release-runway-narrative-$($R.plan)$sfx.json")) { $i++; $sfx = [string][char](97 + $i) }
Back 'release-runway.html'; Copy-Item 'release-runway.html' (Join-Path $sp 'release-runway.html') -Force; $done += 'page'
Back 'release-runway-hero.json'; Copy-Item 'hero.json' (Join-Path $sp 'release-runway-hero.json') -Force; $done += 'hero'
Copy-Item 'narrative.json' (Join-Path $sp "release-runway-narrative-$($R.plan)$sfx.json"); $done += "narrative-$($R.plan)$sfx"
if (Test-Path 'narrative.tpl.json') { Copy-Item 'narrative.tpl.json' (Join-Path $sp "release-runway-narrative-$($R.plan)$sfx.tpl.json") }
Copy-Item 'overlay.json' (Join-Path $sp "release-runway-overlay-$($R.plan)$sfx.json")
if (Test-Path 'dq-options.json') { Copy-Item 'dq-options.json' (Join-Path $sp "dq-runway-options-$($R.plan)$sfx.json") }
if ($R.review -ne 'none') {
  if (Test-Path 'dayreview.md') { $dn = "release-runway-dayreview-$($R.review).md"; if (Test-Path (Join-Path $sp $dn)) { $dn = "release-runway-dayreview-$($R.review)-$stamp.md" }; Copy-Item 'dayreview.md' (Join-Path $sp $dn); $done += 'dayreview' }
  Back 'release-runway-carryover.json'; Copy-Item 'carryover.json' (Join-Path $sp 'release-runway-carryover.json') -Force; $done += 'carryover'
}
$snap = Join-Path $sp 'release-runway-snapshot'
foreach ($f in 'cards-by-version.json', 'est.json', 'merged.json', 'open-tasks.json', 'plan-data.json', 'pr-detail.json', 'release-progress.json', 'reltasks.xml', 'rows2.xml', 'timeline.json') {
  if (Test-Path $f) { Copy-Item $f $snap -Force }
}
Set-Content (Join-Path $snap 'taken-at.txt') (Get-Date -Format s) -Encoding utf8; $done += 'snapshot'
# toolchain files the run edited (never a file someone changed in the state folder since the gather)
$names = @{ 'build.js' = 'release-runway-build.js'; 'timeline.js' = 'release-runway-timeline.js'; 'export-plan.ps1' = 'release-runway-export.ps1'; 'smoke.js' = 'release-runway-smoke.js'; 'runway-script.html' = 'release-runway-script.html'; 'runway-style.html' = 'release-runway-style.html'; 'paul.js' = 'release-runway-paul.js'; 'merged.ps1' = 'release-runway-merged.ps1'; 'gather.ps1' = 'release-runway-gather.ps1'; 'dayreview.js' = 'release-runway-dayreview.js' }
foreach ($k in $names.Keys) {
  $orig = $R.toolHashes.$k
  if (-not $orig -or -not (Test-Path $k)) { continue }
  $now = (Get-FileHash $k).Hash; $st = (Get-FileHash (Join-Path $sp $names[$k])).Hash
  if ($now -ne $orig) {
    if ($st -ne $orig) { $done += "NOT SAVED $k (the state copy changed during the run)" }
    else { Back $names[$k]; Copy-Item $k (Join-Path $sp $names[$k]) -Force; $done += "tool $k" }
  }
}
if ($BawPublished) { $m = pwsh -NoProfile -File (Join-Path $sp 'baw-refresh.ps1') -MarkPublished 2>&1 | Out-String; $done += $m.Trim() }
"SAVED BACK $($done -join ', ')"
exit 0
