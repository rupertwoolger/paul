param(
  [Parameter(Mandatory)][int]$Id,
  [Parameter(Mandatory)][string]$Branch,
  [Parameter(Mandatory)][string]$Base,
  [Parameter(Mandatory)][ValidateSet('opus','fable')][string]$Tier,
  [Parameter(Mandatory)][string]$Title
)
# Backlog-loop pick-up: branch off the base, tag, card In Progress, session, recovery state on disk.
$ErrorActionPreference = 'Stop'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$s = 'C:\Users\RupertWoolger\.claude\ncompass-backlog'
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { throw "devops-link $($args -join ' ') returned non-JSON: $o" } }
if (git status --porcelain) { throw 'worktree is dirty' }
git fetch -q origin $Base
if (git ls-remote --heads origin "$Branch") { throw "$Branch already exists on origin - inspect before reusing" }
if (git branch --list $Branch) { throw "$Branch exists locally - inspect before reusing" }
git checkout -q -b $Branch "origin/$Base"
"branch $Branch at $(git rev-parse --short HEAD)"
$g = DL tag $Id --remove "cocoder-ready-$Tier"
$g = DL tag $Id --add cocoder-in-progress; "tags: $($g.tags -join ';')"
$x = DL state $Id --state "In Progress"; "state: $($x.state)"
devops-link session set $Id --title $Title 2>&1 | Out-Null
$card = DL card $Id
[IO.File]::WriteAllText("$s\work-$Id-card.md", $card.markdown, (New-Object Text.UTF8Encoding($false)))
Add-Content "$s\items\$Id.md" "- $(Get-Date -Format 'yyyy-MM-dd HH:mm') picked ($Tier). Branch $Branch off origin/$Base. Card In Progress, tag cocoder-in-progress. Phase: implementing (subagent)."
node -e "const fs=require('fs');const p='C:/Users/RupertWoolger/.claude/ncompass-backlog/backlog.json';const b=JSON.parse(fs.readFileSync(p,'utf8'));b.currentItem={id:$Id,branch:'$Branch',base:'$Base',phase:'implementing',startedAt:new Date().toISOString(),tier:'$Tier'};b.items['$Id']=Object.assign(b.items['$Id']||{},{status:'in-progress'});fs.writeFileSync(p,JSON.stringify(b,null,2))"
"ready: $Id"
