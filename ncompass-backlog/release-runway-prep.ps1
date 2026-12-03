# Release Runway - everything mechanical before the narrative, in two calls (2 Nov 2026, token optimisation item 2).
#   pwsh -NoProfile -File release-runway-prep.ps1 -Phase gather [-Plan yyyy-MM-dd] [-Now HH:mm] [-Review yyyy-MM-dd|none] [-ReviewArgs '--from 10:04']
#       -> makes the run folder triage-tmp\runway-<plan>[b|c...], copies the toolchain under its scratch names, runs the
#          gather, join, merged, diff, export, actuals, dayevents and Paul's inputs, fetches git. Prints the run folder,
#          the db folder and the ArtifactData reads to make next (about 10 lines). Detail goes to *-out.txt in the run folder.
#   pwsh -NoProfile -File release-runway-prep.ps1 -Phase analyse -Run <run folder>
#       -> converts the db reads, runs dayreview, timeline, paul.js and the overlay facts, then prints the digest
#          (anomalies first) and the skeleton of the previous narrative. This is what the model reads.
# Read-only towards DevOps and the artifacts; it writes only inside the run folder (and the db folder under %LOCALAPPDATA%\Temp).
param(
  [Parameter(Mandatory = $true)][ValidateSet('gather', 'analyse')][string]$Phase,
  [string]$Plan,
  [string]$Run,
  [string]$Now,
  [string]$Review,
  [string]$ReviewArgs,
  [string]$Tag          # appended to the run folder name (tests: -Tag -test)
)
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$cfg = Get-Content (Join-Path $sp 'config.json') -Raw | ConvertFrom-Json
$wt = if ($cfg.worktree) { $cfg.worktree } else { 'C:\Work\nc-agent' }
$ukNow = Get-Date

function Run-To([string]$label, [string]$file, [scriptblock]$sb) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $o = & $sb 2>&1 | Out-String
  Set-Content -Path (Join-Path $Run $file) -Value $o -Encoding utf8
  $script:timings += "$label $([int]$sw.Elapsed.TotalSeconds)s"
  return $o
}

