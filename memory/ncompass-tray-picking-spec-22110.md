---
name: ncompass-tray-picking-spec-22110
description: "PBI 22110 WAS Picking Bins & Trays (GLM) - spec COMPLETE (AC v10, mock-ups v5); go-ahead 2026-10-08 20:03; Part 1 pushed on feature/22110-tray-picking (NCompass/api/WaS, off 21742's branch, CV 11.19, schema 1118); paused on Merge Schema task 22204 (21742) before IDs are reserved; live state in ncompass-backlog items/22110.md"
metadata:
  node_type: memory
  type: project
  originSessionId: 168b7ce8-457a-4caa-a301-ff7f14b83a68
  modified: 2026-10-09T01:29:07.465Z
---

PBI 22110 "WAS - Picking Bins & Trays" (raised by Ben Barter, Owner David Pinder, assigned Rupert, tag GLM = GLM Spares, Billing No charge, state New, no Coding Version, area WAS).

History:
- 7 Oct: spec restructured into AC and Coding Notes.
- 8 Oct: three review rounds (Ben, plus Neil Cumpstey in the first) folded in. AC is now v4: no open questions, 11 images. Coding Notes has dated entries (7 Oct, 8 Oct x3).
- Queries task 22163 closed Done. The card has no claude-* tag, so the backlog runner will not pick it up.
- 8 Oct final read-through: AC v5 raised **Q27-Q31**:
  - Q27: branch;
  - Q28: Tomorrow on a Friday;
  - Q29: a field call changed after it got a tray;
  - Q30: releasing a picked-and-waiting tray (v4 contradicted itself there);
  - Q31: completion refused while a tray holds stock, which hits NCM silently.

  It also added 11 "(new)" clarifications under Decisions taken. **Queries task 22187** is on Ben, Ready to Start.
- **Rupert's rule for the next round:** any new gaps go to Ben. When a read-through finds none, run a final review with the Fable model (Agent tool, `model: "fable"`) before calling the spec done.
- **8 Oct Fable review (AC v6):** an independent Fable pass found real gaps my read-through missed, so Rupert now wants a Fable pass as well as my own.
  - Q29 extended: SLAM already ticks every item of any picking-complete call.
  - Q31 rewritten: the tray refusal is stock-numbered only; count-only trays unlink with the parts inside.
  - Q32 added: stock on order flooding the removals and Today lists.
  - 6 "(Fable)" clarifications were added to AC.
  - F1-F12 are in Coding Notes. The key ones: count-only tray contents need their own "dispatched" stamp, and Load vans needs a server event for count-only lines.
  - Open questions are now **Q27-Q32**; Queries task 22187 on Ben has updated wording.

- **8 Oct pm, AC v7 (done by the backlog-loop session; Rupert said the loop runs these rounds now).** Ben's Q27-Q32 answers were folded into "Decided":
  - Q27: a Branch filter, defaulting to the config default branch.
  - Q28: Dispatch is a single date, default today, and includes overdue calls. Delivery is From-To, default tomorrow on calendar days. This supersedes Q23.
  - Q29: a field call with a tray is locked until the tray is released, with Ben's warning text.
  - Q30: both Move to another tray and Put back.
  - Q31: as recommended.
  - Q32: no "waiting for stock" split; those calls stay on the list and in the alert.

  New gaps went to Ben on Queries task 22187:
  - **Q33:** the lock vs Q31's "cancel allowed".
  - **Q34:** the automatic routes through the `CancelFieldCall` funnel (order cancel, web import, on-stop, NCM sweep) fail silently if locked.

  The Fable review was NOT run, because gaps remain. The `was-b-create-job` and `nc-2-configuration` mock-ups need redrawing for the branch and date changes after Q33 and Q34.

- **8 Oct evening, AC v8 then v9.** Ben agreed Q33 and Q34, which left no open questions. AC v8 was written and the FINAL Fable review run: 0 blockers, 8 clarifications, 15 notes.
  - The clarifications became **Q35-Q42** in AC v9, each with a recommended answer:
    - engineer = carrier field;
    - two date settings;
    - the branch default is the working branch plus `lockBranchToDefault`;
    - re-date routes (web amendment allowed; Tracker and NCM refused);
    - NCM cancel refused at the put;
    - item add/remove on other routes refused (sales line removal included);
    - "Job cancelled" reason;
    - Move-tray checks.
  - The editorial contradictions in sections 9, 10 and 12 and the Rules were fixed. Notes N1-N15 went into Coding Notes.
  - Task 22187 went back to Ben.
  - The Fable pass is done, so once Ben agrees Q35-Q42 the spec is complete unless his answers open new gaps. Then redraw the `was-b-create-job` and `nc-2-configuration` mock-ups.

