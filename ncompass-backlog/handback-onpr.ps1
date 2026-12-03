param(
  [Parameter(Mandatory)][int]$Id,
  [Parameter(Mandatory)][int]$PrId,
  [Parameter(Mandatory)][string]$Branch,
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][string]$Worktree,
  [Parameter(Mandatory)][string]$CodingLine,
  [Parameter(Mandatory)][string]$ReviewNote,
  [Parameter(Mandatory)][string]$TestNote,
  [string]$Tester = 'dfogarty@findesolutions.com'
)
# Hand-back for a card delivered on ANOTHER card's existing pull request (one branch, one PR for a set of cards):
# push, apply the four-write manifest, link the card to the PR, post its coding notes as a PR thread, tags, five tasks.
# Same guards as handback.ps1; never creates a PR.
$ErrorActionPreference = 'Stop'
$env:Path = "$HOME\.devops-link\bin;C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$($env:DEVOPS_LINK_PAT)")) }
$org = 'https://findesolutions.visualstudio.com'
Set-Location $Worktree
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { throw "devops-link $($args -join ' ') returned non-JSON: $o" } }
function AssignTask($taskId, $to) { if (-not $taskId -or [int]$taskId -eq $Id -or [int]$taskId -lt 20000) { throw "refusing assign of '$taskId'" }; $a = DL assign $taskId --to $to; "  assign $($a.id): $($a.from.uniqueName) -> $($a.to)" }

foreach ($txt in @($CodingLine, $ReviewNote, $TestNote)) { if ($txt -match '(?i)claude') { throw 'task text mentions Claude - reword' } }
$cur = git branch --show-current
if ($cur -ne $Branch) { throw "worktree is on '$cur', expected '$Branch'" }
$pr = Invoke-RestMethod "$org/_apis/git/pullrequests/$PrId`?api-version=7.1" -Headers $h
if ($pr.sourceRefName -ne "refs/heads/$Branch") { throw "PR $PrId is from $($pr.sourceRefName), not $Branch" }
$notes = "$Worktree\.devops-link\notes\$Id"
$man = Get-Content "$notes\manifest.json" -Raw | ConvertFrom-Json
if (@($man.writes).Count -ne 4) { throw "manifest has $(@($man.writes).Count) writes, expected 4" }
if (@($man.writes | Where-Object { [int]$_.id -ne $Id }).Count) { throw 'manifest writes to another card' }
$coding = Get-Content "$notes\coding-notes.md" -Raw
if ($coding -match '(?i)claude') { throw 'coding notes mention Claude' }

git -c credential.helper= -c 'credential.helper=!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f' push -q -u origin $Branch 2>&1 | Out-Null
if ($LASTEXITCODE -ne 0) { throw "push of $Branch failed" }
"pushed $(git rev-parse --short HEAD)"

Push-Location $notes; try { $ap = DL apply "$notes\manifest.json" } finally { Pop-Location }
$ap.results | ForEach-Object { "  apply $($_.field) ok=$($_.ok) $($_.error)" }

# Link the card to the PR (ArtifactLink), unless it already is
$wi = Invoke-RestMethod "$org/_apis/wit/workitems/$Id`?`$expand=relations&api-version=7.1" -Headers $h
$artifact = "vstfs:///Git/PullRequestId/$($pr.repository.project.id)%2F$($pr.repository.id)%2F$PrId"
if (-not @($wi.relations | Where-Object { $_.url -eq $artifact }).Count) {
  $patch = @(@{ op = 'add'; path = '/relations/-'; value = @{ rel = 'ArtifactLink'; url = $artifact; attributes = @{ name = 'Pull Request' } } })
  $null = Invoke-RestMethod -Method Patch "$org/_apis/wit/workitems/$Id`?api-version=7.1" -Headers $h -ContentType 'application/json-patch+json' -Body (ConvertTo-Json -Depth 6 -InputObject $patch)
  "  linked to PR $PrId"
} else { "  already linked to PR $PrId" }

# The card's account as its own PR thread (the PR description belongs to the first card)
$thread = @{ comments = @(@{ parentCommentId = 0; commentType = 1; content = "## $Id - $($wi.fields.'System.Title')`n`n$coding" }); status = 'closed' }
$t = Invoke-RestMethod -Method Post "$org/_apis/git/repositories/$($pr.repository.id)/pullRequests/$PrId/threads?api-version=7.1" -Headers $h -ContentType 'application/json' -Body (ConvertTo-Json -Depth 6 -InputObject $thread)
"  PR thread $($t.id)"

$st = DL schema touched $Id --branch $Base
$g = DL tag $Id --remove cocoder-in-progress
$g = DL tag $Id --add cocoder-review
if ($st.touched) { $g = DL tag $Id --add SchemaChange }
"tags: $($g.tags -join ';') schemaTouched=$($st.touched)"

$url = "$org/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/$PrId"
$c = DL task coding $Id --state "To Do" --description "$CodingLine On PR $PrId (shared with the other cards on this branch): $url"
AssignTask $c.id cocoding@findesolutions.com
$x = DL task coding $Id --state Done; "  coding $($c.id) -> $($x.state)"
$r = DL task code-review $Id --state "To Do" --standing-description --description "PR $PrId (this card's changes are its own commits and PR thread). $ReviewNote Please note the actual minutes spent in a comment when you finish."
$x = DL task code-review $Id --state "Ready to Start"; "  code-review $($r.id) $($r.assignedTo) -> $($x.state)"
$tt = DL task test $Id --state "To Do" --standing-description --description "$TestNote Please note the actual minutes spent in a comment when you finish."
AssignTask $tt.id $Tester
if ($st.touched) { $x = DL tag $tt.id --add SchemaChange }
if ($st.touched) { $m = DL task merge $Id --state "To Do" --standing-description --schema-change } else { $m = DL task merge $Id --state "To Do" --standing-description }
"  merge $($m.id) $($m.assignedTo)"
$rn = DL task release-notes $Id --state "To Do"
AssignTask $rn.id rhw@findesolutions.com
$x = DL task release-notes $Id --state "Ready to Start"; "  release-notes $($rn.id) -> $($x.state)"
[pscustomobject]@{ pr = $PrId; schemaTouched = [bool]$st.touched; coding = $c.id; codeReview = $r.id; test = $tt.id; merge = $m.id; releaseNotes = $rn.id } | ConvertTo-Json -Compress
