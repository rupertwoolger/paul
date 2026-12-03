param([switch]$DryRun, [string]$Only = "")

$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')

$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083"
$idx = Get-Content "$dir\index.json" -Raw | ConvertFrom-Json
$parent = $idx.meta.parent
$cv = $idx.meta.codingVersion
$owner = $idx.meta.owner

Set-Location "C:\Work\nc-agent"
$results = @()

foreach ($c in $idx.cards) {
    if ($Only -and $c.key -ne $Only) { continue }

    $descFile = "$dir\desc\$($c.key).html"
    $fields = "Custom.Owner=$owner;Custom.CodingVersion=$cv"
    if ($c.type -eq "Bug") { $fields = "$fields;Microsoft.VSTS.Build.FoundIn=$cv" }

    $args = @(
        "create",
        "--type", $c.type,
        "--title", $c.title,
        "--sibling", "$parent",
        "--field", $fields,
        "--description-file", $descFile,
        "--format", "html"
    )
    if ($DryRun) { $args += "--dry-run" }

    Write-Host "=== $($c.key) [$($c.type)] ===" -ForegroundColor Cyan
    $out = & devops-link @args 2>&1 | Out-String
    $code = $LASTEXITCODE

    if ($DryRun) {
        Write-Host $out
    } else {
        try {
            $j = $out | ConvertFrom-Json
            if ($j.ok -and $j.id) {
                Write-Host "  created $($j.id)  $($c.title)" -ForegroundColor Green
                $results += [PSCustomObject]@{ key = $c.key; id = $j.id; tag = $c.tag; type = $c.type; title = $c.title; url = $j.url }
            } else {
                Write-Host "  FAILED (exit $code): $out" -ForegroundColor Red
                $results += [PSCustomObject]@{ key = $c.key; id = $null; tag = $c.tag; type = $c.type; title = $c.title; error = $out }
            }
        } catch {
            Write-Host "  UNPARSEABLE (exit $code): $out" -ForegroundColor Red
            $results += [PSCustomObject]@{ key = $c.key; id = $null; tag = $c.tag; type = $c.type; title = $c.title; error = $out }
        }
    }
}

if (-not $DryRun) {
    $results | ConvertTo-Json -Depth 5 | Set-Content "$dir\created.json"
    Write-Host "`n--- summary ---"
    $results | ForEach-Object { "{0,-4} {1,-8} {2}" -f $_.key, $(if ($_.id) { $_.id } else { "FAIL" }), $_.title }
}
