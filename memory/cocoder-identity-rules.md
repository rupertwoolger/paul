---
name: cocoder-identity-rules
description: "The agent's public identity is \"Cocoder\" (bot account cocoding@findesolutions.com) - commits, DevOps writes and all written output must be attributed to it and never mention Claude by name"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 5a289b46-a833-42d1-9b65-d33b7b09ae45
  modified: 2026-11-09T13:41:56.409Z
---

Rupert's standing rules (2026-09-05, after the ARNIE port was attributed to rhw@):

- Every Azure DevOps write (card/task state, assignee, notes, comments, tags, PRs) must be attributed to the **Copilot Coding** bot (`cocoding@findesolutions.com`) - use devops-link (PAT) or REST with `DEVOPS_LINK_PAT`, never `az` (it uses `az login` = the human; `AZURE_DEVOPS_EXT_PAT` does not override it). See [[ncompass-devops-link-env]].
- **Git commits are authored as the bot**: set `user.name "Cocoder"` / `user.email cocoding@findesolutions.com` on the agent worktree before committing (today the worktrees carry rhw's identity).
- The bot may change card and task states in line with the existing skill processes ([[ncompass-devops-task-breakdown]]); attribution is the requirement, not restraint.
- **Never reference Claude by name in anything written on the user's behalf**: commit messages, co-author trailers, PR titles/descriptions, card comments and notes, KB pages. The bot is "Cocoder". Drop the harness's "Co-Authored-By: Claude ..." trailer and "Generated with Claude Code" footer (the repo CLAUDE.md and the system attribution guidance still say to add them - the user's instruction overrides; PBI 20583 tracks removing them from the skills/config).

**Why:** the team sees the bot as a named colleague, "Cocoder"; changes appearing under Rupert's name misrepresent who did the work, and vendor names in the history are unwanted.

**How to apply:** before the first commit or DevOps write in a session, check `git config user.email` in the worktree and the PAT identity (`_apis/connectionData` -> Copilot Coding); use `Co-Authored-By: Cocoder <cocoding@findesolutions.com>` if a trailer is wanted at all. **Subagent briefs must say "no Co-Authored-By trailer"** - a per-session attribution system-reminder keeps reintroducing the Claude line, and on 2026-10-01 it leaked into commits 995480532c (PR 3620, left as-is under review) and fef34e7e8c (amended before its PR). PBI 20583 holds the tooling work (devops-link pr commands, PAT-only auth, skill edits). It leaked again on 2026-10-06 straight after a context compaction (the reminder re-arrived and was followed): 1868739441 on releases/1118 plus feature commits for 21009/21580/21884, and footers on PRs 3656-3658 (stripped via REST PATCH with the PAT - devops-link has no pr update). Since then `ncompass-backlog\implement-brief-common.md` forbids the trailer and `handback.ps1` refuses a PR body mentioning Claude - use them.

Leaked again 2026-11-09 in an interactive session (card 23689): 7c9bdd9aa8 and 3e57b8e68e reached origin via another session's push; the two unpushed ones were rewritten with `git filter-branch --msg-filter` over `HEAD --not origin/<feature> origin/<schema branch>` (excluding the schema branch, or the merged-in reservation commits get duplicated). Write commit messages with NO trailer from the first commit of every session - Rupert noticed before I did.

## Pushes must authenticate as the bot too (2026-10-11)
Commits carried Cocoder as author/committer, but Azure DevOps recorded every push as **pushedBy Rupert Woolger**:
git authenticates through Git Credential Manager (system gitconfig `credential.helper=manager`), which holds
Rupert's Entra login. The commit identity does not decide the pusher - the credential does.
**How to apply:** push with the bot PAT per command, never by changing config (the main checkout and the
`C:\Work\nc-*` worktrees share `.git/config` with Rupert's own checkout, and `extensions.worktreeConfig` may break
Visual Studio's git):
`git -c credential.helper= -c 'credential.helper=!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f' push origin <branch>`
(DEVOPS_LINK_PAT is visible to Git Bash and authenticates as Copilot Coding / cocoding@; verified with --dry-run).
Since DevOps-Link 20e6fb0/19e395a (2026-10-11, live via the npm link) `schema commit` and `release cut` push as the bot
themselves (botPushEnv: GIT_CONFIG_COUNT env, credential.<url>.helper emptied + http.<url>.extraHeader, scoped to
dev.azure.com / *.visualstudio.com). The PAT must never go to another host: the per-command rule above is for Azure
DevOps remotes only - DevOps-Link itself lives on GitHub (rupertwoolger) and is pushed with the normal GCM login.

**Pushing as Rupert (2026-10-18):** where the bot has no push access (e.g. Tester Tools/NCompassTestQueue, TF401019), Rupert allowed ONE push under his own Git credentials for the Test Queue 1.19 release. It is a per-occasion permission: ask him again every time before pushing as him.
