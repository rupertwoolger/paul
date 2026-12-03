$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$env:AZURE_DEVOPS_EXT_PAT = $env:DEVOPS_LINK_PAT
$org = "https://findesolutions.visualstudio.com"
$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"

$plan = (Get-Content "$dir\answers\plan.json" -Raw | ConvertFrom-Json).cards
$qtasks = Get-Content "$dir\queries-tasks.json" -Raw | ConvertFrom-Json
$qByCard = @{}; foreach ($t in $qtasks) { if ($t.task) { $qByCard[[string]$t.card] = $t.task } }

Set-Location "C:\Work\nc-agent"
$log = @()

foreach ($c in $plan) {
    $id = $c.id
    Write-Host "=== $id ($($c.key)) ===" -ForegroundColor Cyan

    # 1. comment recording how the answer was read
    $cf = "$dir\answers\comment-$id.html"
    if (Test-Path $cf) {
        & devops-link comment $id --file $cf --format html 1>$null 2>$null
        $cOk = ($LASTEXITCODE -eq 0)
    } else { $cOk = $null }

    # 2. revised estimates
    & devops-link estimate $id --review-mins $c.review --test-mins $c.test --token-load $c.tokens 1>$null 2>$null
    $eOk = ($LASTEXITCODE -eq 0)

    # 3. retag questions -> ready
    if ($c.tag -ne 'cocoder-questions') {
        & devops-link tag $id --remove "cocoder-questions" --add $c.tag 1>$null 2>$null
        $tOk = ($LASTEXITCODE -eq 0)
    } else { $tOk = $null }

    # 4. close the answered Queries task
    $qt = $qByCard[[string]$id]
    if ($qt) {
        az boards work-item update --id $qt --state "Done" --organization $org -o json 1>$null 2>$null
        $qOk = ($LASTEXITCODE -eq 0)
    } else { $qOk = $null }

    $fmt = { param($v) if ($null -eq $v) { '-' } elseif ($v) { 'ok' } else { 'FAIL' } }
    Write-Host ("  comment {0}  est {1}  tag {2}  queries-task {3} {4}" -f `
        (& $fmt $cOk), (& $fmt $eOk), (& $fmt $tOk), $(if ($qt) { $qt } else { 'none' }), (& $fmt $qOk))

    $log += [PSCustomObject]@{ id = $id; key = $c.key; tag = $c.tag; tokens = $c.tokens
                               commentOk = $cOk; estOk = $eOk; tagOk = $tOk; queriesTask = $qt; queriesOk = $qOk }
}

$log | ConvertTo-Json -Depth 4 | Set-Content "$dir\answers\applied.json"
$fails = $log | Where-Object { $_.commentOk -eq $false -or $_.estOk -eq $false -or $_.tagOk -eq $false -or $_.queriesOk -eq $false }
Write-Host "`nfailures: $($fails.Count)"
