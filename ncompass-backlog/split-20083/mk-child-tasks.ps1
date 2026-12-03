param([Parameter(Mandatory = $true)][int]$CardId, [Parameter(Mandatory = $true)][int]$PrId)

$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$env:AZURE_DEVOPS_EXT_PAT = $env:DEVOPS_LINK_PAT
$org = "https://findesolutions.visualstudio.com"
$tmp = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083\taskdesc"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

$prUrl = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_git/NCompass%20Advanced%20Retail/pullrequest/$PrId"

$codingDesc = @"
<p>The implementation for this card is on <b>draft PR $PrId</b> - <a href="$prUrl">$prUrl</a>.</p>
<p><b>This task is deliberately left in Ready to Start rather than Done.</b> A person needs to read
the implementation and run a local test against a real database before it goes to code review, then
mark this task Done themselves.</p>
<p><b>Nothing in this change was verified against a running application or a live database.</b> The
build and the unit tests passed, and the specific claims that were checked are listed in the Coding
Notes; everything else is reasoned from the code. The manual steps to exercise it are in the Notes
for Testing on the card.</p>
"@

$reviewDesc = @"
<p>Code review for <b>draft PR $PrId</b> - <a href="$prUrl">$prUrl</a>.</p>
<p>The Coding Notes on the card explain what changed and, importantly, which judgement calls were
made and why - those are the parts most worth your attention.</p>
<p><b>When you finish, please note the actual minutes you spent in a comment on this task.</b> The
card carries an estimate for code review time, and comparing the estimate against the real figure is
the only way those estimates get better. Please do not overwrite the estimate field itself - it is
named Estimated for a reason, and replacing it destroys the comparison.</p>
"@

$testDesc = @"
<p>Testing for <b>draft PR $PrId</b> - <a href="$prUrl">$prUrl</a>.</p>
<p>The Notes for Testing on the card set out what to test, the preconditions and the expected
results. <b>Nothing was verified against a running application or a live database</b>, so this is
the first real exercise of the change.</p>
<p><b>When you finish, please note the actual minutes you spent in a comment on this task.</b> The
card carries an estimate for test time, and comparing the estimate against the real figure is the
only way those estimates get better. Please do not overwrite the estimate field itself.</p>
"@

$notesDesc = @"
<p>Release notes for <b>draft PR $PrId</b> - <a href="$prUrl">$prUrl</a>.</p>
<p>A Draft Release Notes entry and an Internal Release Notes entry have both been appended to the
card. Please review the wording and adjust before it goes out.</p>
"@

$specs = @(
    @{ kind = 'coding';        state = 'Ready to Start'; assign = $null;                          desc = $codingDesc },
    @{ kind = 'code-review';   state = 'To Do';          assign = 'CLEAR';                        desc = $reviewDesc },
    @{ kind = 'test';          state = 'To Do';          assign = 'dfogarty@findesolutions.com';  desc = $testDesc },
    @{ kind = 'release-notes'; state = 'Ready to Start'; assign = 'rhw@findesolutions.com';       desc = $notesDesc }
)

Set-Location "C:\Work\nc-agent"
$made = @()

foreach ($s in $specs) {
    $r = & devops-link task $s.kind $CardId --state "To Do" 2>&1 | Out-String
    if ($LASTEXITCODE -ne 0) { Write-Host "  $($s.kind) CREATE FAILED: $r" -ForegroundColor Red; continue }
    $id = ($r | ConvertFrom-Json).id
    if (-not $id) { Write-Host "  $($s.kind) no id: $r" -ForegroundColor Red; continue }

    $f = "$tmp\$CardId-$($s.kind).html"
    Set-Content -Path $f -Value $s.desc
    & devops-link update $id --field description --file $f --format html --mode overwrite 1>$null 2>$null
    $dOk = ($LASTEXITCODE -eq 0)

    if ($s.state -ne 'To Do') { az boards work-item update --id $id --state $s.state --organization $org -o json 1>$null 2>$null }

    if ($s.assign -eq 'CLEAR') {
        $pat = $env:DEVOPS_LINK_PAT
        $b64 = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat"))
        $uri = "$org/_apis/wit/workitems/$id" + "?api-version=7.1"
        try {
            Invoke-RestMethod -Uri $uri -Method Patch -Headers @{ Authorization = "Basic $b64" } `
                -ContentType "application/json-patch+json" `
                -Body '[{"op":"remove","path":"/fields/System.AssignedTo"}]' | Out-Null
            $aOk = $true
        } catch { $aOk = $false }
    } elseif ($s.assign) {
        az boards work-item update --id $id --assigned-to $s.assign --organization $org -o json 1>$null 2>$null
        $aOk = ($LASTEXITCODE -eq 0)
    } else { $aOk = $null }

    Write-Host ("  {0,-14} {1}  desc={2} assign={3}" -f $s.kind, $id, $(if($dOk){'ok'}else{'FAIL'}), $(if($null -eq $aOk){'default'}elseif($aOk){'ok'}else{'FAIL'}))
    $made += [PSCustomObject]@{ kind = $s.kind; id = $id }
}

$made | ConvertTo-Json -Depth 3 | Set-Content "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083\tasks-$CardId.json"
