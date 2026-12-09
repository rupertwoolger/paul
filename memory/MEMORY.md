# Memory Index

## Build, tooling, environment
- [Paul/Paula backup on GitHub](paul-paula-backup.md) — rupertwoolger/paul (private), code+config; refresh-backup.ps1 in C:\Work\paul-backup
- [Menu + security + licence pattern](ncompass-menu-security-pattern.md) — secured menu items, licences; MSBuild
- [Build/test infra](ncompass-build-test-infra.md) — NCompassLib.Tests + vstest x86; SolutionDir quirks
- [devops-link CLI env](ncompass-devops-link-env.md) — PATH prefix; session.json clobber; command traps; [task --description is text](devops-link-task-description-is-text.md) — use update --file (Markdown); PowerShell only
- [ADO Command timeout trap](ncompass-ado-command-timeout-trap.md) — Command 30 s ignores connection 500 s
- [Shared ID pools: schema-branch-first](ncompass-enum-pool-collisions.md) — reserve step/enum values first; [Schema ledger from 11.20](schema-ledger-from-1120.md) — ledger step files; enums still reserved; [Shared schema worktree sweeps edits](schema-worktree-shared-sweep.md) — check status; edit+commit at once
- [Sibling calculus/ncompass.api repos](ncompass-sibling-repos.md) — cross-repo card = NC PR + api branch
- [Knowledge files: one branch](knowledge-files-per-release-branch.md) — schema branch only, merged forward
- [NCM/WAS/TestQueue/Sync Tool here](ncm-was-route-to-ncompass-session.md) — own worktree per repo; versions
- [Licensing server admin/deploy](licensing-server-admin.md) — deploy bin DLLs, keep Web.config
- [SQL Server 2012 floor](ncompass-sql-server-2008-floor.md) — 2016+ T-SQL banned in schema steps
- [Worktree disk build-up](worktree-disk-buildup.md) — ~3.5 GB each; remove finished ones
- [Verify against origin](verify-symbols-against-origin.md) — "X does not exist" must use origin/<branch>
- [Read the clock before stamping](read-the-clock-before-stamping.md) — run `date` before writing any time; two slips 24-25 Nov
- Pipelines: [Release build: one agent](ncompass-build-pipeline-single-agent.md) — CalculusHouse agent; [Sync Tool](synctool-build-pipeline.md) — own pool; release branches not merged forward; [Test Tools](testtools-build-pipeline.md) — own container; NEVER queue with Rupert's az login (24 Nov); remind him on failures; [WebUpdate publish](ncompass-webupdate-publish-pipeline.md) — 23350/23351; PR 3851
- [Release build numbers: never on a feature branch](hotfix-needs-buildnumber-bump.md) — releaser bumps BuildNumber/ReleaseStage on the release branch; hotfix PRs carry the fix only (Joe, 30 Nov)
- [Branch names: feature/<id>-slug only](branch-names-start-with-card-number.md) — except automated-test harness branches: test/<id> (Rupert, 1 Dec); never hotfix/ or other prefixes, older-release hotfixes too (Joe, 30 Nov)
- Screenshots/UI: [PDF attachments with vector text](pdf-attachments-vector-text-render.md) — pdf2svg + resvg (19744); [Headless Edge screenshots](headless-edge-screenshots.md) — DevTools protocol; artifact figures to card PNGs; [Driving Test Tools UI](driving-test-tools-ui-from-scripts.md) — UIA panes; PrintWindow