if ($Phase -eq 'gather') {
  # ---- the plan date: the next working day; a run before noon on a working day plans that day (a late refresh)
  if (-not $Plan) {
    $d = $ukNow.Date
    if ($ukNow.Hour -ge 12 -or $d.DayOfWeek -in 'Saturday', 'Sunday') { do { $d = $d.AddDays(1) } while ($d.DayOfWeek -in 'Saturday', 'Sunday') }
    $Plan = $d.ToString('yyyy-MM-dd')
  }
  $base = Join-Path $sp "triage-tmp\runway-$Plan$Tag"
  $Run = $base; $n = 0
  while (Test-Path $Run) { $n++; $Run = $base + [char](97 + $n) }
  New-Item -ItemType Directory -Path (Join-Path $Run 'prev') -Force | Out-Null
  $script:timings = @()

  # ---- the toolchain, under the names the scripts expect of each other
  $copies = [ordered]@{
    'release-runway-gather.ps1' = 'gather.ps1'; 'release-runway-timeline.js' = 'timeline.js'; 'release-runway-merged.ps1' = 'merged.ps1'
    'release-runway-diff.js' = 'diff.js'; 'release-runway-actuals.ps1' = 'actuals.ps1'; 'release-runway-dayevents.ps1' = 'dayevents.ps1'
    'release-runway-dayreview.js' = 'dayreview.js'; 'release-runway-steering.json' = 'steering.json'; 'release-runway-carryover.json' = 'carryover.json'
    'release-runway-get-prs.ps1' = 'get-prs.ps1'; 'release-runway-join.ps1' = 'join.ps1'; 'release-runway-export.ps1' = 'export-plan.ps1'
    'release-runway-build.js' = 'build.js'; 'release-runway-patch-ledger.js' = 'patch-ledger.js'; 'release-runway-smoke.js' = 'smoke.js'
    'release-runway-notes-test.js' = 'notes-test.js'; 'release-runway-merge-test.js' = 'merge-test.js'; 'release-runway-script.html' = 'runway-script.html'
    'release-runway-style.html' = 'runway-style.html'; 'release-runway-paul.js' = 'paul.js'; 'release-runway-paul-help.js' = 'paul-help.js'
    'release-runway-hero.json' = 'hero.json'; 'release-runway-digest.js' = 'digest.js'; 'release-runway-narrative-overlay.js' = 'narrative-overlay.js'
    'release-runway.html' = 'plan-page.html'
  }
  $missing = @()
  foreach ($k in $copies.Keys) { $src = Join-Path $sp $k; if (Test-Path $src) { Copy-Item $src (Join-Path $Run $copies[$k]) -Force } else { $missing += $k } }
  Copy-Item (Join-Path $sp 'release-runway-snapshot\*') (Join-Path $Run 'prev') -Force
  $narrs = Get-ChildItem $sp -Filter 'release-runway-narrative-*.json' | Where-Object { $_.Name -match '^release-runway-narrative-\d{4}-\d{2}-\d{2}[a-z]?\.json$' } | Sort-Object Name
  $tpls = Get-ChildItem $sp -Filter 'release-runway-narrative-*.tpl.json' | Sort-Object Name
  $lastN = $narrs | Select-Object -Last 1; $lastT = $tpls | Select-Object -Last 1
  Copy-Item $lastN.FullName (Join-Path $Run 'plan-narrative.json')
  if ($lastT) { Copy-Item $lastT.FullName (Join-Path $Run 'prev.tpl.json') } else { $missing += 'narrative template (.tpl.json)' }
  $prevPlan = (Get-Content $lastN.FullName -Raw | ConvertFrom-Json).planDate

  # ---- the day under review: the previous plan's day, once it has started and is not the day being planned
  if (-not $Review) { $Review = if ($prevPlan -and $prevPlan -lt $Plan -and $prevPlan -le $ukNow.ToString('yyyy-MM-dd')) { $prevPlan } else { 'none' } }
  $reviewNow = $true
  if ($Review -ne 'none') {
    # a late run (the morning after) leaves --now off: work started this morning would be credited to the day under review
    if ($ukNow.ToString('yyyy-MM-dd') -gt $Review) { $reviewNow = $false }
    # a plan that itself went out late on its own day is judged only from its publish time
    if (-not $ReviewArgs) {
      $page = Get-Content (Join-Path $Run 'plan-page.html') -Raw
      $m = [regex]::Match($page, 'Last updated: (?:<time[^>]*>)?\w{3} (\d{1,2}) (\w{3}),? (\d{2}:\d{2})')
      if ($m.Success) {
        $rd = [datetime]::ParseExact($Review, 'yyyy-MM-dd', $null)
        if ([int]$m.Groups[1].Value -eq $rd.Day -and $m.Groups[2].Value -eq $rd.ToString('MMM', [Globalization.CultureInfo]::GetCultureInfo('en-GB')) -and $m.Groups[3].Value -gt '09:00') { $ReviewArgs = "--from $($m.Groups[3].Value)" }
      }
    }
  }

  # ---- the gather and everything that only needs DevOps / git
  Push-Location $Run
  $g = Run-To 'gather' 'gather-out.txt' { & (Join-Path $Run 'gather.ps1') }
  Set-Location $Run
  $null = Run-To 'join' 'join-out.txt' { & (Join-Path $Run 'join.ps1') }
  Set-Location $Run
  $mo = Run-To 'merged' 'merged-out.txt' { & (Join-Path $Run 'merged.ps1') }
  Set-Location $Run
  $null = Run-To 'diff' 'diff-out.txt' { node diff.js }
  $eo = Run-To 'export' 'export-out.txt' { Set-Location $Run; & (Join-Path $Run 'export-plan.ps1') }
  Set-Location $Run
  $ao = Run-To 'actuals' 'actuals-out.txt' { & (Join-Path $Run 'actuals.ps1') }
  Set-Location $Run
  if ($Review -ne 'none') { $null = Run-To 'dayevents' 'dayevents-out.txt' { & (Join-Path $Run 'dayevents.ps1') -Day $Review }; Set-Location $Run }
  $null = Run-To 'paul-inputs' 'paul-inputs-out.txt' {
    Set-Location $wt
    devops-link inbox 1> (Join-Path $Run 'paul-inbox.json'); "inbox $LASTEXITCODE"
    devops-link query --id $cfg.savedQueryId --fields "Custom.CodingVersion,Microsoft.VSTS.Common.Priority" 1> (Join-Path $Run 'paul-query.json'); "query $LASTEXITCODE"
    $q = Join-Path $sp 'questions-latest.json'; if (Test-Path $q) { Copy-Item $q (Join-Path $Run 'paul-questions.json') } else { 'no questions-latest.json' }
  }
  $null = Run-To 'git-fetch' 'git-out.txt' { git -C $wt fetch origin --quiet; "fetch $LASTEXITCODE" }
  Pop-Location

  # ---- the tester's pace: mean estimated minutes closed over the last 10 working days that closed any
  $pace = $null
  $days = [regex]::Matches($ao, '(\d{4}-\d{2}-\d{2})\s+\w{3}\s+tests\s+\d+\s+estimated\s+(\d+) min') | ForEach-Object { [int]$_.Groups[2].Value } | Where-Object { $_ -gt 0 }
  if ($days) { $last = @($days | Select-Object -Last 10); $pace = [int](($last | Measure-Object -Average).Average) }
  $st = Get-Content (Join-Path $Run 'steering.json') -Raw | ConvertFrom-Json
  Set-Content (Join-Path $Run 'pace.txt') "$pace est. min/day (mean of the last $(@($last).Count) days that closed tests; steering testerPace $($st.timelineDefaults.capacity.testerPace))" -Encoding utf8

  $dbDir = Join-Path "$env:LOCALAPPDATA\Temp\release-runway-db" (Split-Path $Run -Leaf)
  if (Test-Path $dbDir) { Remove-Item $dbDir -Recurse -Force }
  New-Item -ItemType Directory -Path $dbDir -Force | Out-Null
  $th = @{}
  foreach ($k in 'build.js', 'timeline.js', 'export-plan.ps1', 'smoke.js', 'runway-script.html', 'runway-style.html', 'paul.js', 'merged.ps1', 'gather.ps1', 'dayreview.js') { $p = Join-Path $Run $k; if (Test-Path $p) { $th[$k] = (Get-FileHash $p).Hash } }
  @{ toolHashes = $th; plan = $Plan; review = $Review; reviewNow = $reviewNow; reviewArgs = $ReviewArgs; now = $Now; dbDir = $dbDir; prevPlan = $prevPlan; base = $lastN.Name; template = $(if ($lastT) { $lastT.Name } else { $null }); pace = $pace; startedAt = $ukNow.ToString('s') } |
    ConvertTo-Json | Set-Content (Join-Path $Run 'run.json') -Encoding utf8

  $fresh = ([regex]::Matches($g, 'fresh=True')).Count; $stale = ([regex]::Matches($g, 'fresh=False')).Count
  "RUN $Run"
  "PLAN $Plan ($(([datetime]$Plan).ToString('ddd d MMM'))) | review $Review $ReviewArgs$(if ($Review -ne 'none' -and -not $reviewNow) { ' (late run: no --now)' }) | base $($lastN.Name)"
  "GATHER fresh $fresh, stale $stale | $((($mo -split "`n") | Where-Object { $_ -match '^merged\.json' }) -join '')"
  "EXPORT $((($eo -split "`n") | Where-Object { $_ -match '^(reviews|david|merges ready)' } | ForEach-Object { $_.Trim() }) -join ' | ')"
  "TIMINGS $($script:timings -join ', ')"
  if ($missing) { "MISSING $($missing -join ', ')" }
  "NEXT read the page databases into $dbDir with ArtifactData out_dir (all in one turn), then run -Phase analyse -Run `"$Run`":"
  "  list absences + list notes   url https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7"
  "  list answers (query.limit 1000) + list runwayDecisions   url https://claude.ai/artifact/M4kxChd56pwjKZkZ29dgL9"
  exit 0
}

# ======================= analyse
if (-not $Run -or -not (Test-Path (Join-Path $Run 'run.json'))) { "ERROR: -Run must be a folder made by -Phase gather"; exit 3 }
$R = Get-Content (Join-Path $Run 'run.json') -Raw | ConvertFrom-Json
$script:timings = @()
Push-Location $Run
$null = Run-To 'convert' 'convert-out.txt' { node digest.js --plan $R.plan --db $R.dbDir --convert --quiet }
if ($R.review -ne 'none') {
  $a = @('dayreview.js', '--page', 'plan-page.html', '--events', 'day-events.json', '--narrative', 'plan-narrative.json', '--then', 'prev/open-tasks.json')
  if ($R.reviewNow) { $a += @('--now', 'open-tasks.json') }
  $a += @('--est', 'prev/est.json', '--notes', 'notes.json', '--steering', 'steering.json', '--carry', 'carryover.json', '--prs', 'pr-detail.json')
  if ($R.pace) { $a += @('--pace', [string]$R.pace) }
  if ($R.reviewArgs) { $a += ($R.reviewArgs -split ' ') }
  $null = Run-To 'dayreview' 'dayreview-out.txt' { node @a }
}
$tl = @('timeline.js', '--date', $R.plan); if ($R.now) { $tl += @('--now', $R.now) }
$null = Run-To 'timeline' 'timeline-out.txt' { node @tl }
$null = Run-To 'paul' 'paul-out.txt' { node paul.js }
$null = Run-To 'facts' 'facts.txt' { node narrative-overlay.js --facts . --plan $R.plan }
$sk = Run-To 'skeleton' 'skeleton.txt' { node narrative-overlay.js --skeleton prev.tpl.json }
$dg = node digest.js --plan $R.plan --review $R.review --db $R.dbDir 2>&1 | Out-String
Set-Content -Path (Join-Path $Run 'digest.txt') -Value $dg -Encoding utf8
Pop-Location
$dg.TrimEnd()
"TIMINGS $($script:timings -join ', ')"
"=== SKELETON of the previous narrative (prev.tpl.json; write the overlay against these ids) ==="
$sk.TrimEnd()
exit 0
