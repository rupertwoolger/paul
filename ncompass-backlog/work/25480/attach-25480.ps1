# Card 25480: upload files as the bot (PAT) and attach them to the card; prints name=url per file.
param([string[]]$Files)
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }
$base = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit'
$ops = @()
foreach ($f in $Files) {
  $name = [IO.Path]::GetFileName($f)
  $up = Invoke-RestMethod -Method Post -Uri "$base/attachments?fileName=$([Uri]::EscapeDataString($name))&api-version=7.1" -Headers $h -ContentType 'application/octet-stream' -InFile $f
  "$name=$($up.url)"
  $ops += @{ op = 'add'; path = '/relations/-'; value = @{ rel = 'AttachedFile'; url = $up.url; attributes = @{ comment = 'Card 25480 initial version for Ben (made-up test data)' } } }
}
$body = ConvertTo-Json -Depth 6 @($ops)
$r = Invoke-RestMethod -Method Patch -Uri "$base/workitems/25480?api-version=7.1" -Headers $h -ContentType 'application/json-patch+json' -Body $body
"attached; card rev $($r.rev), relations $(@($r.relations).Count)"
