$ErrorActionPreference = 'Stop'
$env:Path = "$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }
$base = 'https://findesolutions.visualstudio.com/Tester%20Tools/_apis/git/repositories/NCompassTestQueue'

Set-Location C:\Work\ntq-agent
if ((git branch --show-current) -ne 'feature/22138-release-notes-version') { throw 'wrong branch' }
git push -q -u origin feature/22138-release-notes-version 2>&1 | Out-Null
"pushed $(git rev-parse --short HEAD)"

$existing = Invoke-RestMethod -Headers $h -Uri "$base/pullrequests?searchCriteria.sourceRefName=refs/heads/feature/22138-release-notes-version&searchCriteria.status=active&api-version=7.1"
if ($existing.count -gt 0) { "already exists: $($existing.value[0].pullRequestId)"; return }

$desc = Get-Content C:\Users\RupertWoolger\.claude\ncompass-backlog\work\22138\coding-notes.md -Raw
if ($desc -match '(?i)claude') { throw 'description mentions Claude' }
if ($desc.Length -gt 3900) { throw "description too long: $($desc.Length)" }
$body = @{
  sourceRefName = 'refs/heads/feature/22138-release-notes-version'
  targetRefName = 'refs/heads/master'
  title         = '22138: TQ: Add version details to the generated release notes in test queue app'
  description   = $desc
  isDraft       = $true
  workItemRefs  = @(@{ id = '22138' })
} | ConvertTo-Json -Depth 4
$pr = Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json; charset=utf-8' -Uri "$base/pullrequests?api-version=7.1" -Body ([Text.Encoding]::UTF8.GetBytes($body))
"PR $($pr.pullRequestId) draft=$($pr.isDraft) by $($pr.createdBy.uniqueName)"
"https://findesolutions.visualstudio.com/Tester%20Tools/_git/NCompassTestQueue/pullrequest/$($pr.pullRequestId)"
