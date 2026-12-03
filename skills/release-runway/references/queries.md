# Release Runway — the data gathering

Every figure on the page comes from one of these. Read `../backlog-run/references/env.md` first for
the PATH prefix and `DEVOPS_LINK_PAT`; all of these run from the agent worktree
(`config.worktree`, currently `C:\Work\nc-agent`) so `devops-link` resolves the right repo.

Write results to the session scratchpad, not the state folder — this skill produces one artifact,
not a cache.

## 1. Active pull requests, with target branch, merge status and linked cards

`devops-link` has no bulk PR list, so this is REST. One call for the list, then one per PR for its
work items (~105 calls, a few seconds).

```powershell
$pat = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')
$h = @{ Authorization = "Basic " + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$pat")) }
$repo = "8c8a7ee4-94fc-445f-83ad-a7a6bab23930"
$base = "https://findesolutions.visualstudio.com/_apis/git/repositories/$repo/pullrequests"
$r = Invoke-RestMethod -Headers $h -Uri "$base`?searchCriteria.status=active&`$top=200&api-version=7.0"
foreach ($p in $r.value) {
  $w = Invoke-RestMethod -Headers $h -Uri "$base/$($p.pullRequestId)/workitems?api-version=7.0"
  # keep: pullRequestId, title, sourceRefName, targetRefName, isDraft, createdBy, mergeStatus, $w.value.id
}
```

`mergeStatus` is the field that matters: `succeeded` merges cleanly, **`conflicts` needs a rebase
before anyone reviews it**. Group by `targetRefName` — PRs into `feature/*` are stacks, not release
work, and collapse when the chain is merged bottom-up.

## 2. Open cards by release

```powershell
# the IN list is the live versions from backlog.json runReleaseBranches plus the placeholder - never a literal typed here
$wiql = "SELECT [System.Id] FROM WorkItems WHERE [Custom.CodingVersion] IN ('11.17','11.18','11.19','11.20','11.21','Next Release After Tested OK') AND [System.State] NOT IN ('Removed') ORDER BY [System.Id]"
devops-link query --wiql "$wiql" --fields "System.WorkItemType,System.State,System.Title,System.AssignedTo,System.Tags,Custom.CodingVersion,Custom.Owner,System.Parent" 1> cards.json
```

`gather.ps1` ORs two more clauses onto that WHERE, each open cards only (`NOT IN ('Done','Removed')`) whatever their
Coding Version: Allens cards (tag or title, PBIs and Bugs), and since 18 Nov every card with
`[Custom.Billing] = 'Charge accepted'` (Decision Queue k1118chargeall), so tier 2 is complete. The estimates query
carries the same two clauses; release progress (2b) does not.

`--fields` must be **one quoted argument** or PowerShell splits it on the commas. Returns PBIs and
Bugs only — Tasks carry no Coding Version, which is why step 3 is separate. **The placeholder must
be in the list**: a `Next Release After Tested OK` card left out here vanishes from every queue and
its work reads as off-plan in the day review. It ranks with the schema branch's release
(`runSchemaBranch`).

### 2b. Release progress (22 Oct 2026)

`gather.ps1` runs the same IN list again with `--fields "System.WorkItemType,System.State,Custom.CodingVersion,System.AreaPath,Microsoft.VSTS.Common.ClosedDate"`
into `release-progress.json`: Done cards included, for "% closed" and the testing split by area. It never feeds
ranking or lanes.

## 3. Every open task, joined locally

```powershell
$wiql = "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Task' AND [System.State] NOT IN ('Done','Removed') ORDER BY [System.Id]"
devops-link query --wiql "$wiql" --fields "System.State,System.Title,System.AssignedTo,System.Parent,System.ChangedDate" 1> tasks.json
```

**WIQL cannot `ORDER BY [System.Parent]`** (400). Select it and sort client-side. Join to the cards
from step 2 on `System.Parent`; a task's kind is the text before the first `" - "` in its title
(`Test`, `Code Review`, `Coding`, `Update release notes`, `Documentation`, `Queries`, …).

## 4. The estimate fields

Already on most cards from `backlog-survey`:

- `Custom.EstimatedTestMins`, `Custom.EstimatedCodeReviewMins`, `Custom.EstimatedTokenLoadinThousands`
- `Custom.RFT` exists but reads `Not set` on every card — **not** a readiness signal. The child
  task's state is.

