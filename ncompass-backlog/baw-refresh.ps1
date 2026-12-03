# BAW Development Status - the whole refresh in one script, no model needed unless something changed
# (2 Nov 2026, runway token optimisation item 1).
#   pwsh -NoProfile -File baw-refresh.ps1                 gather, build, test, compare with the last published page
#   pwsh -NoProfile -File baw-refresh.ps1 -MarkPublished  after a successful publish: record what is now live
# Prints ONE line (also appended to baw-refresh.log). Exit codes:
#   0 = unchanged: publish nothing
#   1 = changed: publish baw-status.html to https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7, then run -MarkPublished
#   2 = cards with no customer summary: the line lists them; write summaries, run again, then publish
#   3 = error (gather, build or BAW test failed): publish nothing; the detail is in baw-refresh-detail.txt
# Detail (gather and build output) goes to baw-refresh-detail.txt, never to the console.
param([switch]$MarkPublished)
# Retired 2 Dec 2026 at Sam Newsome's direction: while baw-retired.json exists, do nothing (the cron and the Release Runway
# both call this script). Bring it back: delete baw-retired.json - see the memory note ncompass-baw-status-page.
if (Test-Path (Join-Path $PSScriptRoot 'baw-retired.json')) { Write-Output 'BAW page retired 2 Dec 2026 (Sam Newsome) - nothing refreshed or published'; exit 0 }
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$log = Join-Path $sp 'baw-refresh.log'
$detail = Join-Path $sp 'baw-refresh-detail.txt'
$page = Join-Path $sp 'baw-status.html'
$published = Join-Path $sp 'baw-status.published.html'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"

function Done([string]$line, [int]$code) {
  $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm'
  Add-Content -Path $log -Value "$stamp exit $code $line" -Encoding utf8
  Write-Output $line
  exit $code
}

if ($MarkPublished) {
  if (-not (Test-Path $page)) { Done 'BAW ERROR: no baw-status.html to mark as published' 3 }
  Copy-Item $page $published -Force
  Done 'BAW marked published' 0
}

Set-Content -Path $detail -Value "baw-refresh $(Get-Date -Format s)" -Encoding utf8
if (Test-Path $page) { Copy-Item $page (Join-Path $sp 'baw-status.prev.html') -Force }

# 1. gather (it changes the location to the agent worktree; everything below uses absolute paths)
$g = & (Join-Path $sp 'baw-status-gather.ps1') 2>&1 | Out-String
Add-Content -Path $detail -Value $g -Encoding utf8
$fresh = ([regex]::Matches($g, 'fresh=True')).Count
if ($fresh -lt 2 -or $g -match 'NO CARDS') { Done "BAW ERROR gather: $((($g -split "`n") | Where-Object { $_ -match 'exit|fresh|NO CARDS|MISSING' }) -join ' / ')" 3 }

# 2. build
$b = & node (Join-Path $sp 'baw-status-build.js') 2>&1 | Out-String
$bx = $LASTEXITCODE
Add-Content -Path $detail -Value $b -Encoding utf8
if ($bx -eq 2) {
  $miss = (($b -split "`n") | Where-Object { $_ -match '^\s{2}\S' } | ForEach-Object { $_.Trim() }) -join '; '
  Done "BAW NEEDS SUMMARIES (write them, run again, then publish): $miss" 2
}
if ($bx -ne 0) { Done "BAW ERROR build exit $bx (see baw-refresh-detail.txt)" 3 }

# 3. the stage-order test
$t = & node (Join-Path $sp 'baw-status-test.js') 2>&1 | Out-String
Add-Content -Path $detail -Value $t -Encoding utf8
if ($t -notmatch 'BAW OK') { Done "BAW ERROR test: $((($t -split "`n") | Select-Object -First 3) -join ' / ')" 3 }

# 4. compare with what is live
$c = & node (Join-Path $sp 'baw-refresh-compare.js') $page $published 2>&1 | Out-String
$cx = $LASTEXITCODE
Done $c.Trim() $cx
