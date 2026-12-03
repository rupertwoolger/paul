---
name: rules-check-before-push
description: "Every code round stops before its first push at RULES-CHECK READY; the session runs an independent rules-checker agent and resumes the builder with its findings (Rupert, 18 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-02T12:44:11.924Z
---

Before any agent pushes a round that changes code, a **separate agent checks the new code against every written rule** read from the schema branch (origin/releases/1120): all of `.github/copilot-instructions.md` (no line budget), root and folder `CLAUDE.md`, matching `.claude/rules`, and agent-brief section 6. Brief: `C:\Users\RupertWoolger\.claude\skills\backlog-run\references\rules-check-brief.md`. Mechanical pre-check: `ncompass-backlog\rules-precheck.sh <worktree> <target> [head]`.

**Flow:** the builder runs the precheck, then ends with `RULES-CHECK READY - card, worktree, branch, head, target` (agent-brief section 10, step 1b). I launch the checker (Opus, effort high, read-only), then `SendMessage` the builder the findings, or `RULES-CHECK CLEAR` so it pushes and hands back. Repeat until clear. Skip only for rounds with no code change. A re-check after a small fix commit (renames, Long?, a few lines) I do myself: read `git show <fix>` against the findings and run the precheck. A second agent costs about 170k and is only worth it when the fix rewrote logic. Scope a fix round's check to that round's commits (`origin/<feature branch>...<head>`), not the whole PR.

**Why:** on 18 Nov Neil had to ask three times for `$"..."` interpolation (PRs 3984 and 3942), and once to move a helper into modGlobal. The 21700 branch had the rule and still broke it: builders copy the legacy code around them, and nothing checked their output. Rupert chose a fresh reviewer agent over hooks or a checklist alone.

**Checker effort: high** (Rupert, 19 Nov 2026) - ask him again on or after **Thu 3 Dec 2026** whether to drop it to medium (cost 130-520k per check at high).

**Then pre-review automated testing (Rupert, 1 Dec 2026, every build and fix round):** after the checker says CLEAR, and BEFORE telling the builder to push, start a fresh test agent (Opus, effort high) with `C:\Users\RupertWoolger\.claude\skills\backlog-run\references\prereview-autotest-brief.md` (card, builder worktree, branch, head, target, notes folder). PRETEST PASS -> send the builder RULES-CHECK CLEAR. PRETEST FAIL -> send the builder the failures as a fix (at most two attempts; re-check small fixes myself, then re-run the test agent on the new head). After the push, tell the test agent to push its `feature/<card>-automated-tests` branch and write the Automated Testing task, Test Script markers and test estimate per AUTOMATED-TESTING-TASK.md. No NCompass windows in the daytime: window-only steps go to that night's run. First 6 cards (1 Dec): ~180k tokens each, 0 product defects, 3 Test Script bugs caught, tester time -42% (logic/API -50-83%, screen/pipeline -19-43%); Rupert kept it on every build. Measurements: ncompass-backlog\autotest-prereview\measurements.jsonl; report again after the next 10 cards.

**Then the in-flow KB draft (Rupert, 2 Dec 2026):** after the push, when the 5b search says a page is to be written or refreshed, launch the KB draft agent (Opus, medium, `references/kb-draft-brief.md`) - it runs the feature with NCompass windows (allowed by day now), writes the page and marked-up shots into `ncompass-backlog\kb-drafts\<card>\`, publishes nothing; 3e publishes after the merge. Its findings are treated like a pretest failure.

**How to apply:** every build or fix-round brief points at agent-brief.md, which carries step 1b. When a builder's final message is RULES-CHECK READY, the round is not finished: run the checker before reporting to Rupert. Related: [[agent-brief-reference]], [[style-rules-need-rupert-confirmation]].
