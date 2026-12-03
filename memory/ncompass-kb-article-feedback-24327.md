---
name: ncompass-kb-article-feedback-24327
description: "PBI 24327 Help article feedback (follow-on to 20661): spec + 4 mock-ups on the card 17 Nov 2026, Spec Review task 24328 on Rupert; decisions taken; mock-up sources in ncompass-backlog/mockups/kbfeedback"
metadata:
  node_type: memory
  type: project
  originSessionId: 22baf31f-5a9b-430b-85ad-7a47e92dd93c
  modified: 2026-11-17T13:40:34.588Z
---

PBI 24327 "Help articles in service jobs - open inside NCompass and collect feedback", raised 17 Nov 2026 from chat. It is Related to 20661 (Similar Service Jobs), Owner rhw, and its Coding Version is Next Release After Tested OK. Billing was left unset because the bot never writes it. Spec Review task 24328 is on Rupert, Ready to Start.

**Decisions Rupert took (do not reopen):**
- Four one-click answers: Solved it / Helped, didn't solve it / Right topic, poor article / Not about this problem.
- Optional reasons on a poor answer.
- A feedback bar in the article window, plus a question on close.
- The question is asked however briefly the article was open.
- The list counts only answers about the current page version. Data is kept (see the review answers below).
- Impressions are logged in v1, as one upserted row per job, section and person.
- Setting "Ask for feedback on opened KB articles" is Yes/Remind/No, default Remind. Yes removes Skip.
- Its own card, built on feature/20661 and merged after it.

**Reports:** two report-definition classes in the Service group. They are added in code (IReportDefinition), not as typed SQL.

**Spec review answers (17 Nov):**
- Open in browser is removed; Open in new window (a separate NCompass window) is added instead, so answers are still collected.
- Answers are never cleared on an edit. Each keeps the page's last-edited date (KBPageUpdatedUTC), and the list and report filter on it.
- Answers stay in each site's own database.
- Open in browser is removed at every setting value (Rupert confirmed this).
- Spec approved 17 Nov; Spec Review task 24328 closed on his behalf.
- Sent to the "Backlog run" session the same day as a single-card run:
  - base `origin/feature/20661-similar-solved-service-jobs`, not the schema branch, and never tagged cocoder-ready;
  - draft PR into feature/20661 marked do-not-complete, to be retargeted after 20661 merges.

**Files:** mock-up source and upload script are in `~\.claude\ncompass-backlog\mockups\kbfeedback\` (boards.js, ac.template.md, out\image-urls.json). Redraw = re-render, re-upload, swap the attachment by name.

Related: [[ncompass-similar-service-jobs]], [[spec-cards-need-review-task]], [[settings-yes-means-do-it]].
