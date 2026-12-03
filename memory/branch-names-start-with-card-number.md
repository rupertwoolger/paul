---
name: branch-names-start-with-card-number
description: "Every feature branch name must start with the card number (feature/<id>-slug); other tooling breaks otherwise (Rupert, 30 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-10-30T10:44:19.215Z
---

Every branch I create for work must start with the DevOps card number: `feature/<cardId>-<slug>` (for example `feature/23336-marketplace-settings-unset-global`). This applies to multi-card or umbrella work too: use the lead card's id (for example `feature/22853-staff-analytics`, not `feature/staff-analytics`).

**Why:** Rupert, 30 Oct 2026: "you usually do, but a few recent branches you have not, and it upsets other tooling". The offenders were `feature/staff-analytics` and `feature/projects-webui` (26-28 Oct), plus non-feature helper branches (`docs/...`, `chore/...`, `utility/...`, `merge/...`, `revert/...`).

**How to apply:**
- Before `git checkout -b` / `worktree add -B`, check that the name matches `^feature/\d{4,}-`.
- For docs, knowledge or merge helper branches, still lead with a card number, `feature/<cardId>-...` (raise or reuse a card if there is none). Don't invent other prefixes.
- Never rename a branch that has an open PR without asking: the PR has to be recreated.

Related: [[ncompass-staff-analytics-build]], [[ncompass-projects-webui-23168]].

**30 Nov 2026 (Joe):** only ever `feature/` - an older-release hotfix too (`feature/<id>-<slug>-51.11.20`). The 24944 hotfix branch was named `hotfix/24944-magento-oauth-51.11.20`, and Joe asked that it never happen again.

**1 Dec 2026 (Rupert) - the one exception: automated-test harness branches are `test/<cardId>`** (for example `test/22687`), so it is obvious they hold only testing scripts and never the card's code. They never get a PR or a build. Existing `feature/<id>-automated-tests` branches stay as they are. Every other branch is still `feature/<id>-<slug>`.
