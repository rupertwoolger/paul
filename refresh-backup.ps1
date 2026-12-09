<#
  Refreshes this backup of Cocoder (Paul) and Paula tooling from the live folders under
  %USERPROFILE%\.claude. Code and config only: data, run output, downloads, logs, backups and
  anything holding a secret are left out. The live folders are only read, never changed.

  Usage:  powershell -ExecutionPolicy Bypass -File C:\Work\paul-backup\refresh-backup.ps1
  Then review `git status`, and commit and push as usual.
#>
$ErrorActionPreference = 'Stop'
$repo   = $PSScriptRoot
$claude = Join-Path $env:USERPROFILE '.claude'

# Directories left out wherever they appear (robocopy /XD matches the folder name, wildcards allowed).
$excludeDirs = @(
  'node_modules', '.git',
  # ncompass-backlog: scratch, downloads, drafts, mock-ups, test and run output
  'triage-tmp', 'kb-drafts', 'attachments', 'att-*', 'mockups', '.devops-link', 'TestResults',
  'build-*', 'ctx-tmp', 'backfill', 'samples', 'reference', '20??-??-??', 'profile', 'edge-profile',
  'zip*', 'screenshots', 'images', 'output', 'out', 'tmp', 'scratch', 'logs', 'dist',
  # ncompass-support: service job state and run output (customer content), old copies, test run state
  'state', 'run-output', 'backup-*', 'e2e-runs',
  # skills: Anthropic-synced skills are not ours
  'synced'
)

# Files left out wherever they appear.
$excludeFiles = @(
  '*.log', '*.bak', '*.bak-*', '*.mdf', '*.ldf', '*.zip', '*.7z', '*.pid', '*.part', '*.err', '*.jsonl',
  '*.pfx', '*.pem', '*.key', '*.p12', '.env', '.env.*', '*.db', '*.sqlite',
  '.credentials.json', 'settings*.json', 'package-lock.json'
  # Files found by the secret / customer-data scan (see README)
)

# Code and config file types copied from ncompass-backlog, which is otherwise mostly card data.
$backlogInclude = @(
  '*.js', '*.mjs', '*.cjs', '*.ts', '*.ps1', '*.psm1', '*.psd1', '*.py', '*.sh', '*.cmd', '*.bat', '*.cs', '*.vbs',
  '*.yaml', '*.yml', 'package.json', 'tsconfig.json', '*.template.html',
  'checkpoint-header.sql', 'rollback-spotcheck.sql',
  'release-runway-style.html', 'release-runway-script.html',
  'implement-brief-common.md', 'session-crons.md', 'spec-stage-handover.md', 'FORMAT.md',
  'AUTOMATED-TESTING-TASK.md', 'routine.md', 'nightly-brief.md', 'README.md'
)

$sources = @(
  @{ Src = Join-Path $claude 'ncompass-backlog'; Dst = 'ncompass-backlog'; Include = $backlogInclude },
  @{ Src = Join-Path $claude 'ncompass-support'; Dst = 'ncompass-support'; Include = @('*') },
  @{ Src = Join-Path $claude 'skills';           Dst = 'skills';           Include = @('*') },
  # Claude Code hooks (9 Dec 2026: paul-status-hook.js feeds the DEV Status dashboard). settings.json itself stays out.
  @{ Src = Join-Path $claude 'hooks';            Dst = 'hooks';            Include = @('*.js') },
  @{ Src = Join-Path $claude 'projects\c--Users-RupertWoolger-source-repos-NCompass-Advanced-Retail\memory'; Dst = 'memory'; Include = @('*') }
)

foreach ($s in $sources) {
  $dst = Join-Path $repo $s.Dst
  if (Test-Path -LiteralPath $dst) { Remove-Item -LiteralPath $dst -Recurse -Force }
  $rcArgs = @($s.Src, $dst) + $s.Include + @('/S', '/R:0', '/W:0', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/XD') + $excludeDirs + @('/XF') + $excludeFiles
  $log = & robocopy @rcArgs
  if ($LASTEXITCODE -ge 8) { $log | Select-String 'ERROR' -Context 0,1 | Out-Host; throw "robocopy failed for $($s.Src) (exit $LASTEXITCODE)" }
  $n = (Get-ChildItem -LiteralPath $dst -Recurse -File -ErrorAction SilentlyContinue).Count
  Write-Host ("{0,-18} {1} files" -f $s.Dst, $n)
}
$global:LASTEXITCODE = 0

# Large files: review before committing.
Get-ChildItem -LiteralPath $repo -Recurse -File | Where-Object { $_.FullName -notmatch '\\\.git\\' -and $_.Length -gt 5MB } |
  ForEach-Object { Write-Warning ("Over 5 MB: {0} ({1:N1} MB)" -f $_.FullName.Substring($repo.Length + 1), ($_.Length / 1MB)) }

# Secret scan: prints paths only. Review every hit before committing; add a file to $excludeFiles to keep it out.
# Matches values, not variable names: "password=$DEVOPS_LINK_PAT" (an env lookup) is not reported.
$secretPattern = '(?i)(password\s*=\s*[^\s$"''*;{]{4,}|password["'']?\s*:\s*["''][^"''$*]{4,}|pwd\s*=\s*[^\s$;]{3,}|bearer\s+[A-Za-z0-9\-_\.]{20,}|-----BEGIN|DEVOPS_LINK_PAT\s*=\s*["'']?[A-Za-z0-9]{20,}|api[_-]?key\s*[=:]\s*["''][A-Za-z0-9\-_]{16,}|\b[a-z0-9]{52}\b|\bgh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{20,})'
$sources | ForEach-Object { Get-ChildItem -LiteralPath (Join-Path $repo $_.Dst) -Recurse -File } |
  Select-String -Pattern $secretPattern |
  ForEach-Object { Write-Warning ("Possible secret, check before committing: {0}:{1}" -f $_.Path.Substring($repo.Length + 1), $_.LineNumber) }
