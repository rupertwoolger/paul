<#
release-rollover.ps1 - roll open work forward when a release branch is released.

A release is made by committing ReleaseStage "R" on releases/<N> (NCompass also sets BuildNumber 0).
When this script first sees a release branch at "R" it:
  1. makes sure releases/<N+1> exists - `devops-link cut` from the released branch if not - and that
     it is a PR-stage branch (ReleaseStage "PR"; NCompass BuildNumber Nothing), committing that if
     the cut copied the release's values;
  2. retargets every active pull request into releases/<N> onto releases/<N+1>, except a non-feature
     branch whose name carries the release number (chore/anywhere-version-1119,
     utility/pipeline-batch-trigger-1119, docs/knowledge-union-1119): those belong to that release;
  3. records the branch in released-branches.json, so it is rolled over once - a hotfix PR raised
     against a released branch later is left alone.
On every run it also checks the source branch of every active PR whose target is at "PR": a source
branch at "R" (it merged a released branch in) builds as a release, so it is put back to PR-stage
values with a commit pushed as the bot.

Usage: pwsh -NoProfile -File release-rollover.ps1 [-WhatIf] [-Seed] [-Simulate <NC|ST>:<branch>]
  -WhatIf  report what it would do, change nothing.
  -Seed    record every branch already at "R" without acting (first run on a new machine).
  -Simulate NC:releases/1121  treat that branch as just released (stage "R"); implies -WhatIf. For the release
           runbook's dry run (release-runbook.js --dry-run --simulate), 1 Dec 2026.
Prints one JSON object: {released, cut, stageFixed, retargeted, skipped, errors}. Exit 0 ok, 1 errors.
#>
param([switch]$WhatIf, [switch]$Seed, [string]$Simulate)
if ($Simulate) { $WhatIf = $true }
$ErrorActionPreference = 'Stop'
$state = $PSScriptRoot
$stateFile = Join-Path $state 'released-branches.json'
$env:PATH = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:PATH"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$auth = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$($env:DEVOPS_LINK_PAT)")) }
$org = 'https://findesolutions.visualstudio.com'
$latin1 = [Text.Encoding]::Latin1   # byte-preserving round trip: the files' other bytes are never touched

$repos = @(
  @{ key = 'NC'; worktree = 'C:\Work\nc-agent'; project = 'NCompass Advanced Retail'; repo = 'NCompass Advanced Retail'
     file = 'Libraries/NCompassLib/modGlobal.vb'; prefix = 'releases/'; buildNumberNothing = $true },
  @{ key = 'ST'; worktree = 'C:\Work\st-agent'; project = 'Magento Sync Tool'; repo = 'Magento Sync Tool'
     file = 'MagentoAPILink.Common/ModGlobal.vb'; prefix = 'releases/51.'; buildNumberNothing = $false }
)

$out = [ordered]@{ released = @(); cut = @(); stageFixed = @(); retargeted = @(); skipped = @(); errors = @() }
$known = @{}
if (Test-Path $stateFile) { (Get-Content $stateFile -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $known[$_.Name] = @($_.Value) } }

function Get-Stage($wt, $ref, $file) {
  $t = (git -C $wt show "origin/${ref}:$file" 2>$null) -join "`n"
  if (-not $t) { return $null }
  ([regex]::Match($t, 'Const ReleaseStage As String = "(.*?)"')).Groups[1].Value
}
function Get-Number($name, $prefix) {   # releases/1120 -> 1120 ; releases/51.11.20 -> 1120
  $v = $name.Substring($prefix.Length) -replace '\.', ''
  if ($v -match '^\d{4}$') { [int]$v } else { $null }
}
function Get-NextName($n, $prefix) {
  $maj = [math]::Floor($n / 100); $min = $n % 100 + 1
  if ($min -gt 99) { $maj++; $min = 0 }
  $num = $maj * 100 + $min
  if ($prefix -eq 'releases/') { "releases/$num" } else { "releases/51.$maj.$('{0:D2}' -f $min)" }
}
function Get-Version($n) { "$([math]::Floor($n / 100)).$('{0:D2}' -f ($n % 100))" }

# Put a branch back to PR-stage values: ReleaseStage "PR", and (NCompass) BuildNumber Nothing.
function Set-PrStage($r, $branch, $why) {
  if ($WhatIf) { return "would fix" }
  $tmp = "C:\Work\tmp-stage-$([guid]::NewGuid().ToString('N').Substring(0,8))"
  git -C $r.worktree fetch origin $branch --quiet 2>$null
  git -C $r.worktree worktree add --detach $tmp "origin/$branch" 2>$null | Out-Null
  try {
    $path = Join-Path $tmp $r.file
    $text = $latin1.GetString([IO.File]::ReadAllBytes($path))
    $new = [regex]::Replace($text, '(Public Const ReleaseStage As String = )"R"', '$1"PR"')
    if ($r.buildNumberNothing) { $new = [regex]::Replace($new, '(Public ReadOnly BuildNumber As Integer\? = )0\b', '${1}Nothing') }
    if ($new -eq $text) { return "nothing to change" }
    [IO.File]::WriteAllBytes($path, $latin1.GetBytes($new))
    git -C $tmp -c user.name=Cocoder -c user.email=cocoding@findesolutions.com commit -q -am "Release stage back to PR on $branch - $why" | Out-Null
    $helper = '!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f'
    git -C $tmp -c credential.helper= -c "credential.helper=$helper" push -q origin "HEAD:$branch" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "push to $branch failed" }
    return (git -C $tmp rev-parse --short HEAD)
  } finally { git -C $r.worktree worktree remove --force $tmp 2>$null | Out-Null }
}

