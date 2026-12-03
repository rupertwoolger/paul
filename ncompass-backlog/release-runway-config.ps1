# Shared release constants for the runway scripts, read once from backlog.json (the runner's state file)
# so no script carries its own version list. Dot-source it beside the script when it has been copied
# there (a scratch folder, a fixture), else from the state folder:
#   $rrCfg = if (Test-Path "$PSScriptRoot\release-runway-config.ps1") { "$PSScriptRoot\release-runway-config.ps1" } else { "$HOME\.claude\ncompass-backlog\release-runway-config.ps1" }
#   . $rrCfg
# It exposes $RR plus RRIsPlaceholder / RRLabel. backlog.json is likewise looked for beside this file
# first (a test fixture), then in the state folder. The Node twin is release-runway-config.js.
#
# A card whose Coding Version is the placeholder ("Next Release After Tested OK", the exact picklist
# value) is coded against the schema branch and gets its real version only when its Merge task is
# completed, so it ranks WITH the schema-branch release everywhere and is shown as "Next release".
$rrStateDir = Join-Path $HOME '.claude\ncompass-backlog'
$rrFile = @((Join-Path $PSScriptRoot 'backlog.json'), (Join-Path $rrStateDir 'backlog.json')) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $rrFile) { throw "release-runway-config: backlog.json not found beside the script or in $rrStateDir" }
$rrB = Get-Content $rrFile -Raw | ConvertFrom-Json
$rrSchemaBranch = [string]$rrB.runSchemaBranch
if ($rrSchemaBranch -notmatch '^releases/(\d\d)(\d\d)$') { throw "release-runway-config: runSchemaBranch '$rrSchemaBranch' in $rrFile is not releases/NNMM" }
$rrSchemaVersion = "$($Matches[1]).$($Matches[2])"
$rrMap = $rrB.runReleaseBranches
$rrVersions = @($rrMap.PSObject.Properties.Name | Where-Object { $_ -match '^\d\d\.\d\d$' } | Sort-Object { [version]$_ })
if (-not $rrVersions.Count) { throw "release-runway-config: runReleaseBranches in $rrFile has no NN.MM versions" }
$RR = [pscustomobject]@{
  file            = $rrFile
  placeholder     = 'Next Release After Tested OK'
  schemaBranch    = $rrSchemaBranch                                   # releases/1118
  schemaVersion   = $rrSchemaVersion                                  # 11.18
  schemaDigits    = ($rrSchemaVersion -replace '\.', '')              # 1118
  versions        = $rrVersions                                       # 11.17, 11.18, ... ascending
  digits          = @($rrVersions | ForEach-Object { $_ -replace '\.', '' })
  branches        = @($rrVersions | ForEach-Object { $b = $rrMap.$_; if ($b) { "$b" } else { 'releases/' + ($_ -replace '\.', '') } })
  supportVersions = @($rrVersions | Select-Object -First ([Math]::Max(2, @($rrVersions | Where-Object { [version]$_ -lt [version]$rrSchemaVersion }).Count)))   # 21 Oct run: the two oldest, or every release older than the schema branch if that is more (11.16 joined; 11.17 is empty)
  range           = "$($rrVersions[0])-$($rrVersions[-1])"
}
function RRIsPlaceholder($v) { return ("$v".Trim() -ieq $RR.placeholder) }
function RRLabel($v) { if (RRIsPlaceholder $v) { return 'Next release' } else { return "$v" } }
