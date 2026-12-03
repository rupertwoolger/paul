# Scratch harness for card 22138 - not committed. Runs under Windows PowerShell 5.1 (.NET Framework).
# Live part is read-only: tags, commitsBatch, single commits, work item batch reads.
param([string]$Older = '1119PR110', [string]$Newer = '1119PR122')
$ErrorActionPreference = 'Stop'
$out = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\22138'
Add-Type -Path 'C:\Work\ntq-agent\src\NCompassTestQueue\bin\Debug\Newtonsoft.Json.dll'
$asm = [Reflection.Assembly]::LoadFrom('C:\Work\ntq-agent\src\NCompassTestQueue\bin\Debug\NCompassTestQueue.exe')

# ---- 1. Fake comparison: every shape of note and every combination of version/build ----
function New-Card($id, $note, $version, $build, $pr) {
    $item = New-Object NCompassTestQueue.DevOps.WorkItem
    $item.Id = $id; $item.WorkItemType = 'Bug'; $item.Title = "Card $id"
    $item.ReleaseNotes = $note; $item.CodingVersion = $version
    $card = New-Object NCompassTestQueue.Builds.ComparedCard
    $card.Item = $item; $card.HasPullRequest = $pr
    if ($build) { $card.FirstBuild = [NCompassTestQueue.Builds.BuildTag]::Parse($build) }
    return $card
}
$c = New-Object NCompassTestQueue.Builds.BuildComparison
$c.Older = [NCompassTestQueue.Builds.BuildTag]::Parse('1119PR110')
$c.Newer = [NCompassTestQueue.Builds.BuildTag]::Parse('1119PR122')
$c.Cards.Add((New-Card 1001 '## Stock Move for Bins<br>Bins can now be moved in one step.<br><br>Go to _Stock &gt; Bins_.' '11.19' '1119PR111' $true))
$c.Cards.Add((New-Card 1002 '## Heading only, version only' '11.19' $null $true))
$c.Cards.Add((New-Card 1003 '## Build only - no Coding Version<br>Body text.' '' '1119PR119' $true))
$c.Cards.Add((New-Card 1004 'A feature note with no heading.<br>Second line.' '11.18' '1119PR113' $false))
$c.Cards.Add((New-Card 1005 '- Fixed the picking job error.' '11.19' '1119PR121' $true))
$c.Cards.Add((New-Card 1006 '- Two-line fix bullet.<br>It wraps onto a second line.' '' '' $true))
$c.Cards.Add((New-Card 1007 '- Fix with neither known, and no PR.' '' '' $false))
$opts = New-Object NCompassTestQueue.Builds.ReleaseNotesOptions
$opts.IncludeWorkItemLinks = $true; $opts.IncludeInternalNotes = $false
$opts.OrganizationUrl = 'https://example.invalid'; $opts.Project = 'P'
$doc = [NCompassTestQueue.Builds.ReleaseNotesDocument]::Build($c, $opts)
Set-Content -Path "$out\fake-release-notes.md" -Value $doc.Markdown -Encoding UTF8
Set-Content -Path "$out\fake-release-notes.html" -Value $doc.Html -Encoding UTF8
"Fake: missing Coding Version with a PR -> " + (($c.CardsMissingCodingVersion()) -join ', ')

# ---- 2. Live comparison, read-only ----
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$client = New-Object NCompassTestQueue.DevOps.AdoClient('https://findesolutions.visualstudio.com', 'NCompass Advanced Retail', $pat)
$config = New-Object NCompassTestQueue.Configuration.PipelineConfig
$comparer = New-Object NCompassTestQueue.Builds.BuildComparer($client, $config)
$sw = [Diagnostics.Stopwatch]::StartNew()
$live = $comparer.CompareAsync($Older, $Newer, $null, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
"Live compare: $($live.CommitCount) commits, $($live.Cards.Count) cards in $($sw.ElapsedMilliseconds) ms"
$sw.Restart()
$comparer.FindFirstBuildsAsync($live, $null, [Threading.CancellationToken]::None).GetAwaiter().GetResult()
"First builds found in $($sw.ElapsedMilliseconds) ms. Problem: '$($live.FirstBuildsProblem)'"
foreach ($card in $live.Cards) {
    $fb = if ($card.FirstBuild) { $card.FirstBuild.BuildNumber } else { '-' }
    "{0} cv='{1}' pr={2} first={3} commits={4} {5}" -f $card.Item.Id, $card.Item.CodingVersion, $card.HasPullRequest, $fb, $card.CommitIds.Count, $card.Item.Title
}
"Missing Coding Version with a PR: " + (($live.CardsMissingCodingVersion()) -join ', ')
$liveDoc = [NCompassTestQueue.Builds.ReleaseNotesDocument]::Build($live, $opts)
$stem = "$out\" + [NCompassTestQueue.Builds.ReleaseNotesDocument]::FileStem($live)
Set-Content -Path "$stem.md" -Value $liveDoc.Markdown -Encoding UTF8
Set-Content -Path "$stem.html" -Value $liveDoc.Html -Encoding UTF8
"Written $stem.md/.html"
