$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
$env:AZURE_DEVOPS_EXT_PAT = $env:DEVOPS_LINK_PAT
$org = "https://findesolutions.visualstudio.com"
$dir = "C:\Users\RupertWoolger\.claude\ncompass-backlog\split-20083\answers"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

Set-Location "C:\Work\nc-agent"

foreach ($id in 20096..20108) {
    # card fields (state, tags, changed date) + any edited note fields
    $w = az boards work-item show --id $id --organization $org -o json 2>$null | ConvertFrom-Json
    $f = $w.fields
    $meta = [PSCustomObject]@{
        id          = $id
        title       = $f.'System.Title'
        state       = $f.'System.State'
        tags        = $f.'System.Tags'
        changed     = $f.'System.ChangedDate'
        changedBy   = $f.'System.ChangedBy'.displayName
        rev         = $w.rev
        codingNotes = $f.'Custom.CodingNotes'
        description = $f.'System.Description'
    }
    $meta | ConvertTo-Json -Depth 4 | Set-Content "$dir\meta-$id.json"

    # comments
    & devops-link comments $id --count 15 1> "$dir\comments-$id.json" 2>$null
    $len = if (Test-Path "$dir\comments-$id.json") { (Get-Item "$dir\comments-$id.json").Length } else { 0 }
    "{0}  rev={1,-3} changedBy={2,-16} tags=[{3}]  commentsBytes={4}" -f $id, $w.rev, $meta.changedBy, $f.'System.Tags', $len
}
