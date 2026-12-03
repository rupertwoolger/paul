$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')

$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"
$items = Get-Content "$dir\queries.json" -Raw | ConvertFrom-Json

Set-Location "C:\Work\nc-agent"
$log = @()

foreach ($i in $items) {
    Write-Host "=== $($i.key) card $($i.id) ===" -ForegroundColor Cyan

    # find-or-create the Queries task (created To Do by the CLI)
    $out = & devops-link task queries $i.id --state "To Do" 2>&1 | Out-String
    $code = $LASTEXITCODE
    $taskId = $null
    try { $j = $out | ConvertFrom-Json; $taskId = $j.id } catch { }

    if (-not $taskId) {
        Write-Host "  CREATE FAILED (exit $code): $out" -ForegroundColor Red
        $log += [PSCustomObject]@{ key = $i.key; card = $i.id; task = $null; error = $out }
        continue
    }

    # description = the questions
    $d = & devops-link update $taskId --field description --file $i.file --format html --mode overwrite 2>&1 | Out-String
    $dOk = ($LASTEXITCODE -eq 0)

    # transition To Do -> Ready to Start (a Task cannot be created in that state)
    $s = & devops-link state $taskId --state "Ready to Start" 2>&1 | Out-String
    $sOk = ($LASTEXITCODE -eq 0)

    $status = "task $taskId  desc $(if($dOk){'OK'}else{'FAIL'})  state $(if($sOk){'OK'}else{'FAIL'})"
    Write-Host "  $status" -ForegroundColor $(if ($dOk -and $sOk) { 'Green' } else { 'Yellow' })
    if (-not $dOk) { Write-Host "   desc: $d" }
    if (-not $sOk) { Write-Host "   state: $s" }

    $log += [PSCustomObject]@{ key = $i.key; card = $i.id; task = $taskId; descOk = $dOk; stateOk = $sOk }
}

$log | ConvertTo-Json -Depth 4 | Set-Content "$dir\queries-tasks.json"
Write-Host "`ncreated: $(($log | Where-Object { $_.task }).Count) / $($items.Count)"
