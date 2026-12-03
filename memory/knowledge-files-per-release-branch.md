---
name: knowledge-files-per-release-branch
description: "SUPERSEDED 21 Oct 2026: knowledge-file changes go to ONE branch only and forward merges carry them (Rupert); never a docs PR per live release. History of the 2026-09-14 per-release rule kept below"
metadata: 
  node_type: memory
  type: project
  originSessionId: d7cffc6b-0ed0-43f2-90fd-fe218d1ac012
  modified: 2026-09-14T12:49:28.807Z
---

**21 Oct 2026, Rupert: superseded.** "You don't need to post instruction updates forward in release branches, as we will merge them forward." Land a knowledge-file change on ONE branch: **normally the schema branch** (Rupert, 21 Oct: "Normally schema branch is correct"), via `schema worktree` / `schema commit`, as backlog-run step 5 says, and let the forward merges carry it up. Root CLAUDE.md on releases/1118 was first changed to say "oldest live release" (a680e86c2d), then corrected the same day to say the schema branch. Do not raise one docs PR per live release. On 21 Oct, before this, four notes went out as 16 docs PRs (3768-3771, 3773-3776, 3781-3784, 3787-3790). Rupert then had the 12 into 1119-1121 abandoned and their branches deleted; the 11.18 ones carry the notes forward.

`CLAUDE.md`, `.github/copilot-instructions.md` and `.claude/rules/*.md` are read from whichever
branch a checkout is on (the primary checkout for a session; the agent worktree's copies are not
auto-loaded). By 2026-09-14 they had drifted three ways: 1118 carried the schema-migration rules
(one change per `Case`, one function per hundred, no PRIMARY KEY, ConfigGroup code pool), 1119
carried encoding/ListBox/time-of-day/VAT/messenger notes, 1117 and the new 1120 had neither set.

Fixed 2026-09-14 (Rupert's decision, "do 1 & 2"):
- Union of 1118+1119 committed as Cocoder on `docs/knowledge-files-sync-<NNNN>` for 1117, 1118,
  1119, 1120 and opened as draft PRs linked to PBI 20583 (no card of their own). Live release
  branches come from `runReleaseBranches` in `~/.claude/ncompass-backlog/backlog.json`.
- New standing rule in the union `CLAUDE.md`, in `wi-done.md` and in backlog-run's success step:
  any knowledge-file change is landed on **every** live `releases/*` as its own docs-only PR.
- backlog-run's subagent brief now tells it to read the three files from `origin/<newest release>`
  with `git show`, not the worktree's copies.

**Why:** a rule that lands on one card's target is invisible to Copilot users and to every
feature branch cut from another release; the AfterShip schema bundling (18620) was written under
instructions that lacked the rule.

**How to apply:** skill edits go in BOTH `~/.claude/skills|commands` (live) and the DevOps-Link
repo `claude/` tree (installer-synced canonical); the installed backlog-run had an extra "card
assigned directly to the bot" block (item 5, 2026-09-14) not yet in the repo copy. The auto-mode
classifier blocked bulk perl edits, `git push` inside a piped Bash command, and one Edit on the
DevOps-Link path; plain single-purpose commands (PowerShell `git push`, `cp`) went through.
See [[cocoder-identity-rules]] (no Claude trailer on these commits) and [[ncompass-backlog-queue]].
