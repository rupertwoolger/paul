#Requires -Version 7.5
<#
.SYNOPSIS
  The testers' questions fast lane: waits for a question to Paul without spending any tokens.

.DESCRIPTION
  Runs `devops-link questions --json` every 20 seconds (one WIQL call when nothing is waiting).
  Questions already handed to Paul are listed in paul-questions-inflight.json and dropped; any
  others are claimed there and printed as ONE JSON line, and the script exits 0. That exit is
  what wakes the "Paul questions" session (`/backlog-run questions`), which started this with the
  Bash tool's run_in_background and is otherwise idle.

  A failed poll (network, a DevOps 5xx, a timeout) is logged to paul-questions-watch.log and
  polling goes on. After 8 hours with nothing it exits 3, printing nothing, so the session
  re-arms it. It never exits sooner unless a question arrives.

  Exit codes:
    0  questions handed over (the JSON line on stdout), or -Release done
    3  8 hours with no question: re-arm
    4  another watcher is already running (started without -Takeover): do not re-arm
    1  the script itself failed (no node, no CLI): see the message

  In-flight file: a JSON array of { taskId, n, startedAt } - one entry per question handed to
  Paul and not yet answered. An entry is released by `-Release <taskId>:<n>[,...]` once the
  answer is posted, and treated as released after 15 minutes in case its answering agent died.

.PARAMETER Takeover
  Stop any other running watcher first. Use it when a session starts the lane; never on a
  re-arm, so two sessions cannot keep stopping each other's watchers.

.PARAMETER Release
  Comma-separated <taskId>:<n> pairs to remove from the in-flight file; exits at once.

.EXAMPLE
  pwsh -NoProfile -File paul-questions-watch.ps1 -Takeover
  pwsh -NoProfile -File paul-questions-watch.ps1 -Release 23412:1,23412:2
#>
param(
  [switch]$Takeover,
  [string]$Release,
  [int]$IntervalSeconds = 20,
  [double]$MaxHours = 8,
  [int]$InflightMinutes = 15,
  [int]$PollTimeoutSeconds = 120,
  # Log every poll's result and time (otherwise only failures, hand-overs and an hourly line).
  [switch]$TracePolls,
  # For a dry test only: a script standing in for the devops-link CLI.
  [string]$CliPath
)

$ErrorActionPreference = 'Stop'
$State = $PSScriptRoot
$InflightPath = Join-Path $State 'paul-questions-inflight.json'
$LogPath = Join-Path $State 'paul-questions-watch.log'
$PidPath = Join-Path $State 'paul-questions-watch.pid'

function Write-Log([string]$Message) {
  try {
    if ((Test-Path $LogPath) -and (Get-Item $LogPath).Length -gt 1MB) {
      $tail = Get-Content $LogPath -Tail 2000
      Set-Content -Path $LogPath -Value $tail -Encoding utf8
    }
    Add-Content -Path $LogPath -Value "$(Get-Date -Format 'yyyy-MM-ddTHH:mm:sszzz') [$PID] $Message" -Encoding utf8
  } catch {
    # The log is a convenience; a locked log file never stops the watcher.
  }
}

# The in-flight file is written by this script (claims) and by the session (releases), so every
# read-modify-write holds one named mutex: a release can never overwrite a claim made meanwhile.
function Use-Inflight([scriptblock]$Body) {
  $mutex = [System.Threading.Mutex]::new($false, 'Local\NCompassPaulQuestionsInflight')
  $owned = $false
  try {
    try { $owned = $mutex.WaitOne(15000) } catch [System.Threading.AbandonedMutexException] { $owned = $true }
    & $Body
  } finally {
    if ($owned) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
  }
}

# Emits the entries one by one; callers collect them with @(...).
function Read-Inflight {
  if (-not (Test-Path $InflightPath)) { return }
  try {
    $raw = Get-Content -Raw $InflightPath
    if ([string]::IsNullOrWhiteSpace($raw)) { return }
    $items = $raw | ConvertFrom-Json -DateKind String -NoEnumerate
    foreach ($item in @($items)) {
      if ($null -ne $item -and $null -ne $item.taskId) { $item }
    }
  } catch {
    Write-Log "in-flight file unreadable, treated as empty: $($_.Exception.Message)"
  }
}

function Write-Inflight($Items) {
  $tmp = "$InflightPath.tmp"
  ConvertTo-Json -InputObject @($Items) -Depth 4 | Set-Content -Path $tmp -Encoding utf8
  Move-Item -Path $tmp -Destination $InflightPath -Force
}

function Test-Live($Entry, [datetimeoffset]$Now) {
  try {
    return [datetimeoffset]::Parse([string]$Entry.startedAt) -gt $Now.AddMinutes(-$InflightMinutes)
  } catch {
    return $false
  }
}

# --- Release mode: the session calls this once an answer is posted. ---
if ($Release) {
  $keys = @($Release -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
  Use-Inflight {
    $now = [datetimeoffset]::Now
    $kept = @(Read-Inflight | Where-Object { ($keys -notcontains "$($_.taskId):$($_.n)") -and (Test-Live $_ $now) })
    Write-Inflight $kept
  }
  Write-Log "released $($keys -join ', ')"
  exit 0
}

# --- One watcher at a time. ---
if (Test-Path $PidPath) {
  $previous = 0
  [void][int]::TryParse(((Get-Content -Raw $PidPath) -split '\s+')[0], [ref]$previous)
  if ($previous -gt 0 -and $previous -ne $PID) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $previous" -ErrorAction SilentlyContinue
    if ($process -and $process.CommandLine -match 'paul-questions-watch\.ps1') {
      if (-not $Takeover) {
        Write-Log "another watcher is running (PID $previous); exiting 4"
        [Console]::Out.WriteLine("Another paul-questions watcher is already running (PID $previous). Not re-arming; use -Takeover to replace it.")
        exit 4
      }
      Stop-Process -Id $previous -Force -ErrorAction SilentlyContinue
      Write-Log "took over from PID $previous"
    }
  }
}
Set-Content -Path $PidPath -Value "$PID $(Get-Date -Format o)" -Encoding utf8