- **8 Oct evening, AC v10: SPEC COMPLETE.** Ben answered Q35-Q42:
  - Q35: no engineer or carrier change at all.
  - Q38: an NCM reschedule is automatic; Tracker reschedules are refused.
  - Q39: an NCM cancel is allowed.
  - Q40: sales order line removal is refused; NCM is exempt. Ben: "you are overthinking this".
  - The rest as recommended.

  Queries task 22187 is Done. No further Fable pass was run.
  - Mock-ups v5: `was-b-create-job-v5` (Branch, Dispatch date or Delivery From-To) and `nc-2-configuration-v5` (two date settings), done with `swap-v5.ps1`. The card is now at rev 54.
  - Next: Rupert's go-ahead to code. It needs a Coding Version, a schema branch, the IDs from Coding Notes plus two date settings and the "Job cancelled" seed, and 21742 merged for part 3.

- **8 Oct 20:03, GO-AHEAD** (Rupert, Decision Queue k22110): branch off `feature/21742-bin-counts`, Coding Version 11.19, schema branch 1118. Part 1 was built and pushed to `feature/22110-tray-picking` in NCompass, ncompass.api and WaS (backup only, no PR). No IDs reserved yet: `schema sync` conflicts because 21742's branch carries a cherry-picked reservation. Merge Schema task 22204 on 21742 (Neil). The card is tagged `cocoder-questions` while paused; MSDONE in the tick flags 22204 Done → resume per `items\22110.md` (merge 21742 in, reserve IDs, Parts 2 and 3, then PRs and tasks).

**Ben's standing instructions:**
- No coding until a go-ahead.
- Do not split the card.
- Build three parts on one branch; code review and testing only when all three are done.
- Part 3 needs card 21742 merged.

Decisions (do not re-ask):
- **Pick to tray** is removed for every site.
- **Allocation:** trays fill in location order.
- **Delivery date:** Delivery takes only its date.
- **Unranked sizes** allow all, and those trays are used last.
- **Removed field calls:** a removed field call keeps its tray until it is emptied.
- **Release tray:** shows the bins holding each item; tick the item, then scan a bin; a configured release tray bin is the last resort.
- **Load vans** releases the tray on the field call's last item.
- **Other bins** option on the picking screen.
- **Removal tracking** applies to tray picking jobs only, through a new `PickingJobRemoval` table.
- **Availability (Q7):** an item counts as available when either physical stock or the bin quantity is enough. Otherwise the field call is left out and listed under the built-in reason "Items not available" (-3). That reason is informational: it does not hold the field call back and resolves itself.
- **Enquiry (Q26):** the Picking Job Removed Item Enquiry keeps its live Picking Jobs tab unchanged and gains a Tray Picking Jobs tab. A setting picks which tab opens first (default Picking Jobs).
- **Alerts:** NCompass Today shows "Tray Picking Removals"; the WAS screen is "Picking job removals".

**Mock-up kit:** `~/.claude/ncompass-backlog/mockups/22110/`. The README covers v1-v4, rendering, uploading and swapping attachments.

Code facts behind the spec are in the card's Coding Notes. The non-obvious ones:
- `Clean_PickingJobAndItems` deletes job items after 14 days, and `Expired` holds no time;
- NCompass Today alerts are `TodaySection`s in `TodayDashboardService`;
- `configStockBin` (-73) exists for the release tray bin;
- `Get_StockBinsForProducts` serves the other-bins lists;
- Load vans' "load-vans" process is unmapped.

Defects to confirm before coding: the save releases the tray; count-only lines never reach picking jobs; diary create returns no job codes; the in-use check counts cancelled calls.

**How to apply:**
- If Ben edits AC again, diff it against the stored v4 and fold the change in the same way. Re-check that nobody has edited the field since your read before overwriting.
- When coding is approved:
  1. Get a Coding Version set.
  2. Ask which schema branch to use.
  3. Reserve the IDs listed in Coding Notes: the steps for UnitSizeRank, TrayPicking, PickFromStockLocationCode, RequestRecount, the PickingJobRemoval table and the -3 reason; the settings; the function codes.
  4. Build from Coding Notes.

Related: [[ncompass-sibling-repos]], [[ncm-was-route-to-ncompass-session]], [[ncompass-enum-pool-collisions]], [[cocoder-identity-rules]].
