param([int[]]$Ids = @(21813, 21801, 21804, 21811, 21819, 21816, 21799))
# Batch 21813 hand-back: five child tasks per card. Every assign is guarded so a failed parse
# can never fall through to the parent card.
$ErrorActionPreference = 'Stop'
$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
Set-Location C:\Work\nc-agent
$w = "$env:USERPROFILE\.claude\ncompass-backlog\work\batch-21813"
function DL { $o = (devops-link @args 2>&1 | Where-Object { $_ -notmatch 'Deprecation|trace-deprecation' } | Out-String); try { $o | ConvertFrom-Json } catch { throw "devops-link $($args -join ' ') returned non-JSON: $o" } }
function TaskId($r) { $t = $r.task; if (-not $t) { $t = $r }; $tid = $t.id; if (-not $tid) { throw "no task id in $($r | ConvertTo-Json -Compress -Depth 4)" }; [int]$tid }
function AssignTask($taskId, $parent, $to) { if (-not $taskId -or $taskId -eq $parent -or $taskId -lt 22000) { throw "refusing assign of '$taskId'" }; $a = DL assign $taskId --to $to; "  assign $taskId -> $to" }

$out = @{}
foreach ($id in $Ids) {
  "== $id"
  $c = DL task coding $id --state "To Do" --description-file "$w\coding.html"; $cid = TaskId $c
  AssignTask $cid $id 'cocoding@findesolutions.com'
  $null = DL task coding $id --state Done
  $r = DL task code-review $id --state "To Do" --standing-description --description-file "$w\review.html"; $rid = TaskId $r
  $null = DL task code-review $id --state "Ready to Start"
  $t = DL task test $id --state "To Do" --standing-description --description-file "$w\test.html"; $tid = TaskId $t
  AssignTask $tid $id 'dfogarty@findesolutions.com'
  $m = DL task merge $id --state "To Do" --standing-description --description-file "$w\merge.html"; $mid = TaskId $m
  $n = DL task release-notes $id --state "To Do"; $nid = TaskId $n
  $null = DL task release-notes $id --state "Ready to Start"
  AssignTask $nid $id 'rhw@findesolutions.com'
  $null = DL tag $id --remove cocoder-in-progress
  $null = DL tag $id --add cocoder-review
  "  coding $cid  review $rid  test $tid  merge $mid  notes $nid"
  $out["$id"] = @{ coding = $cid; review = $rid; test = $tid; merge = $mid; releaseNotes = $nid }
}
$out | ConvertTo-Json -Depth 3 | Set-Content "$w\tasks-created.json"