foreach ($r in $repos) {
  try {
    git -C $r.worktree fetch origin --prune --quiet 2>$null
    $branches = git -C $r.worktree branch -r --list "origin/$($r.prefix)*" | ForEach-Object { $_.Trim() -replace '^origin/', '' } |
      Where-Object { Get-Number $_ $r.prefix } | Sort-Object { Get-Number $_ $r.prefix }
    $stages = @{}; foreach ($b in $branches) { $stages[$b] = Get-Stage $r.worktree $b $r.file }
    if ($Simulate -and $Simulate -like "$($r.key):*") { $sb = $Simulate.Substring($r.key.Length + 1); if ($stages.ContainsKey($sb)) { $stages[$sb] = 'R' } else { $out.errors += "$($r.key): -Simulate branch $sb is not on origin" } }
    if (-not $known.ContainsKey($r.key)) { $known[$r.key] = @() }
    $base = "$org/$([uri]::EscapeDataString($r.project))/_apis/git/repositories/$([uri]::EscapeDataString($r.repo))/pullrequests"

    foreach ($b in $branches | Where-Object { $stages[$_] -eq 'R' -and $known[$r.key] -notcontains $_ }) {
      if ($Seed) { $known[$r.key] += $b; continue }
      $n = Get-Number $b $r.prefix; $next = Get-NextName $n $r.prefix
      $out.released += "$($r.key) $b"
      # 1. the next release branch
      if ($branches -notcontains $next) {
        $ver = Get-Version ($n + 0); $nextVer = Get-Version (Get-Number $next $r.prefix)
        if ($WhatIf) { $out.cut += "$($r.key) would cut $next from $b" }
        else {
          Push-Location $r.worktree
          try { $res = devops-link cut $nextVer 2>&1 | Out-String } finally { Pop-Location }
          if ($LASTEXITCODE -ne 0) { throw "devops-link cut $nextVer failed: $res" }
          git -C $r.worktree fetch origin --quiet 2>$null
          $out.cut += "$($r.key) $next from $b"
        }
      }
      if (-not $WhatIf -and (Get-Stage $r.worktree $next $r.file) -eq 'R') {
        $c = Set-PrStage $r $next "a new release branch is a PR-stage branch until it is released"
        $out.stageFixed += "$($r.key) $next ($c)"
      }
      # 2. retarget
      $num = Get-Number $b $r.prefix
      $prs = (Invoke-RestMethod -Headers $auth "${base}?searchCriteria.status=active&searchCriteria.targetRefName=refs/heads/$b&`$top=500&api-version=7.0").value
      foreach ($pr in $prs) {
        $src = $pr.sourceRefName -replace '^refs/heads/', ''
        if ($src -notlike 'feature/*' -and $src -match "$num|$($b.Substring($r.prefix.Length))") { $out.skipped += "$($r.key) PR $($pr.pullRequestId) $src (belongs to $b)"; continue }
        if ($WhatIf) { $out.retargeted += "$($r.key) PR $($pr.pullRequestId) would go $b -> $next"; continue }
        $body = @{ targetRefName = "refs/heads/$next" } | ConvertTo-Json
        $res = Invoke-RestMethod -Method Patch -Headers $auth -ContentType 'application/json' -Body $body "$base/$($pr.pullRequestId)?api-version=7.0"
        if ($res.targetRefName -eq "refs/heads/$next") { $out.retargeted += "$($r.key) PR $($pr.pullRequestId) $b -> $next" }
        else { $out.errors += "$($r.key) PR $($pr.pullRequestId) still targets $($res.targetRefName)" }
      }
      if (-not $WhatIf) { $known[$r.key] += $b }
    }

    # 3. every run: no source branch at R may target a PR-stage branch
    if (-not $Seed) {
      git -C $r.worktree fetch origin --prune --quiet 2>$null
      $all = (Invoke-RestMethod -Headers $auth "${base}?searchCriteria.status=active&`$top=1000&api-version=7.0").value
      foreach ($pr in $all) {
        $tgt = $pr.targetRefName -replace '^refs/heads/', ''; $src = $pr.sourceRefName -replace '^refs/heads/', ''
        $tStage = if ($stages.ContainsKey($tgt)) { $stages[$tgt] } else { Get-Stage $r.worktree $tgt $r.file }
        if ($tStage -eq 'R') { continue }   # a hotfix into a released branch may carry its stage
        if ((Get-Stage $r.worktree $src $r.file) -eq 'R') {
          $c = Set-PrStage $r $src "PR $($pr.pullRequestId) targets $tgt, a PR-stage branch; a released branch was merged in"
          $out.stageFixed += "$($r.key) $src (PR $($pr.pullRequestId)) $c"
        }
      }
    }
  } catch { $out.errors += "$($r.key): $($_.Exception.Message)" }
}

if (-not $WhatIf) { $known | ConvertTo-Json | Set-Content -Encoding utf8 $stateFile }
$out | ConvertTo-Json -Compress
if ($out.errors.Count) { exit 1 } else { exit 0 }
