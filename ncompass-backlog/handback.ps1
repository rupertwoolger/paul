param(
  [Parameter(Mandatory)][int]$Id,
  [Parameter(Mandatory)][string]$Branch,
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][string]$CodingLine,
  [Parameter(Mandatory)][string]$ReviewNote,
  [Parameter(Mandatory)][string]$TestNote,
  [string]$PrPreamble = '',
  [string]$Tester = 'dfogarty@findesolutions.com',
  [switch]$FixRound,
  [string]$Worktree = 'C:\Work\nc-agent'
)
# Backlog-loop hand-back: push, apply notes, draft PR, tags, five tasks. Every assign is guarded so a
# failed parse can never fall through to the parent card.
$ErrorActionPreference = 'Stop'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location $Worktree
$s = 'C:\Users\RupertWoolger\.claude\ncompass-backlog'
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { throw "devops-link $($args -join ' ') returned non-JSON: $o" } }
function AssignTask($taskId, $to) { if (-not $taskId -or [int]$taskId -eq $Id -or [int]$taskId -lt 20000) { throw "refusing assign of '$taskId'" }; $a = DL assign $taskId --to $to; "  assign $($a.id): $($a.from.uniqueName) -> $($a.to)" }

foreach ($txt in @($CodingLine, $ReviewNote, $TestNote, $PrPreamble)) { if ($txt -match '(?i)claude') { throw 'task/PR text mentions Claude - the bot is Cocoder; reword before handing back' } }
$cur = git branch --show-current
if ($cur -ne $Branch) { throw "worktree is on '$cur', expected '$Branch'" }
# Push as the bot (PAT per command), never through the machine's credential manager (Rupert's login)
git -c credential.helper= -c 'credential.helper=!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f' push -q -u origin $Branch 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "push of $Branch failed" }
"pushed $(git rev-parse --short HEAD)"

$notes = "$Worktree\.devops-link\notes\$Id"
$man = Get-Content "$notes\manifest.json" -Raw | ConvertFrom-Json
if ($FixRound) {
  # A fix round never writes Draft Release Notes (one customer note per field): three writes, no DRN.
  if (@($man.writes | Where-Object { $_.field -eq 'Custom.DraftReleaseNotes' }).Count -gt 0) { throw 'fix round manifest must not write Custom.DraftReleaseNotes' }
  if (@($man.writes).Count -ne 3) { throw "fix round manifest has $(@($man.writes).Count) writes, expected 3" }
} elseif (@($man.writes).Count -ne 4) { throw "manifest has $(@($man.writes).Count) writes, expected 4" }
$card = DL get $Id
if (-not $FixRound -and $card.markdown -notmatch 'field="Draft Release Notes" id="\d+">>>\s*\(empty\)') {
  # Draft Release Notes already has text: never write it unattended.
  $man.writes = @($man.writes | Where-Object { $_.field -ne 'Custom.DraftReleaseNotes' })
  $man | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 "$notes\manifest-applied.json"
  $manPath = "$notes\manifest-applied.json"; $drnSkipped = $true
} else { $manPath = "$notes\manifest.json"; $drnSkipped = $false }
$prLenCheck = $PrPreamble.Length + (Get-Content "$notes\coding-notes.md" -Raw).Length + 200
if ($prLenCheck -gt 4000) { throw "PR description would be ~$prLenCheck chars (limit 4000) - shorten coding-notes.md or the preamble BEFORE any writes" }
# Manifest file paths are relative to the notes folder, so apply from there
Push-Location $notes; try { $ap = DL apply $manPath } finally { Pop-Location }
$ap.results | ForEach-Object { "  apply $($_.field) ok=$($_.ok) $($_.error)" }

$body = ''
if ($PrPreamble) { $body += $PrPreamble + "`n`n" }
if ($drnSkipped) { $body += "**Draft Release Notes skipped** - the field already had text; proposed replacement is in the branch's notes folder.`n`n" }
$body += (Get-Content "$notes\coding-notes.md" -Raw)
# Cocoder identity rule: nothing written on the user's behalf names the vendor - no harness footer.
if ($body -match '(?i)claude') { throw 'PR description mentions Claude - remove it before creating the PR' }
$prFile = "$s\pr-$Id.md"; [IO.File]::WriteAllText($prFile, $body, (New-Object Text.UTF8Encoding($false)))
$pr = DL pr create $Id --target $Base --file $prFile
if (-not $pr.pullRequestId) { throw "PR create failed: $($pr | ConvertTo-Json -Compress)" }
"PR $($pr.pullRequestId) $($pr.url)"

$st = DL schema touched $Id --branch $Base
$g = DL tag $Id --remove cocoder-in-progress
$g = DL tag $Id --add cocoder-review
if ($st.touched) { $g = DL tag $Id --add SchemaChange }
"tags: $($g.tags -join ';') schemaTouched=$($st.touched)"

$c = DL task coding $Id --state "To Do" --description "$CodingLine Draft PR $($pr.pullRequestId): $($pr.url)"
AssignTask $c.id cocoding@findesolutions.com
$x = DL task coding $Id --state Done; "  coding $($c.id) -> $($x.state)"
$r = DL task code-review $Id --state "To Do" --standing-description --description "Draft PR $($pr.pullRequestId). $ReviewNote Please note the actual minutes spent in a comment when you finish."
$x = DL task code-review $Id --state "Ready to Start"; "  code-review $($r.id) $($r.assignedTo) -> $($x.state)"
$t = DL task test $Id --state "To Do" --standing-description --description "$TestNote Please note the actual minutes spent in a comment when you finish."
AssignTask $t.id $Tester
if ($st.touched) { $x = DL tag $t.id --add SchemaChange }
if ($st.touched) { $m = DL task merge $Id --state "To Do" --standing-description --schema-change } else { $m = DL task merge $Id --state "To Do" --standing-description }
"  merge $($m.id) $($m.assignedTo)"
$rn = DL task release-notes $Id --state "To Do"
AssignTask $rn.id rhw@findesolutions.com
$x = DL task release-notes $Id --state "Ready to Start"; "  release-notes $($rn.id) -> $($x.state)"
$k = DL card $Id; "card assignee now: $($k.assignedTo)"
[pscustomobject]@{ pr = $pr.pullRequestId; url = $pr.url; schemaTouched = [bool]$st.touched; coding = $c.id; codeReview = $r.id; test = $t.id; merge = $m.id; releaseNotes = $rn.id; drnSkipped = $drnSkipped } | ConvertTo-Json -Compress