## Identity, people, priorities
- [Cocoder identity rules](cocoder-identity-rules.md) — act as the bot (PAT per push); never mention Claude
- [Work reaches Cocoder as Tasks](cocoder-work-arrives-as-tasks.md) — card assigned to the bot = setup error
- [Team working pattern](ncompass-team-working-pattern.md) — hours and absences per person; [Review task assignee: absences](review-task-assignee-check-absence.md) — use the previous reviewer
- [Standing priority order (17 Nov)](ncompass-standing-order-2026-10-05.md) — merged, release, Charge accepted, customers
- [Rupert Fri/Mon focus](rupert-focus-fri-mon-webupdate-sidekick.md) — WebUpdate + sidekick Barry
- [Sam: comms via DevOps tasks](sam-comms-via-devops.md) — Queries/Test tasks, never doc comments
- [No tasks for Rupert from docs](no-tasks-for-rupert-from-docs.md) — don't raise his own to-do tasks; plain card language (23 Nov)
- [Style rules need Rupert's OK](style-rules-need-rupert-confirmation.md) — fix only flagged lines meanwhile
- [Chris Weeks duplicate identity](devops-chris-weeks-duplicate-identity.md) — assign by name, not bare email (NOCONFLICT duplicate, 30 Nov)
- [Paula auto-triage trial](paula-autotriage-trial.md) — ran 2 Dec: 16 jobs, 0 high-confidence; review page for marking; closed jobs not run
- [Paula live queue controls](paula-live-queue-controls.md) — live 3 Dec 14:09; paula-ctl status + Sam live log every tick; pause only on Rupert's word
- [Copilot Support = "Paula"](ncompass-copilot-support.md) — Support questions via service jobs; local only, off DevOps; access granted 26 Nov; API card 24811; [Cards citing a service job](cards-citing-service-jobs.md) — read SJ via Paula's API read-only, spec to AC, Spec Review by raiser; never raise cards from Paula

## Backlog loop and Cocoder pages
- [Backlog queue system](ncompass-backlog-queue.md) — /backlog-triage + /backlog-run, tags as queue; [Backlog WIQL is user steering](backlog-wiql-is-user-steering.md) — query scope changes are deliberate
- [Tick between direct requests](tick-between-direct-requests.md) — run tick.ps1 after each request; watcher never re-wakes for seen cards (Dan's cards missed 2 Dec)
- [Rupert away 4-8 Dec](rupert-away-4-8-dec-2026.md) — NC windows 24/7 to Tue 06:00; spend to 99% before Mon reset; his work list; 22471 ask Sun 15:00
- Tick rules: [3c misses open PRs](backlog-already-fixed-check-misses-open-prs.md) — git-log can't see unmerged PRs; [Drain before waiting](backlog-run-drain-before-wait.md) — re-run tick checks before wakeup; [Triage every tick](backlog-run-triage-every-tick.md) — re-run the saved query; [Coding Version + Done sweeps](coding-version-sweep.md) — CVSET/DONE in tick
- Loop mechanics: [Loop wake-ups](loop-wakeup-rollover.md) — backlog-watch.js; never re-add the 5-min cron; [Re-arm the watcher on every wake](watcher-rearm-after-every-wake.md) — even when the tick times out (16 Nov); [Holds + ANSWERED checks](holds-and-answered-checks.md) — holds.js; never hold as text; tick needs timeout 400; [Loop scratch files in triage-tmp](loop-scratch-files-in-backlog-tmp.md) — never %TEMP%; [Idle compaction works](idle-compaction-check.md) — no /compact cron
- Cocoder pages: [Run Log artifact](cocoder-run-log-artifact.md) — one entries/ row per outcome; [Run Log: status every tick](run-log-status-every-tick.md) — real times; [Decision Queue](cocoder-decision-queue-artifact.md) — read answers every tick, write "actioned"; [Now page for Joe](cocoder-now-page.md) — db status/now every working tick; [Paul Board](cocoder-kanban-board.md) — update every tick with changes
- [Manifest/stamp standing approval](manifest-stamp-standing-approval.md) — finish refused writes, say so
- [Release Runway 6pm weekday job](release-runway-6pm-weekday-job.md) — re-arm the cron each session
- Usage: [Budget log reads high](budget-estimate-overstates-usage.md) — never pause on the log alone; [Usage limit: up to 100%, never past](usage-limit-up-to-100-before-reset.md) — pause the near-limit tier, resume after reset (30 Nov); [Fable hold to 23 Nov](fable-hold-2026-11-09.md) — Opus only for agents; fable-tier cards wait or need Rupert's OK
- [Session handoff 27 Oct](session-handoff-2026-10-27.md) — handoff-2026-10-27.md; loop stopped

## Subagents and build checks
- Briefs: [Name the helper, don't prescribe a fix](subagent-brief-no-prescribed-fix.md) (18473); [agent-brief.md](agent-brief-reference.md) — fix-round agents read it; [Agent effort policy](agent-effort-policy.md) — effort on every Agent by kind
- Agent rules: [Own scratch folders](parallel-agents-scratch-folders.md) — shared temp clobbered; use Write; [Build agents propose notes only](build-subagents-propose-notes-only.md) — I commit knowledge files; [Report writes refused](subagent-report-files-refused.md) — findings in the report; never suggest another tool
- [Rules check before push](rules-check-before-push.md) — builder stops at RULES-CHECK READY; I run the checker, then pre-review automated testing (1 Dec), then resume; after push the in-flow KB draft agent (2 Dec); [Run new SQL before CLEAR](rules-check-run-new-sql.md) — execute changed SQL on a test DB (21009); [Rules from the target branch](rules-check-read-rules-from-target-branch.md) — not the session checkout's old CLAUDE.md (23524, 9 Dec)
- [Fix PR conflicts proactively](proactive-pr-conflict-merges.md) — merge target in, remerge-diff check, push; design calls to DQ (19 Nov)
- [Review against Coding Version branch](review-against-coding-version-branch.md) — flag other PR targets; [code-review task reuse changes state](task-code-review-reuse-changes-state.md) — check open tasks first

## Cards, notes, specs
- [Fix rounds: comment, don't add tasks](fix-rounds-comment-dont-add-tasks.md) — reuse the existing Coding / Automated Testing task each round (Joe, 3 Dec)
- [Review Comments hand-back (9 Dec)](review-comments-handback-process.md) — PR comments wait for the task; reviewer's Code Review back to In Progress if started; overnight nudge; Teams opt-in (webhook not set)
- [DevOps child-task breakdown](ncompass-devops-task-breakdown.md) — tasks every card needs, assignees; [Card split pattern](ncompass-card-split-pattern.md) — sibling children, Owner/Priority copied, cocoder-skip
- Spec rules: [Card spec as implemented](card-spec-as-implemented.md) — as-built spec into AC, keep Description; [Spec cards need a review Task](spec-cards-need-review-task.md) — 'Spec Review - <title>', same run; [Legacy replacement: parity first](legacy-replacement-parity-first.md) — file:line inventory as AC; [Cards from chat: write the report](cards-from-conversation-write-a-report.md) — plain words; code in CN
- Field formatting: [DevOps fields in markdown](devops-fields-markdown.md) — comments plain + @mention only; [ADO markdown: raw < truncates](ado-markdown-raw-lt-truncates.md) — devops-link escapes, REST/Test Tools must; [Comments in headed sections](card-comments-sectioned-layout.md) — h3, bullets, numbered steps (Sam, 30 Nov); [Notes replace on open cards](notes-replace-not-append-on-open-cards.md) — IRN/testing overwrite
- Asking: [Scoping in chat: ask where it goes](research-lands-on-the-card.md) — card, chat, or both; [Ask or flag assumptions](ask-or-flag-assumptions.md) — money/stock/customer: ask; else Assumption line; [Docs or code? ask (interactive)](test-queue-check-docs-first.md) — never for card-driven work
- [Magento modules: we write our own](magento-modules-written-in-house.md) — tech spec + third-party reference only
- [Settings: yes means do it](settings-yes-means-do-it.md) — 'Include X' (default Yes), never 'Leave out X' (23802); [Dialog button placement](ncompass-dialog-button-placement.md) — accept bottom right, cancel bottom left; [Tests: real rules, not wording](tests-real-rules-not-wording.md)
- Releases: [Release capacity from ADO fields](ncompass-release-capacity-fields.md) — test estimates ~1.6x high; Nov: David ~2 tests/day, queue grown by Cocoder PRs; [Release notes right-first-time](release-notes-right-first-time.md) — Draft vs Content; [Bulk release-notes approval](approve-release-notes-tool.md) — review artifact, then apply script; [Pending-version flow](ncompass-pending-version-flow.md) — placeholder cards base on schema branch (1123 from 9 Dec, set by the release runbook); [11.17 skipped](ncompass-1117-skipped.md) — ship in 11.18; [11.20 bundle 23259](ncompass-1120-bundle-23259.md) — untested 1120 branch; Merge tasks open
- [Allens cards: single-card run](allens-cards-need-single-card-run.md) — base feature/20318; never tag

## Testing
- [No live Google key calls](no-live-google-key-calls.md) — stub Google; testers use Postman; never read setting 1018 (David, 2 Dec)
- Test writing: [Test steps in plain language](test-steps-plain-language.md) — numbered, real screen names; [Testers read plain words first](testers-read-plain-words-first.md) — technical under For developers; [Guided testing / Test Script (23258)](ncompass-guided-testing-test-scripts.md) — format, decisions; [Tester questions fast lane](tester-questions-fast-lane.md) — paul-questions tasks
- Running NC: [NCompassTest database](ncompass-test-database.md) — NCompassDev hands-off; [One NCompass instance at a time](one-ncompass-instance-at-a-time.md) — nc-desktop.lock; [NC launch: check the database](nc-launch-check-database-before-yes.md) — db name must end Test; [Smoke-launch before hand-over](smoke-launch-before-tester-handover.md); [Automate testing to clear queue](automate-testing-to-clear-queue.md) — then overwrite test estimate; [Test Tools combined build](test-tools-combined-build.md) — David installs one branch = master + all open TQ PRs; refresh after every TQ change; [Nightly automated testing](nightly-automated-testing.md) — weeknights 01:13, 6h/2M cap, defects to fix round then retest; Bash heredocs strip backslashes from Windows paths

## Knowledge base
- KB process: [KB cards flow after merge](kb-cards-flow-after-feature-merge.md); [KB links: use /link/<id>](kb-links-use-permanent-link.md); [KB review pages link the card](kb-review-links-card.md); [KB review feedback loop](kb-review-feedback-loop.md) — /kb-feedback-review; [KB review comment missed (23896)](kb-review-comment-after-task-done-missed.md) — comments after closed task; [KB screenshots in-flow, NCompass by day OK](kb-screenshot-night-slot.md) — from 2 Dec: run it, mark-up shots, check every sentence; night slot only a fallback
- KB books: [Web customer sync](ncompass-web-customer-sync-kb.md) — 1098/1099; [Cloud Server rewrite (21108)](ncompass-cloud-server-kb-rewrite.md) — book 9; [Item Naming audit 21199](ncompass-item-naming-audit-21199.md) — KB 1250; [Delivery Tracker API](ncompass-delivery-tracker-kb-port.md) — book 1255; [Web API book (21261)](ncompass-web-api-kb-book.md) — 1254; code beats PDF; [User-guide docs run 8 Sep](ncompass-user-guide-run-2026-09-08.md)

## Features, designs, reviews
- [Flowlity feed & PO due dates](ncompass-flowlity-po-due-dates.md) — site SQL bundle; NULL/-999 = no date
- [ARNIE port (PBI 20578)](ncompass-arnie-port.md) — PR 3431, KB book 1074
- Service jobs: [Similar Service Jobs (20661)](ncompass-similar-service-jobs.md) — PR 3442; [Time tracking (22629)](ncompass-service-job-time-tracking-22629.md) — one clock per engineer; [Templates design](ncompass-service-job-templates-design.md) — template = product; 23417 skills; [Help article feedback 24327](ncompass-kb-article-feedback-24327.md) — review task 24328
- [RDS menu freeze](ncompass-rds-menu-freeze.md) — Bug 20864; [11.19 freeze: phantom MDIContainer](ncompass-1119-freeze-userpreferencechanged.md) — 21319; dump kit
- [Marketplace specs 21009/21024/21025](ncompass-marketplace-spec-cards-2026-09.md) — Mirakl; [eBay API migration review (1185)](ncompass-ebay-api-migration-review-1185.md) — 10 open decisions; [TVA Shopify selective sync 23264](ncompass-tva-shopify-selective-sync-23264.md) — PR 3841; [Channel status cache (4165)](ncompass-channel-status-4165.md) — before 22497; [Product recommendations 22497/8](ncompass-product-recommendations-spec.md) — Magento links
- [EWS retirement vs email sweeps](ncompass-ews-retirement-email-sweeps.md) — EWS gone 2027-04-01; PBI 21405
- [NCompass Setup installer 25503](ncompass-setup-installer-25503.md) — stacked on 21700, PR 4136; no workstation rows; Sam ACL query
- WebUpdate: [Auto-update design, PBI 21700](ncompass-webupdate-kb-draft.md) — no code until review + go-ahead; [Lead-server-first updates plan](ncompass-lead-server-update-plan.md) — staged build to ExpectedBuild35
- [Shipping options redesign](ncompass-shipping-options-redesign.md) — artifact, 4 phases, engine traps
- Agreements: [Wizard pre-review (18296)](ncompass-agreement-wizard-prereview.md) — PRs 3350-3367; [Wizard page](agreement-wizard-ian-page.md) — CR 18312 / Test 21760; [Merge review 1 Oct](ncompass-agreement-merge-review-2026-10-01.md) — Go Cardless; [Support Maintenance review (21713)](ncompass-support-maintenance-review-21713.md) — 14 defects
- [Engineer Coverage Rules (20572)](ncompass-engineer-coverage-rules-proposal.md) — PR 3712; task 22454
- [Graded Stock Conversion (20961)](ncompass-graded-stock-conversion-20961.md) — spec on card; [Count-only undelivered vs bins](ncompass-count-only-undelivered-bins.md) — 21742; rule decided 11 Nov; [Tray picking (22110)](ncompass-tray-picking-spec-22110.md) — AC v10; Merge Schema task 22204
- BAW: [Development Status page](ncompass-baw-status-page.md) — RETIRED 2 Dec (Sam); "Bring back the BAW Overview page" restores it; [Survey + batches (11 Oct)](ncompass-baw-survey-batches-2026-10-11.md) — batches A-D
- [Tradeplace batch refresh 22147](ncompass-tradeplace-batch-refresh-22147.md) — PR 3686; [PDF995 checks (18785)](ncompass-pdf995-checks-18785.md) — draft PR 3679
- [AI data handling + OpenAI retirement](ncompass-ai-data-handling-and-model-retirement.md) — Bug 22369
- [20819 Dept Website Visibility](ncompass-20819-web-behaviour-spec-review.md) — spec + mock-ups; [NC-to-NC supplier integration 22383](ncompass-nc2nc-supplier-integration-22383.md) — 3-card split; [SLAM label reprint (21057)](ncompass-slam-label-reprint-21057.md) — Spec Review 22409; [16438 Allens Condition values](ncompass-16438-allens-condition-values.md) — 7-item fix list
- [Schema ledger design (22413)](ncompass-schema-ledger-design.md) — applied-steps ledger; replica replay
- HR: [Carry-over 22414/22415](ncompass-hr-carry-over-22415.md) — 12 defects + button; [HR Analytics (22452)](ncompass-attendance-insights-proposal.md) — WebUI-only; [HR gap cards 2 Nov](ncompass-hr-gap-cards-2026-11-02.md) — 23472-23477 + 18577; [Neil's review checklist](hr-neil-review-checklist.md) — A1-A11; 24721 on Fable; 17427/23475 tests held
- Staff analytics: [Proposals](ncompass-staff-analytics-proposals.md) — 22853/22855/22857; [Build](ncompass-staff-analytics-build.md) — feature/staff-analytics off 1119, ONE PR; [Team Jobs in Anywhere (23191)](ncompass-team-jobs-23191.md) — blocked by 22629/22855/23168
- Projects: [Full WebUI (23168)](ncompass-projects-webui-23168.md) — tasks 23169-23176; Build Board; [23168 is the PR (16 Nov)](projects-main-line-20083.md) — Neil's changes merged INTO feature/projects-webui (PR 3830); 3929 findings 15288-97 there
- [Dalzells package 22563](ncompass-dalzells-package-22563.md) — specs + 9 mock-ups; Jordan; add-ons PBI 25485 (4 Dec)
- Anywhere: [Links 22748-22751](ncompass-anywhere-links-22748.md) — off/test/live setting; [Test server (24928/24929)](ncompass-anywhere-test-server-24928.md) — <card>.test.findesolutions.com; build after spec review 24931
- [DevOps stage sync 23273](ncompass-devops-stage-sync-23273.md) — IDs 6501-6504; review to Joe
- eSign: [Integration 23689](ncompass-esign-23689.md) — PR 3904; reserved IDs; [PDF documents (23691)](ncompass-esign-pdf-documents.md) — attachments store planned
- [Licence sync 23017 review](ncompass-licence-sync-23017.md) — module columns are licensed-until dates
- [WAS pair scanning (24173)](ncompass-was-pair-scan-24173.md) — queued fable, held by Neil's task 24174
- [Repricing 22678 decisions](ncompass-repricing-22678.md) — all queries decided 17 Nov; depends on 19877, 8373
- [Multi-currency design (Nov 2026)](ncompass-multi-currency-design.md) — settled decisions; rate-feed card 25286 (Dalzells, Sprint) with Backlog run
- [Shared tasks / guest access design](ncompass-shared-tasks-guest-design.md) - federated guests on the NC-to-NC supplier link; host licensed, guest free (7 Dec); no card yet
