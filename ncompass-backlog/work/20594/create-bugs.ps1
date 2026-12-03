param([switch]$DryRunOnly)
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$out = "C:\Users\RupertWoolger\.claude\ncompass-backlog\work\20594"
$bugDir = Join-Path $out "bugs"
New-Item -ItemType Directory -Force $bugDir | Out-Null
$bugs = Get-Content (Join-Path $out "bugs.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$preamble = "<p><strong>Unconfirmed.</strong> Found by reading the release 11.19 code while drafting the NCompass User Guide (card 20594), not by using the screen. If it does not stand up on a live system please close it as No Fault.</p>"
$resultsPath = Join-Path $out "bugs-result.json"
$results = @()
if (Test-Path $resultsPath) { $results = @(Get-Content $resultsPath -Raw | ConvertFrom-Json) }

function Invoke-DL {
    param([string[]]$CliArgs, [int]$Retries = 2)
    for ($i = 0; $i -le $Retries; $i++) {
        $o = & devops-link @CliArgs 2>$null | Out-String
        if ($LASTEXITCODE -eq 0) { return $o }
        Write-Host "  attempt $($i+1) failed (exit $LASTEXITCODE): $($o.Substring(0,[Math]::Min(300,$o.Length)))"
    }
    return $null
}

$first = $true
foreach ($b in $bugs) {
    $done = $results | Where-Object { $_.key -eq $b.key -and $_.id }
    if ($done) { continue }
    $descFile = Join-Path $bugDir "$($b.key)-desc.html"
    $reproFile = Join-Path $bugDir "$($b.key)-repro.html"
    $actualFile = Join-Path $bugDir "$($b.key)-actual.html"
    [IO.File]::WriteAllText($descFile, $preamble + $b.desc, [Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText($reproFile, $b.repro, [Text.UTF8Encoding]::new($false))
    [IO.File]::WriteAllText($actualFile, $b.actual, [Text.UTF8Encoding]::new($false))
    $createArgs = @("create","--type","Bug","--title",$b.title,"--sibling","20594","--tags","guide-finding","--field","Microsoft.VSTS.Build.FoundIn=1119;Custom.Owner=rhw@findesolutions.com","--description-file",$descFile)
    if ($first) {
        Write-Host "== DRY RUN $($b.key)"
        $dry = Invoke-DL ($createArgs + @("--dry-run")) 0
        Write-Host $dry
        $first = $false
        if ($DryRunOnly) { break }
    }
    Write-Host "== CREATE $($b.key): $($b.title)"
    $o = Invoke-DL $createArgs
    if (-not $o) { Write-Host "  FAILED create $($b.key) - stopping"; break }
    $j = $o | ConvertFrom-Json
    $id = $j.id
    if (-not $id) { Write-Host "  no id in output: $o"; break }
    Write-Host "  id $id"
    $r1 = Invoke-DL @("update","$id","--field","repro-steps","--file",$reproFile,"--format","html","--mode","overwrite")
    $r2 = Invoke-DL @("update","$id","--field","actual-outcome","--file",$actualFile,"--format","html","--mode","overwrite")
    $results += [pscustomobject]@{ key=$b.key; id=$id; title=$b.title; url=$j.url; reproOk=[bool]$r1; actualOk=[bool]$r2 }
    $results | ConvertTo-Json -Depth 4 | Set-Content $resultsPath -Encoding UTF8
}
Write-Host "== DONE: $($results.Count) recorded"
