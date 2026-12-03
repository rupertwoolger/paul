# One-shot, no-LLM refresh of the BAW status outputs: gather from DevOps -> build page HTML -> customer PDF.
#   .\baw-status-refresh.ps1 [-Out <pdf path>]
# Summaries come from each card's Customer Summary field (fallback: baw-status-summaries.json).
param([string]$Out)
$ErrorActionPreference = 'Stop'
$B = $PSScriptRoot
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
Push-Location $B
try {
  & (Join-Path $B 'baw-status-gather.ps1')
  node (Join-Path $B 'baw-status-build.js')
  if ($Out) { node (Join-Path $B 'baw-status-pdf.js') $Out } else { node (Join-Path $B 'baw-status-pdf.js') }
} finally { Pop-Location }
