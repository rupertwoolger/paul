#Requires -Version 7
<#
.SYNOPSIS
  The two steps of answering a tester's question that have no devops-link command.

.DESCRIPTION
  get-script <cardId> <out.md>
    Reads the card's Test Script field and writes it as the Markdown source the format check
    reads. A Markdown field comes back from Azure DevOps entity-encoded (&quot; &gt; &lt; &amp;),
    so editing the raw read and writing it back would store "&amp;quot;". Prints
    {ok, cardId, path, length, round} or {ok:true, empty:true} when the card has no script
    (its testers are running Notes for Testing).

  post <taskId> <answer.md>
    Posts the file as a Markdown comment on a paul-questions task, as the bot (the PAT in the
    user environment; never printed). Refuses unless the work item is a Task tagged
    paul-questions, the text opens with **Q<n> answer:**, and it holds no angle bracket -
    Azure DevOps strips anything shaped like a tag from a comment, code spans included, so
    rephrase rather than escape. Prints {ok, taskId, commentId, url}.

  Exit codes: 0 done, 2 refused (the message says why), 1 failed.

.EXAMPLE
  pwsh -NoProfile -File paul-questions-tools.ps1 get-script 21167 C:\...\test-script.md
  pwsh -NoProfile -File paul-questions-tools.ps1 post 23412 C:\...\answer-q1.md
#>
param(
  [Parameter(Mandatory, Position = 0)][ValidateSet('get-script', 'post')][string]$Verb,
  [Parameter(Mandatory, Position = 1)][int]$Id,
  [Parameter(Mandatory, Position = 2)][string]$Path
)

$ErrorActionPreference = 'Stop'

function Out-Json($Value) { [Console]::Out.WriteLine((ConvertTo-Json -InputObject $Value -Depth 5 -Compress)) }

$config = Get-Content -Raw (Join-Path $env:USERPROFILE '.devops-link\config.json') | ConvertFrom-Json
$org = $config.organizationUrl.TrimEnd('/')
$project = [Uri]::EscapeDataString($config.project)
$pat = $env:DEVOPS_LINK_PAT
if (-not $pat) { $pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT', 'User') }
if (-not $pat) { [Console]::Error.WriteLine('DEVOPS_LINK_PAT is not set for this user.'); exit 1 }
$headers = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }

function Get-Fields([int]$WorkItemId, [string]$Fields) {
  $uri = "$org/$project/_apis/wit/workitems/${WorkItemId}?fields=$Fields&api-version=7.1"
  return (Invoke-RestMethod -Method Get -Uri $uri -Headers $headers).fields
}

try {
  if ($Verb -eq 'get-script') {
    $fields = Get-Fields $Id 'Custom.TestScript'
    $raw = [string]$fields.'Custom.TestScript'
    if ([string]::IsNullOrWhiteSpace($raw)) {
      Out-Json ([ordered]@{ ok = $true; cardId = $Id; empty = $true })
      exit 0
    }
    # &amp; last, so "&amp;lt;" (a literal "&lt;" in the script) decodes once, to "&lt;".
    $text = $raw.Replace('&lt;', '<').Replace('&gt;', '>').Replace('&quot;', '"').Replace('&#39;', "'").Replace('&amp;', '&')
    Set-Content -Path $Path -Value $text -Encoding utf8NoBOM -NoNewline
    $round = if ($text -match 'Round (\d+)') { [int]$Matches[1] } else { $null }
    Out-Json ([ordered]@{ ok = $true; cardId = $Id; path = $Path; length = $text.Length; round = $round })
    exit 0
  }

  # post
  $body = (Get-Content -Raw $Path).Trim()
  if ($body -notmatch '^\*\*Q\d+ answer:\*\*') {
    [Console]::Error.WriteLine('Refused: the answer must open with **Q<n> answer:** so the runner and the watcher see it as answered.')
    exit 2
  }
  if ($body.Contains('<') -or $body -match '&lt;|&gt;') {
    [Console]::Error.WriteLine('Refused: the answer holds an angle bracket. Azure DevOps strips tag-shaped text from comments (code spans too); rephrase it in words.')
    exit 2
  }
  $fields = Get-Fields $Id 'System.WorkItemType,System.Tags'
  $tags = @(([string]$fields.'System.Tags') -split ';' | ForEach-Object { $_.Trim().ToLowerInvariant() })
  if ($fields.'System.WorkItemType' -ne 'Task' -or $tags -notcontains 'paul-questions') {
    [Console]::Error.WriteLine("Refused: $Id is not a Task tagged paul-questions, so it is not a questions task.")
    exit 2
  }
  $uri = "$org/$project/_apis/wit/workItems/$Id/comments?format=markdown&api-version=7.1-preview.4"
  $json = ConvertTo-Json -InputObject @{ text = $body } -Compress
  $reply = Invoke-RestMethod -Method Post -Uri $uri -Headers $headers -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($json))
  Out-Json ([ordered]@{ ok = $true; taskId = $Id; commentId = $reply.id; url = "$org/$project/_workitems/edit/$Id" })
  exit 0
} catch {
  $status = $_.Exception.Response.StatusCode.value__
  [Console]::Error.WriteLine("Failed ($status): $($_.Exception.Message)")
  exit 1
}
