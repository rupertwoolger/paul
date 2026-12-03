param(
  [Parameter(Mandatory)][int]$Id,
  [Parameter(Mandatory)][int]$PrId,
  [Parameter(Mandatory)][string]$Branch,
  [Parameter(Mandatory)][string]$Worktree,
  [Parameter(Mandatory)][int]$ReviewTaskId,     # existing open Code Review task to reuse (comment + Ready to Start)
  [Parameter(Mandatory)][int]$InboxTaskId,      # the send-back task to close
  [Parameter(Mandatory)][string]$ReplyFile,     # markdown reply posted on the send-back task
  [Parameter(Mandatory)][string]$RoundTitle,    # PR thread heading, e.g. "Review round 2 (task 23564)"
  [int]$BuildDefinition = 44,
  [string]$BuildProject = 'NCompass%20Advanced%20Retail'
)
# Fix-round hand-back on the card's own existing PR: push, apply the four-write manifest (no Draft Release Notes),
# post the round's coding notes as a PR thread, reuse the open Code Review task, close the send-back task with a
# reply, queue a build. Never creates a PR or new tasks.
$ErrorActionPreference = 'Stop'
foreach ($t in $Id, $ReviewTaskId, $InboxTaskId) { if ($t -lt 1000) { throw "refusing id '$t'" } }
if ($ReviewTaskId -eq $Id -or $InboxTaskId -eq $Id) { throw 'task id equals card id' }
$env:Path = "$HOME\.devops-link\bin;C:\Program Files\nodejs;$env:APPDATA\npm;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$($env:DEVOPS_LINK_PAT)")) }
$org = 'https://findesolutions.visualstudio.com'
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { throw "devops-link $($args -join ' ') returned non-JSON: $o" } }

if ((git -C $Worktree branch --show-current) -ne $Branch) { throw 'wrong branch' }
if (git -C $Worktree status --porcelain --untracked-files=no) { throw 'worktree has uncommitted changes' }
$notes = "$Worktree\.devops-link\notes\$Id"
$man = Get-Content "$notes\manifest.json" -Raw | ConvertFrom-Json
if (@($man.writes).Count -ne 4 -or @($man.writes | Where-Object { $_.field -eq 'Custom.DraftReleaseNotes' -or [int]$_.id -ne $Id }).Count) { throw 'manifest must be 4 writes to the card, no Draft Release Notes' }
foreach ($f in @(Get-ChildItem $notes -Filter *.md) + @(Get-Item $ReplyFile)) { if ((Get-Content $f.FullName -Raw) -match '(?i)claude') { throw "$($f.Name) mentions Claude" } }
$pr = Invoke-RestMethod "$org/_apis/git/pullrequests/$PrId`?api-version=7.1" -Headers $h
if ($pr.sourceRefName -ne "refs/heads/$Branch") { throw "PR $PrId is from $($pr.sourceRefName)" }

git -C $Worktree -c credential.helper= -c 'credential.helper=!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f' push -q origin $Branch 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'push failed' }
"pushed $(git -C $Worktree rev-parse --short HEAD)"

Push-Location $notes; try { $ap = DL apply "$notes\manifest.json" } finally { Pop-Location }
$ap.results | ForEach-Object { "  apply $($_.field) ok=$($_.ok) $($_.error)" }

$thread = @{ comments = @(@{ parentCommentId = 0; commentType = 1; content = "## $RoundTitle`n`n" + (Get-Content "$notes\coding-notes.md" -Raw) }); status = 'closed' }
$t = Invoke-RestMethod -Method Post "$org/_apis/git/repositories/$($pr.repository.id)/pullRequests/$PrId/threads?api-version=7.1" -Headers $h -ContentType 'application/json' -Body (ConvertTo-Json -Depth 6 -InputObject $thread)
"  PR thread $($t.id)"

Push-Location C:\Work\nc-agent
try {
  $c = DL comment $InboxTaskId --file $ReplyFile --format markdown; "  reply on $InboxTaskId ok=$($c.ok)"
  $x = DL state $InboxTaskId --state Done; "  $InboxTaskId -> $($x.state)"
  $rf = [IO.Path]::Combine([IO.Path]::GetTempPath(), "cr-$Id.md")
  [IO.File]::WriteAllText($rf, "Ready for review again: $RoundTitle is on PR $PrId (see the PR thread with that heading and the card's Coding Notes). Please note the actual minutes spent in a comment when you finish.", (New-Object Text.UTF8Encoding($false)))
  $c2 = DL comment $ReviewTaskId --file $rf --format markdown
  $x = DL state $ReviewTaskId --state "Ready to Start"; "  review $ReviewTaskId -> $($x.state)"
  Remove-Item $rf
} finally { Pop-Location }

$body = @{ definition = @{ id = $BuildDefinition }; sourceBranch = "refs/heads/$Branch" } | ConvertTo-Json
$b = Invoke-RestMethod -Method Post "$org/$BuildProject/_apis/build/builds?api-version=7.1" -Headers $h -ContentType 'application/json' -Body $body
"  build $($b.id)"
