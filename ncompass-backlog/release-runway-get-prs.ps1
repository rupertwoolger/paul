$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$b64 = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat"))
$h = @{ Authorization = "Basic $b64" }
$repo = "8c8a7ee4-94fc-445f-83ad-a7a6bab23930"
$base = "https://findesolutions.visualstudio.com/_apis/git/repositories/$repo/pullrequests"
$r = Invoke-RestMethod -Headers $h -Uri "$base`?searchCriteria.status=active&`$top=200&api-version=7.0"
$out = @()
foreach ($p in $r.value) {
  $wi = @()
  try { $w = Invoke-RestMethod -Headers $h -Uri "$base/$($p.pullRequestId)/workitems?api-version=7.0"; $wi = @($w.value | ForEach-Object { $_.id }) } catch { }
  $out += [pscustomobject]@{
    id = $p.pullRequestId
    title = $p.title
    src = $p.sourceRefName -replace 'refs/heads/',''
    tgt = $p.targetRefName -replace 'refs/heads/',''
    draft = $p.isDraft
    by = $p.createdBy.displayName
    created = $p.creationDate
    mergeStatus = $p.mergeStatus
    wi = ($wi -join ',')
    reviewers = (($p.reviewers | ForEach-Object { "$($_.displayName):$($_.vote)" }) -join '|')
  }
}
# relative to this script, so the toolchain works from whichever scratch folder it is copied into
$out | ConvertTo-Json -Depth 4 | Out-File (Join-Path $PSScriptRoot 'pr-detail.json') -Encoding utf8
"rows: " + $out.Count
