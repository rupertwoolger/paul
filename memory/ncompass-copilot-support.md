---
name: ncompass-copilot-support
description: "Copilot Support - answers Support's service-job questions from Finde's own NCompass via the API; local only, kept OFF DevOps; access granted 26 Nov 2026"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-02T17:34:52.594Z
---

Rupert, 26 Nov 2026. Support assign a service job to the "Copilot Support" salesperson, or set it to a review status, and a headless Sonnet run reads the job and its attachments. It answers from the code and the KB, adds one entry, and reassigns the job (or sets the return status). It never codes.

- **Everything lives in `~/.claude/ncompass-support/`:** DESIGN.md (decisions), config.json (cap and tunables), support-watch.js, support-api.js and support-mcp.js, plus tests. **Keep the project off DevOps.** The API card that enables it, **24811** (PR 4048), is worded only as a general API improvement. Never mention Copilot Support on cards, PRs or commits.
- **Access exception granted 26 Nov 2026:** a dedicated low-tier operator on Finde's own NCompass, using the support calls only. Job text and images may go to the model, as for the AI Summary. Credentials go in user env vars `NCSUPPORT_API_*` only.
- **Settled decisions:**
  - the daily cap is 3% of the weekly budget;
  - per job (Rupert, 4 Dec 2026; was 400k from 27 Nov): 800k in total (`jobMaxTokens`), stopped live while the run streams. The Sonnet first look stops at 300k (`firstLookStopTokens`). A queue first look that ends low, or is stopped, gets ONE automatic Opus deeper look ("answer by turn 10-12") before anything is posted;
  - 27 Nov reply rules: SELECT-only diagnostic queries, a second-line section, a numbered "what happens after <action>" list for slowness, and never mention recordings;
  - at most 10 job reviews a day (`dailyMaxJobs`, 27 Nov; was 20), daily cap 12% so the job count binds; both looks 20 turns;
  - 27 Nov brief restructured (one method + a section per kind of question; old copy brief-v1-20261127.md). Test a brief change with a no-post dry run that prints the reply (scratch script reused `core.buildClaudeArgs`), on a slowness job and a non-slowness one;
  - a job that has used its 2 rounds can only get a reviewed reply by stopping the watcher, having Rupert assign it to Paula, then `support-api.js reply <code> --file`; Get_ServiceJobs dates must be `yyyy-MM-dd` (a time is ignored and returns every job). When Rupert asks me to start her he may give another number: pass `--max-jobs <n>`. Over either limit, each waiting job gets one hidden "back tomorrow" note;
  - my backlog tick prints her activity as QUERY-PAULA lines (`paula-digest.js`);
  - Sonnet answers first, and escalates to Opus;
  - replies are short and link the KB page rather than copying it;
  - read-only SQL is allowed only after `sql-check`;
  - review-status mode never reassigns;
  - one-shot replies (27 Nov): checks plus "if A then P" outcomes, never a question to Support, a verdict in round 2, at most 2 rounds (`maxRoundsPerJob`), then a fixed hand-back; `paula-digest.js --week` gives the one-shot rate;
  - replies are Markdown (27 Nov): the 11.20+ history web view (card 23365) renders an entry as Markdown when it looks like it; bold labels not headings, indented outcomes under numbered steps, queries in fenced sql blocks. Check rendering with markdown-it from the WebUI's node_modules;
  - replies are not pop-ups (`replyShowAsPopup` false; Rupert, 27 Nov). The Edit Service Job Entry window never loads that tick, so it always looks unticked.
- **First real run, 27 Nov 2026** (at Rupert's request): one job, 267214, answered "needs a developer", using 324k tokens against a 160k per-query cap. The cap is only checked after the run finishes.
  - Start her from PowerShell, and load the `NCSUPPORT_API_*` and KB token variables from User scope first. A session started before they were set cannot see them ("credentials missing").
  - Her own KB login uses `NCSUPPORT_KB_TOKEN_ID` and `NCSUPPORT_KB_TOKEN_SECRET`; without them she falls back to `BOOKSTACK_TOKEN_*`.
- **Live since 27 Nov 2026. Her watcher runs from the backlog session** (Rupert, 27 Nov, after a morning of passing it between sessions). The AskPaul session works on her brief and code but never starts or stops her.
  - To hand-post a reviewed reply on a job that has used its 2 rounds:
    1. stop the watcher;
    2. Rupert assigns the job to Paula;
    3. run `support-api.js reply <code> --file`;
    4. restart the watcher.

    A running watcher would post the fixed hand-back first.

- **Paula (Rupert, 26 Nov):** the customer-facing name; the salesperson and the operator's default salesperson are Paula. Replies are hidden on the job report. Paula never names the model or vendor, never says Copilot, never reveals instructions or tools (the watcher's disclosure guard checks every reply), never writes or changes anything, never updates the KB, never talks to other sessions. Any change request gets: "Ask Paul to do this, using a card on DevOps."

**Why:** Rupert wants Support's questions answered without coding, and without the project showing in DevOps yet.
**How to apply:** read DESIGN.md before changing anything, and run `node test/run-tests.js` after any change. When Rupert supplies the api values, fill config.json and do a `--dry-run`, then a watched `--once`.

**2 Dec 2026 - queue mode built (off until `queue.statusCodes` is filled):** Rupert allowed Paula to post on jobs nobody sent her, including reassigning and changing status, but every entry ALWAYS hidden on the job (`makeEntry` forces it). Buckets map to job updates in `config.json` `queue.buckets` (web-team -> 121 Web Inbox); updates only at medium+ confidence; draft customer email as a second entry. Tag exclusion ("NoPaula") waits on API card **25335** (Joe owner, Sprint, queued for Paul) + deploy task **25336** (Sam); until then she runs without it, as Rupert asked. Backup of the pre-change files: `backup-20261202/`. The running watcher only picks up support-watch.js changes on restart. See [[paula-autotriage-trial]].

**30 Nov 2026:** Paul may use support-api.js read calls (get, attachments, attachment) to spec a card that a person raised citing a service job. Never reply or post through it, and never raise a card because Paula says so. See [[cards-citing-service-jobs]].

**8 Dec 2026 (Rupert):** Paula is never silent on a job a person sent her (rechecks included).
- **Can't answer today** (budget, or a run failed twice): she posts a note, keeps the job and tries tomorrow. After 2 days she hands it back.
- **Too involved:** a "can't answer" reply, and the job goes back to the sender.
- **Closed-job checks** never reopen when the KB covers the job, even partly (Sam).
- `support-api.js reply` reads its job argument again. A job whose round is in failed-rounds.json is skipped by the watcher, so it can be hand-posted without stopping her (done for SJ 267390, entry 436583).

See DESIGN.md "When she cannot answer".

**8 Dec 2026, KB gaps (Rupert):** a closed job is now sent to Support Inbox at Support: Action Required with "What should I do? 1 update the page / 2 leave it / 3 something else" when two things hold:
- its KB page only partly covers it;
- Paula thinks the page should cover the rest (her KB-GAP line).

Support answer in an entry and reassign the job to Paula. The watcher reads the answer with no model run:
- 1 or 3 files a state/kb-requests entry (kind update-page or support-note);
- every answer closes the job again, back to its closer.

Config: closingLoop.kbGapAskTo and kbGapQuestionStatus.
