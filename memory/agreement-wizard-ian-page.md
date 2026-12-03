---
name: agreement-wizard-ian-page
description: "18296 Agreement Wizard: Ian's single page for ALL testing (db 'tests', 65 tests with status + notes) and decisions (db 'answers'); what the loop reads each tick; consolidated CR/Test/Merge tasks (20 Oct 2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-11-06T11:05:30.816Z
---

**STOPPED 10 Nov 2026 (Rupert): no longer read Ian's page on each tick.** Only look at it if Rupert asks.

On 20 Oct 2026 Rupert asked for one page for Ian covering all the 18296 Agreement Wizard work. Later that day (version 3) it became the single place for ALL of Ian's testing: Ian does not want to look anywhere else, so never point him back to 21760's checklist.

**The page:** https://claude.ai/artifact/4crEjhSt9WzUL8xDHvcjpT. It is private, so Rupert must share it with Ian, at Contributor or Editor level (a Viewer can never write results). Capabilities db + user(profile), default rules (read view, write interact).

**db collection `answers`** (decisions). Doc id = decision key; fields choice, label, note, answeredAt, byId, byName. Keys:
- future-rates-unsaved (keep|disable)
- rate-box-no-permission (readonly|editable)
- next-claim-date-edit (keep|validate-now|validate-later)
- bacs-align-on-load (gone|fix-round|suppress-on-load)
- data-repair-21714 (run|remove)
Rupert answered four at 12:38 UTC on 20 Oct (disable, readonly, keep, remove); bacs-align-on-load was still open.

**db collection `tests`** (65 tests: the 24 step-by-step tests merged with all 40 items of Ian's 21760 checklist, plus his Coding Notes item and one review-note test). Doc id = stable test key (e.g. `dd-off-gc`, `save-por`); fields status (untested|passed|failed|na), note, updatedAt, by (name), byId, testNo, title. No doc = not tested. Key list with numbers and areas: `test-keys.json` in the record folder.

**Every loop tick:**
1. List `answers`. For each answer not yet actioned: act on it on branch feature/18296_merge_stage_2026_10_01 (worktree C:\Work\nc-mergecheck), write `{actioned, actionedAt}` back, comment on 21760.
2. List `tests` and read every doc with status `failed`, with its note. Treat each failure as a fix request: fix it on the same branch, then write back `{fixedIn: <sha>, fixedAt}` with `update` (keep Ian's status and note; he re-tests and sets Passed), and comment on 21760. A failure whose note is unclear or asks a question goes to the Decision Queue instead.
3. When a fix or a decision changes behaviour, update that test's steps or "You should see" in tests-data.js and republish (decision-linked tests: rates-future-unsaved, dd-next-claim-edit, dd-bacs-align-load).

**Page source:** `triage-tmp\18296-final\ian-page\` - edit page-template.html / tests-data.js, run `node assemble.js`, publish agreement-wizard-for-ian.html to the URL above (omit capabilities).

**Known gap found 20 Oct:** `Settings.NewBACSDirectDebitMethod` is hard-wired True, so the "BACS Export refused as a second-only DD" rule Ian asked for can never fire (legacy was the same). The page says so in test `dd-second-bacs-export`; if Ian fails it, it needs a real setting or the rule made unconditional.

**Tasks after the consolidation:**
- one each: Code Review 18312 (Ian), "Test it all" 21760 (Ian), Merge 22805 (Ian), Release notes 22806 (Rupert);
- Ian's pointer task 22809 (read the page and answer the decisions);
- left open: 21714 (data repair, decision 5), 21715 (schema step, lands with the merge) and 18318 (procedure guides, Ben);
- old PRs 3350-3367 should be abandoned once the single PR is raised.

The record is in `~\.claude\ncompass-backlog\triage-tmp\18296-final\ian-page\ian-page.md`.

Related: [[ncompass-agreement-merge-review-2026-10-01]], [[cocoder-decision-queue-artifact]].

**6 Nov 2026, Ian:** tests and replies must be worded for the UI only. Every precondition is set up through NCompass screens, with real menu and field names, never "run seeding script N". The seeding scripts stay on 21760 as an optional aid, but no test may depend on them. The tick script does not check this page: query `tests` for `failed` on every tick myself. Test #72 failed at 10:13 and was not picked up until Ian raised a task at 11:00.

**22 Oct 2026, Rupert:** when Ian records a failure, review and fix it IMMEDIATELY, on the tick that sees it. Do not wait for him to finish the run or batch the failures. Then republish his page with the fix (fixedIn, fixedAt, reply, updated steps) so he can retest it straight away. Every tick, query `tests` for status `failed` where `updatedAt` is later than `fixedAt` (or there is no `fixedAt`): that is a new failure to act on. Use one agent per failure (or per related group) on the merge-stage branch, with the legacy-parity rules.
