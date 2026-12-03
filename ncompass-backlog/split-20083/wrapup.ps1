param(
    [Parameter(Mandatory = $true)][int]$CardId,
    [Parameter(Mandatory = $true)][string]$Branch,
    [Parameter(Mandatory = $true)][string]$Title,
    [string]$Heading = "",
    [string]$TargetBranch = "releases/1118",
    [string]$BaseBranch = "origin/releases/1118"
)

$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$env:AZURE_DEVOPS_EXT_PAT = $env:DEVOPS_LINK_PAT
$org = "https://findesolutions.visualstudio.com"
$proj = "NCompass Advanced Retail"
$wt = "C:\Work\nc-agent"
$nd = "$wt\.devops-link\notes\$CardId"

# 1. push
git -C $wt push -u origin $Branch 2>&1 | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { Write-Host "PUSH FAILED - stopping" -ForegroundColor Red; exit 1 }

# 2. markdown -> html
Copy-Item "$wt\.devops-link\notes\20108\md2html.js" $nd -Force
Push-Location $nd; node md2html.js | Out-Null; Copy-Item "coding-notes.md" "pr-description.md" -Force; Pop-Location
$prChars = (Get-Item "$nd\pr-description.md").Length
if ($prChars -gt 3950) { Write-Host "PR description $prChars chars - OVER CAP, trim before retrying" -ForegroundColor Red; exit 1 }

# 3. PR
az repos pr create --draft --organization $org --project $proj --repository $proj `
    --source-branch $Branch --target-branch $TargetBranch --work-items $CardId `
    --title $Title --description "@$nd\pr-description.md" -o none 2>&1 | Select-Object -First 2
$pr = az repos pr list --organization $org --project $proj --repository $proj `
    --source-branch $Branch --status active -o json 2>$null | ConvertFrom-Json
$prId = $pr[0].pullRequestId
if (-not $prId) { Write-Host "PR NOT FOUND - branch is pushed, create by hand" -ForegroundColor Red; exit 1 }
Write-Host "PR $prId draft=$($pr[0].isDraft)" -ForegroundColor Green

# 4. notes manifest
if (-not $Heading) { $Heading = "$CardId (PR $prId)" } else { $Heading = "$Heading (PR $prId)" }
$fields = @(
    @{ f = 'Custom.CodingNotes';                       n = 'coding-notes';           h = $Heading },
    @{ f = 'Custom.InternalReleaseNotesandLifecycle';  n = 'internal-release-notes'; h = "$CardId" },
    @{ f = 'Custom.NotesforTesting';                   n = 'testing-notes';          h = "$CardId" },
    @{ f = 'Custom.DraftReleaseNotes';                 n = 'draft-release-notes';    h = "$CardId" }
)
$writes = $fields | ForEach-Object {
    [ordered]@{ id = $CardId; field = $_.f; mode = 'append'; format = 'html'; heading = $_.h
                file = "C:/Work/nc-agent/.devops-link/notes/$CardId/$($_.n).html" }
}
@{ writes = $writes } | ConvertTo-Json -Depth 5 | Set-Content "$nd\manifest.json"

Set-Location $wt
$o = & devops-link apply ".devops-link\notes\$CardId\manifest.json" 2>&1 | Out-String
$j = $o | ConvertFrom-Json
Write-Host "notes total=$($j.total) failed=$($j.failed)" -ForegroundColor $(if ($j.failed -eq 0) { 'Green' } else { 'Red' })

# 5. retag
& devops-link tag $CardId --remove "cocoder-in-progress" --add "cocoder-review" 1>$null 2>$null
Write-Host "tag exit=$LASTEXITCODE"

# 6. child tasks
& "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083\mk-child-tasks.ps1" -CardId $CardId -PrId $prId | Select-Object -Last 5

# 7. clean up branch
git -C $wt checkout --detach $BaseBranch 2>&1 | Select-Object -Last 1
git -C $wt branch -D $Branch 2>&1 | Select-Object -Last 1

Write-Host "`n=== $CardId wrapped: PR $prId -> $TargetBranch ===" -ForegroundColor Cyan
