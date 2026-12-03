# Removes per-card checkouts under config.worktreeTidy.root once their card's pull requests are all
# completed or abandoned. Run from tick.ps1 (PATH and DEVOPS_LINK_PAT already set). -DryRun reports only.
# Writes tick\tidy.json and prints one summary line.
param([switch]$DryRun)
$H = "$env:USERPROFILE\.claude\ncompass-backlog"
$cfg = (Get-Content "$H\config.json" -Raw | ConvertFrom-Json).worktreeTidy
$root = $cfg.root
$keep = @($cfg.keep)
$cardCache = @{}
$results = @()

function Get-Card([string]$id) {
  if (-not $cardCache.ContainsKey($id)) {
    $json = devops-link card $id 2>$null
    $cardCache[$id] = if ($json) { try { $json | Out-String | ConvertFrom-Json } catch { $null } } else { $null }
  }
  $cardCache[$id]
}

Get-ChildItem $root -Directory | Where-Object { $keep -notcontains $_.Name } | ForEach-Object {
  $d = $_.FullName
  $r = [ordered]@{ name = $_.Name; action = 'kept'; reason = '' }
  $marker = Join-Path $d '.git'
  $branch = if (Test-Path $marker) { git -C $d rev-parse --abbrev-ref HEAD 2>$null } else { '' }
  # Card ids come from the folder name (nc-22452, was-21057) and a feature/<id>-... branch - never a releases/ branch
  $ids = @(@([regex]::Matches($_.Name, '-(\d{3,5})(?=-|$)')) + @([regex]::Matches("$branch", '^feature/(\d{3,5})(?=[-_]|$)')) |
    ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique)

  if (-not (Test-Path $marker)) { $r.reason = 'not a git checkout' }
  elseif ((Get-Item $marker -Force).PSIsContainer) { $r.reason = 'a full clone, not a worktree' }
  # A worktree created or moved in the last 24 h may be in use by an agent even when clean and on origin
  # (20066 on 2 Nov: recreated at 09:20 for a fix round on a completed PR, removed mid-task at 09:24)
  elseif (($hl = Join-Path ((Get-Content $marker -Raw) -replace '^gitdir:\s*', '').Trim() 'logs\HEAD') -and (Test-Path $hl) -and
          ((Get-Item $hl).LastWriteTime -gt (Get-Date).AddHours(-24))) { $r.reason = 'HEAD moved in the last 24 h (may be in use)' }
  elseif ((git -C $d status --porcelain 2>$null | Measure-Object).Count -gt 0) { $r.reason = 'uncommitted or untracked files' }
  elseif ((git -C $d branch -r --contains HEAD 2>$null | Measure-Object).Count -eq 0) { $r.reason = 'HEAD is not on origin' }
  # Rupert, 2 Dec 2026: a clean, pushed worktree untouched for idleDays (14) goes whatever its PR state - recreating it
  # from origin takes a minute, and 120+ open PRs had filled the disk. Last activity = the HEAD log (commit, checkout,
  # reset); never the index, which `git status` above rewrites on every run.
  elseif (($gd = ((Get-Content $marker -Raw) -replace '^gitdir:\s*', '').Trim()) -and (Test-Path (Join-Path $gd 'logs\HEAD')) -and
          ($idle = ((Get-Date) - (Get-Item (Join-Path $gd 'logs\HEAD')).LastWriteTime).TotalDays) -ge $(if ($cfg.idleDays) { $cfg.idleDays } else { 14 })) {
    $why = "clean, on origin and untouched for $([int]$idle) days"
    if ($DryRun) { $r.action = 'would-remove'; $r.reason = $why }
    else {
      $common = git -C $d rev-parse --path-format=absolute --git-common-dir 2>$null
      git --git-dir="$common" worktree remove --force --force "$d" 2>&1 | Out-Null
      if (Test-Path $d) { cmd /c "rd /s /q `"\\?\$d`"" 2>$null; git --git-dir="$common" worktree prune }
      if (Test-Path $d) { $r.action = 'failed'; $r.reason = 'could not delete the folder (file in use?)' }
      else { $r.action = 'removed'; $r.reason = $why }
    }
  }
  elseif ($ids.Count -eq 0) { $r.reason = 'no card id in folder or branch name' }
  else {
    $cards = @($ids | ForEach-Object { [pscustomobject]@{ id = $_; card = (Get-Card $_) } })
    $unread = @($cards | Where-Object { -not $_.card })
    $prs = @($cards | Where-Object { $_.card } | ForEach-Object { $_.card.pullRequests } | Where-Object { $_ })
    $inProgress = @($cards | Where-Object { $_.card -and ("$($_.card.tags)" -match 'cocoder-in-progress') })
    if ($unread.Count -gt 0) { $r.reason = "card $($unread[0].id) could not be read" }
    elseif ($inProgress.Count -gt 0) { $r.reason = "card $($inProgress[0].id) is cocoder-in-progress" }
    elseif ($prs.Count -eq 0) { $r.reason = 'card has no pull request yet' }
    elseif (@($prs | Where-Object { $_.status -notin 'completed', 'abandoned' }).Count -gt 0) { $r.reason = 'a pull request is still active' }
    elseif ($DryRun) { $r.action = 'would-remove'; $r.reason = "PRs $(($prs.id | Sort-Object -Unique) -join ', ') closed" }
    else {
      $common = git -C $d rev-parse --path-format=absolute --git-common-dir 2>$null
      git --git-dir="$common" worktree remove --force --force "$d" 2>&1 | Out-Null
      if (Test-Path $d) { cmd /c "rd /s /q `"\\?\$d`"" 2>$null; git --git-dir="$common" worktree prune }
      if (Test-Path $d) { $r.action = 'failed'; $r.reason = 'could not delete the folder (file in use?)' }
      else { $r.action = 'removed'; $r.reason = "PRs $(($prs.id | Sort-Object -Unique) -join ', ') closed" }
    }
  }
  $results += [pscustomobject]$r
}

$free = [math]::Round((Get-PSDrive ($root.Substring(0, 1))).Free / 1GB, 1)
[ordered]@{ checkedAt = (Get-Date).ToString('o'); dryRun = [bool]$DryRun; freeGB = $free; results = $results } |
  ConvertTo-Json -Depth 4 | Set-Content "$H\tick\tidy.json" -Encoding utf8
$done = @($results | Where-Object { $_.action -in 'removed', 'would-remove' })
$failed = @($results | Where-Object { $_.action -eq 'failed' })
"tidy {0} {1}: {2}; failed {3}; free {4} GB" -f ($(if ($DryRun) { 'would remove' } else { 'removed' })), $done.Count, (($done.name) -join ' '), $failed.Count, $free
