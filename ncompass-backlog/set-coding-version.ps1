param([int[]]$Ids, [string]$From = '11.19', [string]$To = 'Next Release After Tested OK')
# Sets Coding Version on each card as the bot, only if it still reads $From (rev-pinned), and reads it back.
$ErrorActionPreference = 'Stop'
$pat = $env:DEVOPS_LINK_PAT; if (-not $pat) { $pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User') }
$auth = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat"))
$base = "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitems"
foreach ($id in $Ids) {
  try {
    $w = Invoke-RestMethod -Headers @{ Authorization = $auth } -Uri "$base/$id`?fields=Custom.CodingVersion,System.Title&api-version=7.1"
    $cur = "$($w.fields.'Custom.CodingVersion')"
    if ($cur -ne $From) { "{0}  SKIPPED - Coding Version is now '{1}'" -f $id, $cur; continue }
    $body = ConvertTo-Json -Depth 3 @(
      @{ op = 'test'; path = '/rev'; value = $w.rev },
      @{ op = 'replace'; path = '/fields/Custom.CodingVersion'; value = $To })
    $null = Invoke-RestMethod -Headers @{ Authorization = $auth; 'Content-Type' = 'application/json-patch+json' } -Method Patch -Uri "$base/$id`?api-version=7.1" -Body $body
    $back = (Invoke-RestMethod -Headers @{ Authorization = $auth } -Uri "$base/$id`?fields=Custom.CodingVersion&api-version=7.1").fields.'Custom.CodingVersion'
    "{0}  {1} -> {2}   {3}" -f $id, $cur, $back, $w.fields.'System.Title'
  } catch { "{0}  FAILED: {1}" -f $id, $_.Exception.Message }
}