Total only tasks in `Ready to Start` / `In Progress`. Cards with no estimate sort last; never invent
one.

## 5. Which cards have drafted release notes

Use the batch endpoint rather than pulling note bodies through `query` — the notes are long.

```powershell
$body = @{ ids = @(...); fields = @('System.Id','Custom.CodingVersion','Custom.DraftReleaseNotes','Custom.ReleaseNotesContent') } | ConvertTo-Json -Depth 4
Invoke-RestMethod -Headers $h -Method Post -ContentType 'application/json' `
  -Uri "https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitemsbatch?api-version=7.0" -Body $body
```

100 ids per POST. A non-empty value in either field means accept-and-close rather than write.

## 6. Is a card's code actually in the release?

Two checks; the second is authoritative.

```powershell
# weak: commit-message grep. Misses merges whose message omits the id, and matches substrings.
# <branch> = the card's release branch, or the schema branch (runSchemaBranch) for a 'Next Release After Tested OK' card
git -C C:\Work\nc-agent log origin/<branch> --oneline --grep "<id>"

# authoritative: the card's own PR links and their status
$w = Invoke-RestMethod -Headers $h -Uri ".../wit/workitems/<id>?`$expand=relations&api-version=7.0"
$w.relations | Where-Object { $_.rel -eq 'ArtifactLink' -and $_.url -match 'PullRequestId' }
# url shape: vstfs:///Git/PullRequestId/<projectGuid>/<repoGuid>/<prId>
```

`completed` into the release branch = it ships. `active` = it does not, however finished the card
looks. **Check the repo GUID**: NCM and Sync Tool cards link PRs in other repositories and do not
ride the NCompass release at all.

Which point-release build carries it: every push to `releases/NNNN` is tagged `pr/NNNN/PR<n>`
(lightweight), the build testers name as `11.NN.PR<n>`. A `Next Release After Tested OK` card's
test build is labelled with the **schema branch's** number (`1119PR12` from `releases/1119`) even
if the Merge task later puts it in 11.20 — the label says what it was built from, not where it ships.

```powershell
git -C C:\Work\nc-agent for-each-ref --sort=-creatordate --format='%(refname:short) %(creatordate:format:%a %d %H:%M)' refs/tags/pr/<NNNN>/ | Select-Object -First 5
git -C C:\Work\nc-agent tag --contains <sha> --list 'pr/<NNNN>/*'     # the builds that contain a change
```

`refs/tags/pr/*` matches nothing below `pr/<NNNN>/` — give the branch folder with a trailing slash.
In PowerShell, `$pid` is read-only: name a PR-id variable anything else.

## 7. Test-merge the release train

The cheapest way to know whether the train is blocked. Do it on a detached head in the worktree and
always abort.

```powershell
# one step per pair from the schema branch (runSchemaBranch, e.g. releases/1119) up to the newest release
git -C C:\Work\nc-agent checkout --detach origin/releases/<N+1> --quiet
git -C C:\Work\nc-agent merge origin/releases/<N> --no-commit --no-ff
git -C C:\Work\nc-agent diff --name-only --diff-filter=U     # the conflicting files
git -C C:\Work\nc-agent merge --abort
```

A step behind matters doubly now: a `Next Release After Tested OK` card can only be completed into
a release later than the schema branch once that release holds the schema branch, so a train behind
blocks every placeholder Merge task that chooses the later release. Report it as a hand-off item.

**A clean test-merge is not proof the merge is easy.** Conflict *count* understates it: measure the
divergence too (`git diff --stat A...B` on the conflicting files, and `git log --oneline A..B | wc -l`
for how far ahead the branches are). On 22 Sep a "four hunk" conflict was really 435 changed lines
in one file and 628 in another, across 211 commits — a reconciliation of two evolutions, not a
forward-port. Report the magnitude, not just the file names.

Also confirm the schema steps are contiguous afterwards: `SchemaChanges.vb` and
`lngDatabaseSchemaVersion` auto-merge *without conflicting*, which is exactly how a gap reaches a
customer and halts an upgrade.

## 8. Budget, if a backlog-run is being scheduled alongside

`~\.claude\ncompass-backlog\usage-log.jsonl`, summed against `config.json` budgets — weekly resets
Monday 15:59 local. Only relevant if the evening run is also going to queue work.
