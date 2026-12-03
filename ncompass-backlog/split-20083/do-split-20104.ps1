$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$env:AZURE_DEVOPS_EXT_PAT = $env:DEVOPS_LINK_PAT
$org = "https://findesolutions.visualstudio.com"
$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"
$s = Get-Content "$dir\split-20104.json" -Raw | ConvertFrom-Json

Set-Location "C:\Work\nc-agent"
$made = @()

foreach ($c in $s.newCards) {
    $r = & devops-link create --type "Product Backlog Item" --title $c.title --sibling 20104 `
            --field "Custom.Owner=bbarter@findesolutions.com;Custom.CodingVersion=11.18" `
            --description-file "$dir\desc104\$($c.key).html" --format html 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { Write-Host "FAILED $($c.key): $r" -ForegroundColor Red; continue }
    $j = $r | ConvertFrom-Json
    $id = $j.id
    Write-Host "created $id  $($c.title)" -ForegroundColor Green

    & devops-link tag $id --add "$($c.tag),CopilotAuto" 1>$null 2>$null
    & devops-link estimate $id --review-mins $c.review --test-mins $c.test --token-load $c.tokens 1>$null 2>$null
    az boards work-item update --id $id --assigned-to "ncumpstey@findesolutions.com" --organization $org -o json 1>$null 2>$null

    $made += [PSCustomObject]@{ key = $c.key; id = $id; title = $c.title; tokens = $c.tokens }
}

# re-scope the core card
& devops-link estimate 20104 --review-mins $s.core.review --test-mins $s.core.test --token-load $s.core.tokens --overwrite 1>$null 2>$null
Write-Host "20104 re-estimated -> $($s.core.tokens)k (exit $LASTEXITCODE)"

$made | ConvertTo-Json -Depth 4 | Set-Content "$dir\split-20104-created.json"
$made | ForEach-Object { "  $($_.id)  $($_.tokens)k  $($_.title)" }
