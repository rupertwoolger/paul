# Memory Index

## Build, tooling, environment
- [Paul/Paula backup](paul-paula-backup.md) — rupertwoolger/paul (private); refresh-backup.ps1
- [Menu + security + licence pattern](ncompass-menu-security-pattern.md) — secured menu items, licences
- [Build/test infra](ncompass-build-test-infra.md) — NCompassLib.Tests + vstest x86; SolutionDir quirks
- [devops-link CLI env](ncompass-devops-link-env.md) — PATH, session clobber, traps; [task --description is text](devops-link-task-description-is-text.md) — update --file (Markdown); PowerShell only
- [ADO Command timeout trap](ncompass-ado-command-timeout-trap.md) — Command 30 s ignores connection 500 s
- [Shared ID pools](ncompass-enum-pool-collisions.md) — reserve on schema branch first; [Schema ledger from 11.20](schema-ledger-from-1120.md); [Schema worktree sweeps edits](schema-worktree-shared-sweep.md) — edit+commit at once
- [Sibling calculus/ncompass.api repos](ncompass-sibling-repos.md) — cross-repo card = NC PR + api branch
- [Knowledge files: one branch](knowledge-files-per-release-branch.md) — schema branch only, merged forward
- [NCM/WAS/TestQueue/Sync Tool here](ncm-was-route-to-ncompass-session.md) — own worktree per repo
- [Licensing server admin](licensing-server-admin.md) — deploy bin DLLs, keep Web.config
- [SQL Server 2012 floor](ncompass-sql-server-2008-floor.md) — 2016+ T-SQL banned
- [Worktree disk build-up](worktree-disk-buildup.md) — ~3.5 GB each; remove finished
- [Verify against origin](verify-symbols-against-origin.md) — "X does not exist" checks origin/<branch>
- [Read the clock before stamping](read-the-clock-before-stamping.md) — run `date`; never round up
- Pipelines: [Release build: one agent](ncompass-build-pipeline-single-agent.md); [Sync Tool](synctool-build-pipeline.md); [Test Tools](testtools-build-pipeline.md) — NEVER queue with Rupert's az login; [WebUpdate publish](ncompass-webupdate-publish-pipeline.md)
- [Build numbers: never on a feature branch](hotfix-needs-buildnumber-bump.md) — releaser bumps; hotfix PRs carry the fix only (Joe)
- [Branch names: feature/<id>-slug](branch-names-start-with-card-number.md) — test/<id> for harnesses; never hotfix/
- Screenshots: [PDF vector text](pdf-attachments-vector-text-render.md); [Headless Edge](headless-edge-screenshots.md); [Driving Test Tools UI](driving-test-tools-ui-from-scripts.md)

