$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')

$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"
$idx = (Get-Content "$dir\index.json" -Raw | ConvertFrom-Json).cards
$made = Get-Content "$dir\created.json" -Raw | ConvertFrom-Json
$byKey = @{}; foreach ($m in $made) { $byKey[$m.key] = $m }

Set-Location "C:\Work\nc-agent"
$log = @()

foreach ($c in $idx) {
    $m = $byKey[$c.key]
    if (-not $m -or -not $m.id) { Write-Host "$($c.key): no id, skipped" -ForegroundColor Red; continue }
    $id = $m.id

    $tagOut = & devops-link tag $id --add "$($c.tag),CopilotAuto" 2>&1 | Out-String
    $tagOk = ($LASTEXITCODE -eq 0)

    $estOut = & devops-link estimate $id --review-mins $c.review --test-mins $c.test --token-load $c.tokens 2>&1 | Out-String
    $estOk = ($LASTEXITCODE -eq 0)

    $status = "$(if($tagOk){'tag OK'}else{'TAG FAIL'}) / $(if($estOk){'est OK'}else{'EST FAIL'})"
    $colour = if ($tagOk -and $estOk) { 'Green' } else { 'Red' }
    Write-Host ("{0,-4} {1}  {2}" -f $c.key, $id, $status) -ForegroundColor $colour
    if (-not $tagOk) { Write-Host "   tag: $tagOut" }
    if (-not $estOk) { Write-Host "   est: $estOut" }

    $log += [PSCustomObject]@{ key = $c.key; id = $id; tag = $c.tag; tagOk = $tagOk; estOk = $estOk }
}

$log | ConvertTo-Json -Depth 4 | Set-Content "$dir\tagged.json"
Write-Host "`ntag failures: $(($log | Where-Object { -not $_.tagOk }).Count)  est failures: $(($log | Where-Object { -not $_.estOk }).Count)"