# --- The CLI, run directly with node: no shim, no shell, the PAT from the user environment. ---
if (-not $env:DEVOPS_LINK_PAT) {
  $env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User')
}
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { $node = 'C:\Program Files\nodejs\node.exe' }
$cli = if ($CliPath) { $CliPath } else { Join-Path $env:APPDATA 'npm\node_modules\devops-link\out\cli\index.js' }
if (-not (Test-Path $node) -or -not (Test-Path $cli)) {
  Write-Log "cannot start: node '$node' or devops-link '$cli' is missing"
  [Console]::Error.WriteLine("paul-questions-watch: node or devops-link not found ($node, $cli).")
  exit 1
}
if (-not $env:DEVOPS_LINK_PAT) {
  Write-Log 'cannot start: DEVOPS_LINK_PAT is not set'
  [Console]::Error.WriteLine('paul-questions-watch: DEVOPS_LINK_PAT is not set for this user.')
  exit 1
}

function Invoke-Questions {
  $info = [System.Diagnostics.ProcessStartInfo]::new($node)
  $info.ArgumentList.Add($cli)
  $info.ArgumentList.Add('questions')
  $info.ArgumentList.Add('--json')
  $info.WorkingDirectory = $State
  $info.UseShellExecute = $false
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $process = [System.Diagnostics.Process]::Start($info)
  $stdout = $process.StandardOutput.ReadToEndAsync()
  $stderr = $process.StandardError.ReadToEndAsync()
  if (-not $process.WaitForExit($PollTimeoutSeconds * 1000)) {
    try { $process.Kill($true) } catch { }
    return @{ ok = $false; error = "timed out after $PollTimeoutSeconds s" }
  }
  $process.WaitForExit()
  if ($process.ExitCode -ne 0) {
    $why = ($stderr.Result -split "`r?`n" | Where-Object { $_ -and $_ -notmatch 'DeprecationWarning|trace-deprecation' }) -join ' '
    return @{ ok = $false; error = "exit $($process.ExitCode): $($why.Substring(0, [Math]::Min(400, $why.Length)))" }
  }
  try {
    $tasks = $stdout.Result | ConvertFrom-Json -DateKind String -NoEnumerate
    return @{ ok = $true; tasks = @($tasks) }
  } catch {
    return @{ ok = $false; error = "unreadable output: $($_.Exception.Message)" }
  }
}

Write-Log "watching every $IntervalSeconds s for up to $MaxHours h"
$clock = [System.Diagnostics.Stopwatch]::StartNew()
$failures = 0
$polls = 0
$failedPolls = 0
$nextHeartbeat = 1.0
while ($clock.Elapsed.TotalHours -lt $MaxHours) {
  try {
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    $poll = Invoke-Questions
    $polls += 1
    if ($TracePolls) {
      Write-Log ("poll {0}: {1} in {2} ms" -f $polls, $(if ($poll.ok) { "$($poll.tasks.Count) task(s) waiting" } else { 'failed' }), $timer.ElapsedMilliseconds)
    }
    # Once an hour, one line saying the lane is alive - the only trace a quiet watcher leaves.
    if ($clock.Elapsed.TotalHours -ge $nextHeartbeat) {
      Write-Log "still watching: $polls polls, $failedPolls failed"
      $nextHeartbeat += 1.0
    }
    if (-not $poll.ok) {
      $failures += 1
      $failedPolls += 1
      Write-Log "poll failed ($failures in a row): $($poll.error)"
    } else {
      if ($failures -gt 0) { Write-Log "polling again after $failures failed polls" }
      $failures = 0
      if ($poll.tasks.Count -gt 0) {
        $handed = @(Use-Inflight {
          $now = [datetimeoffset]::Now
          $live = @(Read-Inflight | Where-Object { Test-Live $_ $now })
          $held = @{}
          foreach ($entry in $live) { $held["$($entry.taskId):$($entry.n)"] = $true }
          $new = @(foreach ($task in $poll.tasks) {
              $waiting = @($task.questions | Where-Object { -not $held["$($task.taskId):$($_.n)"] })
              if ($waiting.Count -gt 0) {
                $task.questions = $waiting
                $task
              }
            })
          if ($new.Count -gt 0) {
            $claims = @(foreach ($task in $new) {
                foreach ($question in $task.questions) {
                  [pscustomobject]@{ taskId = $task.taskId; n = $question.n; startedAt = $now.ToString('o') }
                }
              })
            Write-Inflight (@($live) + $claims)
            $new
          }
        })
        if ($handed.Count -gt 0) {
          $line = ConvertTo-Json -InputObject @($handed) -Depth 10 -Compress
          Write-Log ("handed over " + (@($handed | ForEach-Object { $t = $_; $t.questions | ForEach-Object { "$($t.taskId) Q$($_.n)" } }) -join ', '))
          Remove-Item -Path $PidPath -ErrorAction SilentlyContinue
          [Console]::Out.WriteLine($line)
          exit 0
        }
      }
    }
  } catch {
    $failures += 1
    Write-Log "poll error ($failures in a row): $($_.Exception.Message)"
  }
  Start-Sleep -Seconds $IntervalSeconds
}

Write-Log "no question in $MaxHours h; exiting 3 to be re-armed"
Remove-Item -Path $PidPath -ErrorAction SilentlyContinue
exit 3
