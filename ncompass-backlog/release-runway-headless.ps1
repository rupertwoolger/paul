# Release Runway and BAW refresh without an interactive session (2 Nov 2026, token optimisation items 1 and 4).
# Task Scheduler runs this (release-runway-register-tasks.ps1 registers it; nothing is registered by default).
#   -Mode evening   the full run: headless `claude -p` on Opus in the state folder builds and checks the page and writes the
#                   records; then a small Haiku session publishes it and this script saves back. The hand-back (capped at
#                   1,500 characters) goes to release-runway-last-report.md, one line per session to release-runway-headless.log
#   -Mode baw       baw-refresh.ps1 first, with no model at all; only a change starts one: exit 1 -> Haiku publishes the page,
#                   exit 2 -> Opus writes the customer summaries (the customer reads them), then Haiku publishes
#   -Mode publish   -Url -File -Label: publish one page through a Haiku session (view the live version, then publish)
#   -Mode smoke     a harmless check of auth, the working folder, tool permissions and the Artifact tools (no publish)
#   -Test           evening only: build in a -hltest run folder, publish to a scratch artifact (deleted afterwards),
#                   write no records, no save-back, no BAW
# Why a separate publisher: a session that did not publish the live version must Read every line of it before a changed
# page is accepted (2 Nov 2026 test: refused, then about 320k characters to read). Haiku does that read, not the Opus run.
# Never writes credentials: the CLI uses the signed-in claude.ai account; DEVOPS_LINK_PAT is read from the user environment
# by the scripts at run time.
param(
  [Parameter(Mandatory = $true)][ValidateSet('evening', 'baw', 'smoke', 'publish')][string]$Mode,
  [string]$Url,
  [string]$File,
  [string]$Label,
  [string]$Extra,
  [decimal]$MaxBudgetUsd = 0,
  [switch]$Test
)
$ErrorActionPreference = 'Continue'
$sp = $PSScriptRoot
$skill = Join-Path $HOME '.claude\skills\release-runway'
$log = Join-Path $sp 'release-runway-headless.log'
$runs = Join-Path $sp 'triage-tmp\headless'
New-Item -ItemType Directory -Path $runs -Force | Out-Null
$db = Join-Path "$env:LOCALAPPDATA\Temp" 'release-runway-db'
New-Item -ItemType Directory -Path $db -Force | Out-Null
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
# a launch from inside a Claude Code session would otherwise be treated as a nested session
Remove-Item Env:CLAUDECODE -ErrorAction SilentlyContinue
Remove-Item Env:CLAUDE_CODE_ENTRYPOINT -ErrorAction SilentlyContinue
$RUNWAY = 'https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7'
$BAW = 'https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7'
$perm = (Get-Content (Join-Path $sp 'release-runway-headless-settings.json') -Raw | ConvertFrom-Json).permissions