## Identity, people, priorities
- [Cocoder identity rules](cocoder-identity-rules.md) — act as the bot; never mention Claude
- [Work reaches Cocoder as Tasks](cocoder-work-arrives-as-tasks.md) — card on the bot = setup error
- [Team working pattern](ncompass-team-working-pattern.md) — hours/absences; [Review assignee: absences](review-task-assignee-check-absence.md)
- [Standing priority order](ncompass-standing-order-2026-10-05.md) — merged, release, Charge accepted, customers
- [Rupert Fri/Mon focus](rupert-focus-fri-mon-webupdate-sidekick.md) — WebUpdate + Barry
- [Sam: comms via DevOps tasks](sam-comms-via-devops.md); [No tasks for Rupert from docs](no-tasks-for-rupert-from-docs.md)
- [Style rules need Rupert's OK](style-rules-need-rupert-confirmation.md) — fix only flagged lines meanwhile
- [Chris Weeks duplicate identity](devops-chris-weeks-duplicate-identity.md) — assign by name
- Paula: [Copilot Support](ncompass-copilot-support.md) — local only; [Cards citing a service job](cards-citing-service-jobs.md) — read-only API, spec to AC; [Live queue controls](paula-live-queue-controls.md) — pause only on Rupert's word; [Auto-triage trial](paula-autotriage-trial.md)

## Backlog loop and Cocoder pages
- [Backlog queue system](ncompass-backlog-queue.md) — tags as queue; [WIQL is user steering](backlog-wiql-is-user-steering.md)
- [Tick between direct requests](tick-between-direct-requests.md) — watcher never re-wakes for seen cards
- Tick rules: [3c misses open PRs](backlog-already-fixed-check-misses-open-prs.md); [Drain before waiting](backlog-run-drain-before-wait.md); [Triage every tick](backlog-run-triage-every-tick.md); [CV + Done sweeps](coding-version-sweep.md) — CVSET picked a revert PR's 11.20 for 23259 (9 Dec)
- Loop: [Wake-ups](loop-wakeup-rollover.md) — backlog-watch.js, no 5-min cron; [Re-arm on every wake](watcher-rearm-after-every-wake.md) — run_in_background, never `&`; missed 8 Dec 15:33-9 Dec 08:28; [Holds](holds-and-answered-checks.md); [Scratch in triage-tmp](loop-scratch-files-in-backlog-tmp.md); [Idle compaction](idle-compaction-check.md)
- Pages: [Run Log](cocoder-run-log-artifact.md); [Status every tick](run-log-status-every-tick.md); [Decision Queue](cocoder-decision-queue-artifact.md); [Now page](cocoder-now-page.md) - RETIRED; [Paul status dashboard + front desk, 6 agents](paul-status-dashboard.md) - script-written, never the session; [Paul Board](cocoder-kanban-board.md)
- [Manifest/stamp standing approval](manifest-stamp-standing-approval.md); [Release Runway 6pm job](release-runway-6pm-weekday-job.md)
- Usage: [Budget log reads high](budget-estimate-overstates-usage.md); [Up to 100%, never past](usage-limit-up-to-100-before-reset.md)

## Subagents and build checks
- Briefs: [Name the helper](subagent-brief-no-prescribed-fix.md); [agent-brief.md](agent-brief-reference.md); [Effort policy](agent-effort-policy.md)
- Agent rules: [Own scratch folders](parallel-agents-scratch-folders.md); [Notes proposed only](build-subagents-propose-notes-only.md); [Report refused writes](subagent-report-files-refused.md)
- [Rules check before push](rules-check-before-push.md) — RULES-CHECK READY, then pretest, then resume; [Run new SQL](rules-check-run-new-sql.md); [Rules from the target branch](rules-check-read-rules-from-target-branch.md) — not this checkout's old CLAUDE.md (23524); [WebUI width rule](webui-phone-width-rule.md) — phone by default unless the card says otherwise; query if hard; narrow screenshots or not ready
- [Fix PR conflicts proactively](proactive-pr-conflict-merges.md); [Review against Coding Version branch](review-against-coding-version-branch.md); [Code-review task reuse](task-code-review-reuse-changes-state.md)

## Cards, notes, specs
- [Fix rounds: comment, don't add tasks](fix-rounds-comment-dont-add-tasks.md) (Joe, 3 Dec)
- [Review Comments hand-back (9 Dec)](review-comments-handback-process.md) — PR comments wait for the task; Teams opt-in
- [Hand-back: re-read; 'assign back'](handback-reread-and-assign-back.md) — re-read card/task/comments/PR first (9 Dec)
- [Code Review spot check (9 Dec)](code-review-spot-check.md) — steps + spotcheck SQL on NCompassSpotTest
- [Merge gate for shared branches (9 Dec)](merge-gate-shared-branches.md) — Merge stays To Do until every card passed
- [Child-task breakdown](ncompass-devops-task-breakdown.md); [Card split pattern](ncompass-card-split-pattern.md)
- Specs: [As implemented](card-spec-as-implemented.md); [Need a review Task](spec-cards-need-review-task.md); [Legacy replacement: parity first](legacy-replacement-parity-first.md); [Cards from chat](cards-from-conversation-write-a-report.md)
- Fields: [Markdown](devops-fields-markdown.md); [Raw < truncates](ado-markdown-raw-lt-truncates.md); [Comments sectioned](card-comments-sectioned-layout.md); [Notes replace on open cards](notes-replace-not-append-on-open-cards.md)
- Asking: [Where research lands](research-lands-on-the-card.md); [Ask or flag assumptions](ask-or-flag-assumptions.md); [Docs or code?](test-queue-check-docs-first.md)
- [Magento modules in-house](magento-modules-written-in-house.md); [Settings: yes means do it](settings-yes-means-do-it.md); [Dialog buttons](ncompass-dialog-button-placement.md); [Tests: real rules](tests-real-rules-not-wording.md)
- Releases: [Capacity fields](ncompass-release-capacity-fields.md); [Notes right first time](release-notes-right-first-time.md); [Bulk notes approval](approve-release-notes-tool.md); [Pending-version flow](ncompass-pending-version-flow.md) — schema branch releases/1123 from 9 Dec; [11.17 skipped](ncompass-1117-skipped.md); [11.20 bundle 23259](ncompass-1120-bundle-23259.md) — leaked into 1121 via PR 3966 (23 Nov); Joe merged the rest to 1122 on 9 Dec
- [Allens cards: single-card run](allens-cards-need-single-card-run.md) — base feature/20318

## Testing
- [No live Google key calls](no-live-google-key-calls.md) — stub; never read setting 1018
- Writing: [Plain-language steps](test-steps-plain-language.md); [Plain words first](testers-read-plain-words-first.md); [Test Scripts (23258)](ncompass-guided-testing-test-scripts.md); [Questions fast lane](tester-questions-fast-lane.md)
- Running NC: [NCompassTest database](ncompass-test-database.md); [One instance at a time](one-ncompass-instance-at-a-time.md) — no windows by day; [Check the database name](nc-launch-check-database-before-yes.md); [Smoke-launch](smoke-launch-before-tester-handover.md); [Automate testing](automate-testing-to-clear-queue.md); [Test Tools combined build](test-tools-combined-build.md); [Nightly automated testing](nightly-automated-testing.md) — 01:13 weeknights, 6h/2M cap

## Knowledge base
- Process: [KB after merge](kb-cards-flow-after-feature-merge.md); [/link/<id>](kb-links-use-permanent-link.md); [Review pages link the card](kb-review-links-card.md); [Feedback loop](kb-review-feedback-loop.md); [Comment after task done](kb-review-comment-after-task-done-missed.md); [Screenshots in-flow](kb-screenshot-night-slot.md)
- Books: [Web customer sync](ncompass-web-customer-sync-kb.md); [Cloud Server](ncompass-cloud-server-kb-rewrite.md); [Item Naming 21199](ncompass-item-naming-audit-21199.md); [Delivery Tracker API](ncompass-delivery-tracker-kb-port.md); [Web API book](ncompass-web-api-kb-book.md)

## Features, designs, reviews
- [Flowlity feed](ncompass-flowlity-po-due-dates.md); [ARNIE port](ncompass-arnie-port.md); [EWS retirement](ncompass-ews-retirement-email-sweeps.md) — 2027-04-01
- Service jobs: [Similar jobs](ncompass-similar-service-jobs.md); [Time tracking](ncompass-service-job-time-tracking-22629.md); [Templates](ncompass-service-job-templates-design.md); [Article feedback](ncompass-kb-article-feedback-24327.md)
- Freezes: [RDS menu](ncompass-rds-menu-freeze.md); [Phantom MDIContainer](ncompass-1119-freeze-userpreferencechanged.md)
- Marketplace: [Specs 21009/24/25](ncompass-marketplace-spec-cards-2026-09.md); [eBay migration](ncompass-ebay-api-migration-review-1185.md); [TVA Shopify](ncompass-tva-shopify-selective-sync-23264.md); [Channel status](ncompass-channel-status-4165.md); [Recommendations](ncompass-product-recommendations-spec.md)
- [Setup installer 25503](ncompass-setup-installer-25503.md); WebUpdate: [21700](ncompass-webupdate-kb-draft.md), [Lead-server plan](ncompass-lead-server-update-plan.md)
- [Shipping options redesign](ncompass-shipping-options-redesign.md) — engine traps; card 25761 (Duncan) in Phase 1, rounds 1-3 on 9 Dec
- Agreements: [Wizard pre-review](ncompass-agreement-wizard-prereview.md); [Wizard page](agreement-wizard-ian-page.md); [Merge review](ncompass-agreement-merge-review-2026-10-01.md); [Support Maintenance](ncompass-support-maintenance-review-21713.md)
- [Engineer Coverage 20572](ncompass-engineer-coverage-rules-proposal.md); [Graded Stock 20961](ncompass-graded-stock-conversion-20961.md); [Count-only bins](ncompass-count-only-undelivered-bins.md); [Tray picking 22110](ncompass-tray-picking-spec-22110.md)
- BAW: [Status page](ncompass-baw-status-page.md) — RETIRED 2 Dec; [Survey batches](ncompass-baw-survey-batches-2026-10-11.md)
- [Tradeplace 22147](ncompass-tradeplace-batch-refresh-22147.md); [PDF995 18785](ncompass-pdf995-checks-18785.md); [AI data handling](ncompass-ai-data-handling-and-model-retirement.md)
- [20819 Website Visibility](ncompass-20819-web-behaviour-spec-review.md); [NC-to-NC 22383](ncompass-nc2nc-supplier-integration-22383.md); [SLAM reprint](ncompass-slam-label-reprint-21057.md); [16438 Allens](ncompass-16438-allens-condition-values.md)
- [Schema ledger design](ncompass-schema-ledger-design.md)
- HR: [Carry-over](ncompass-hr-carry-over-22415.md); [HR Analytics 22452](ncompass-attendance-insights-proposal.md); [Gap cards](ncompass-hr-gap-cards-2026-11-02.md); [Neil's checklist](hr-neil-review-checklist.md)
- Staff analytics: [Proposals](ncompass-staff-analytics-proposals.md); [Build](ncompass-staff-analytics-build.md); [Team Jobs 23191](ncompass-team-jobs-23191.md)
- Projects: [WebUI 23168](ncompass-projects-webui-23168.md); [23168 is the PR](projects-main-line-20083.md); [Shared tasks / guests](ncompass-shared-tasks-guest-design.md) — card 25693, generic host
- [Dalzells 22563](ncompass-dalzells-package-22563.md); Anywhere: [Links](ncompass-anywhere-links-22748.md), [Test server](ncompass-anywhere-test-server-24928.md)
- [DevOps stage sync 23273](ncompass-devops-stage-sync-23273.md); eSign: [23689](ncompass-esign-23689.md) — PR 3904 into 1123, not tested; [PDF documents](ncompass-esign-pdf-documents.md)
- [Licence sync 23017](ncompass-licence-sync-23017.md); [WAS pair scanning 24173](ncompass-was-pair-scan-24173.md); [Repricing 22678](ncompass-repricing-22678.md); [Multi-currency](ncompass-multi-currency-design.md)
