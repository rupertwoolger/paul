param(
    [Parameter(Mandatory = $true)][int]$PrId,
    [Parameter(Mandatory = $true)][string]$DescriptionFile,
    [string]$RepoId = "8c8a7ee4-94fc-445f-83ad-a7a6bab23930",
    [string]$Org = "https://findesolutions.visualstudio.com",
    [string]$Project = "NCompass Advanced Retail"
)
# Replaces a PR description over REST. `az repos pr create/update --description` truncates at the
# first blank line (env.md, 2026-09-01); this PATCH does not. Cap is 4000 characters.
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
if (-not $pat) { throw "DEVOPS_LINK_PAT (User) is not set" }
$desc = Get-Content -Path $DescriptionFile -Raw -Encoding UTF8
if ($desc.Length -gt 4000) { throw "Description is $($desc.Length) chars; the PR cap is 4000" }
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat"))
$projEsc = [uri]::EscapeDataString($Project)
$url = "$Org/$projEsc/_apis/git/repositories/$RepoId/pullrequests/${PrId}?api-version=7.0"
$body = [Text.Encoding]::UTF8.GetBytes((@{ description = $desc } | ConvertTo-Json -Compress -Depth 3))
$r = Invoke-RestMethod -Method Patch -Uri $url -Headers @{ Authorization = "Basic $auth" } -ContentType "application/json; charset=utf-8" -Body $body
[pscustomobject]@{ id = $r.pullRequestId; status = $r.status; isDraft = $r.isDraft; descLen = ($r.description | Measure-Object -Character).Characters; url = "$Org/$projEsc/_git/$([uri]::EscapeDataString($Project))/pullrequest/$PrId" } | ConvertTo-Json
