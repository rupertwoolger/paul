$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:AZURE_DEVOPS_EXT_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')

$org = "https://findesolutions.visualstudio.com"
$assignee = "ncumpstey@findesolutions.com"
$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"

$tasks = Get-Content "$dir\queries-tasks.json" -Raw | ConvertFrom-Json
$cards = Get-Content "$dir\created.json" -Raw | ConvertFrom-Json

Write-Host "--- Queries tasks: state Ready to Start + assignee ---" -ForegroundColor Cyan
foreach ($t in $tasks) {
    if (-not $t.task) { continue }
    $r = az boards work-item update --id $t.task --state "Ready to Start" --assigned-to $assignee `
            --organization $org -o json 2>&1
    if ($LASTEXITCODE -eq 0) {
        $j = $r | ConvertFrom-Json
        Write-Host ("  task {0} (card {1})  {2} / {3}" -f $t.task, $t.card, $j.fields.'System.State', $j.fields.'System.AssignedTo'.displayName) -ForegroundColor Green
    } else {
        Write-Host "  task $($t.task) FAILED: $r" -ForegroundColor Red
    }
}

Write-Host "`n--- Cards: assignee ---" -ForegroundColor Cyan
foreach ($c in $cards) {
    if (-not $c.id) { continue }
    $r = az boards work-item update --id $c.id --assigned-to $assignee --organization $org -o json 2>&1
    if ($LASTEXITCODE -eq 0) {
        $j = $r | ConvertFrom-Json
        Write-Host ("  card {0} -> {1}" -f $c.id, $j.fields.'System.AssignedTo'.displayName) -ForegroundColor Green
    } else {
        Write-Host "  card $($c.id) FAILED: $r" -ForegroundColor Red
    }
}