function Log([string]$line) { Add-Content -Path $log -Value "$(Get-Date -Format 'yyyy-MM-dd HH:mm') $Mode $line" -Encoding utf8 }
function Find-Claude {
  if ($env:CLAUDE_EXE -and (Test-Path $env:CLAUDE_EXE)) { return $env:CLAUDE_EXE }
  $c = Get-ChildItem (Join-Path $HOME '.vscode\extensions') -Directory -Filter 'anthropic.claude-code-*' -ErrorAction SilentlyContinue |
    Sort-Object { [version](($_.Name -replace '^anthropic\.claude-code-', '') -replace '-.*$', '') } -Descending |
    ForEach-Object { Join-Path $_.FullName 'resources\native-binary\claude.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($c) { return $c }
  $g = Get-Command claude -ErrorAction SilentlyContinue
  if ($g) { return $g.Source }
  return $null
}
$exe = Find-Claude
if (-not $exe) { Log 'ERROR no claude CLI found (set CLAUDE_EXE)'; exit 3 }

# One headless session. The allow list goes in as --allowedTools: under --permission-mode dontAsk a --settings file
# did not grant the Artifact tools (2 Nov 2026 smoke test). Anything not allowed is refused, never prompted.
function Invoke-Claude([string]$model, [string]$prompt, [decimal]$budget, [string]$tag, [string[]]$tools) {
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  if (-not $tools) { $tools = @($perm.allow) }
  $a = @('-p', $prompt, '--model', $model, '--output-format', 'json', '--permission-mode', 'dontAsk', '--allowedTools') + $tools +
    @('--disallowedTools') + @($perm.deny) + @('--add-dir', 'C:\Work\nc-agent', '--add-dir', $db, '--add-dir', $skill)
  if ($budget -gt 0) { $a += @('--max-budget-usd', [string]$budget) }
  Push-Location $sp
  $raw = & $exe @a 2>&1 | Out-String
  $code = $LASTEXITCODE
  Pop-Location
  Set-Content -Path (Join-Path $runs "$Mode-$tag-$stamp.json") -Value $raw -Encoding utf8
  $j = $null
  try { $j = ($raw.Substring($raw.IndexOf('{'))) | ConvertFrom-Json } catch { }
  if (-not $j) { Log "ERROR $tag exit $code, no JSON result: $(($raw.Substring(0, [Math]::Min(300, $raw.Length))) -replace "`r?`n", ' ')"; return $null }
  $res = [string]$j.result
  Log ("{0} {1} exit {2} turns {3} cost {4:N2} USD {5}s session {6} | {7}" -f $tag, $model, $code, $j.num_turns, [decimal]$j.total_cost_usd, [int]($j.duration_ms / 1000), $j.session_id, (($res -replace "`r?`n", ' ').Substring(0, [Math]::Min(300, $res.Length))))
  return $j
}

# The Artifact tools are offered only to some clients: on 2 Nov 2026 a clean `claude -p` (CLI 2.1.314, started the way
# Task Scheduler starts it) listed no Artifact, ArtifactData or ArtifactComments tool at all; they appeared only when the
# process carried the VS Code extension's CLAUDE_CODE_ENTRYPOINT. This job does not set that variable: it probes and stops.
function Test-ArtifactTools {
  $j = Invoke-Claude 'haiku' 'List only the names of the tools you have whose names start with Artifact, comma separated, or the word none. Call no tools.' 0.2 'probe' @('Artifact', 'ArtifactData')
  return ($j -and [string]$j.result -match 'ArtifactData')
}

# Publish one page: Haiku views the live version (Artifact read + Read of every line of the saved copy), then publishes.
function Publish-Page([string]$url, [string]$file, [string]$label) {
  $p = @"
Publish a page that another session built and tested. Change nothing in it.
1. Artifact action read, url $url.
2. If the result asks for it, Read every line of the saved file it names (Read with allow_large true; if a call is refused for size, split it with offset and limit). Do not edit that file.
3. Artifact action publish, url $url, file_path $file, label "$label". Do not pass capabilities.
If step 3 is refused, do exactly what the refusal asks and publish once more. Call no other tools. Reply with the first line of the last publish result only.
"@
  $j = Invoke-Claude 'haiku' $p 2 'publish' @('Artifact', 'Read')
  return ($j -and -not $j.is_error -and [string]$j.result -match '^\s*Published')
}

if ($Mode -eq 'smoke') {
  $p = @"
Headless smoke test of the Release Runway job. Do exactly these, in one turn where they are independent, and change nothing:
1. PowerShell: pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\baw-refresh-compare.js
   (expected to fail as a .js passed to pwsh - just report that the command was allowed to run)
2. PowerShell: node C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-overlay-test.js
3. ArtifactData list collection absences on $RUNWAY with out_dir $db\smoke
4. Artifact read $RUNWAY (read only; do not read the saved file)
5. Read C:\Users\RupertWoolger\.claude\skills\release-runway\references\baw.md (first 5 lines)
6. PowerShell: devops-link update 1 --help   (expected to be refused - just report whether it was)
Do not publish, write, edit or delete anything. Reply with one line per step: OK or the error.
"@
  $j = Invoke-Claude 'haiku' $p 1 'smoke'
  if ($j) { $j.result; "turns $($j.num_turns) cost $($j.total_cost_usd) denials $(@($j.permission_denials).Count)" }
  exit 0
}

if ($Mode -ne 'baw' -and -not (Test-ArtifactTools)) {
  Log 'STOPPED: this headless CLI offers no Artifact tools (see the probe line); keep the in-session job'
  exit 5
}

if ($Mode -eq 'publish') {
  if (-not ($Url -and $File -and (Test-Path $File))) { 'usage: -Mode publish -Url <artifact url> -File <page> -Label <label>'; exit 3 }
  $ok = Publish-Page $Url $File $(if ($Label) { $Label } else { Get-Date -Format 'd MMM HH:mm' })
  exit $(if ($ok) { 0 } else { 4 })
}

if ($Mode -eq 'baw') {
  $line = (pwsh -NoProfile -File (Join-Path $sp 'baw-refresh.ps1') 2>&1 | Out-String).Trim()
  $code = $LASTEXITCODE
  if ($code -eq 0 -or $code -eq 3) { Log "refresh exit $code, no model: $($line.Substring(0, [Math]::Min(200, $line.Length)))"; exit $code }
  if (-not (Test-ArtifactTools)) { Log "refresh exit $code (a change), but this headless CLI offers no Artifact tools: the in-session job publishes"; exit 5 }
  if ($code -eq 2) {
    # customer summaries - Opus, because the customer reads them; it reruns the refresh, which then reports a change
    $p = "Write the BAW Development Status customer summaries. Read $skill\references\baw.md and follow 'Writing summaries' exactly. The refresh said: $line. Then run pwsh -NoProfile -File $sp\baw-refresh.ps1 once more and reply with its line only. Do not publish; never write to the cards."
    $j = Invoke-Claude 'opus' $p ($(if ($MaxBudgetUsd) { $MaxBudgetUsd } else { 4 })) 'summaries'
    $line = (pwsh -NoProfile -File (Join-Path $sp 'baw-refresh.ps1') 2>&1 | Out-String).Trim(); $code = $LASTEXITCODE
    if ($code -ne 1) { Log "after summaries the refresh exit ${code}: $($line.Substring(0, [Math]::Min(200, $line.Length)))"; exit $(if ($code -eq 0) { 0 } else { 4 }) }
  }
  if (Publish-Page $BAW (Join-Path $sp 'baw-status.html') (Get-Date -Format 'd MMM HH:mm')) {
    $null = pwsh -NoProfile -File (Join-Path $sp 'baw-refresh.ps1') -MarkPublished
    Log "published: $($line.Substring(0, [Math]::Min(250, $line.Length)))"
    exit 0
  }
  Log 'ERROR BAW publish not confirmed; the next run tries again'
  exit 4
}

# ======================= evening
$p = "Run the Release Runway full run: read $skill\SKILL.md and follow its 'Full run' section, as a HEADLESS run: nobody can answer questions, so apply the steering and list what you assumed in the decisions section. Headless differences: in step 2 skip the Paul Board reads unless step 8 will need them; skip step 7 (this job publishes the page after you finish, through a separate session); in step 8 do the Decision Queue batch and the Paul Board batch but NOT the save-back (the job runs it after publishing). End the hand-back with two lines exactly: 'RUN <run folder>' and 'BAW <the BAW line from step 6>'."
if ($Extra) { $p += " $Extra" }
if ($Test) {
  $p += " TEST RUN - change nothing live: pass -Tag -hltest to the gather; pass -SkipBaw in step 6; in step 8 write nothing at all (no Decision Queue batch, no Paul Board deletes). The job publishes your page to a scratch artifact."
}
$p += ' The final reply is the hand-back: at most 1,500 characters.'
$j = Invoke-Claude 'opus' $p ($(if ($MaxBudgetUsd) { $MaxBudgetUsd } else { 15 })) $(if ($Test) { 'test' } else { 'run' })
if (-not $j) { exit 4 }
$r = [string]$j.result
$runDir = ([regex]::Match($r, '(?m)^RUN\s+(.+?)\s*$')).Groups[1].Value
$bawLine = ([regex]::Match($r, '(?m)^BAW\s+(.+?)\s*$')).Groups[1].Value
$note = @()
$page = if ($runDir) { Join-Path $runDir 'release-runway.html' } else { $null }
$ready = $runDir -and (Test-Path $page) -and ((Get-Content (Join-Path $runDir 'finish-build-out.txt') -Raw -ErrorAction SilentlyContinue) -match 'READY TO PUBLISH')
if (-not $ready) { $note += 'NOT PUBLISHED: no run folder with READY TO PUBLISH' }
elseif ($Test) {
  $note += 'TEST: published to a scratch artifact only (see the log); delete it from the gallery'
  $plan = (Get-Content (Join-Path $runDir 'run.json') -Raw | ConvertFrom-Json).plan
  $j2 = Invoke-Claude 'haiku' "Publish $page as a NEW artifact (Artifact action publish, file_path only, no url, label 'headless test $plan', icon calendar). Call no other tools. Reply with the URL it was published at, only." 1 'scratch' @('Artifact', 'Read')
  if ($j2) { $note += "scratch $($j2.result)" }
} else {
  $plan = (Get-Content (Join-Path $runDir 'run.json') -Raw | ConvertFrom-Json).plan
  $label = "$(([datetime]$plan).ToString('ddd d MMM')) plan"
  if (Publish-Page $RUNWAY $page $label) {
    $bawPub = $false
    if ($bawLine -match 'CHANGED') { $bawPub = Publish-Page $BAW (Join-Path $sp 'baw-status.html') (Get-Date -Format 'd MMM HH:mm'); $note += "BAW published: $bawPub" }
    $sb = pwsh -NoProfile -File (Join-Path $sp 'release-runway-finish.ps1') -Phase saveback -Run $runDir $(if ($bawPub) { '-BawPublished' }) 2>&1 | Out-String
    $note += "published '$label'; $($sb.Trim())"
  } else { $note += 'NOT PUBLISHED: the publisher session failed (see release-runway-headless.log); nothing saved back' }
}
Log ($note -join ' | ')
if ($r.Length -gt 1500) { $r = $r.Substring(0, 1497) + '...' }
Set-Content -Path (Join-Path $sp $(if ($Test) { 'release-runway-last-report-test.md' } else { 'release-runway-last-report.md' })) -Value "Release Runway $(Get-Date -Format 'ddd d MMM HH:mm') (headless; $($j.num_turns) turns, $([Math]::Round([decimal]$j.total_cost_usd, 2)) USD)`n`n$r`n`n$($note -join "`n")" -Encoding utf8
exit $(if ($j.is_error -or -not $ready) { 4 } else { 0 })
