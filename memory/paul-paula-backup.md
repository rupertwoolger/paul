---
name: paul-paula-backup
description: "Paul/Paula tooling (ncompass-backlog, ncompass-support, skills, memory) is backed up to private GitHub rupertwoolger/paul, code and config only; how to refresh it"
metadata:
  node_type: memory
  type: reference
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-03T12:14:02.090Z
---

Rupert chose this on 3 Dec 2026: a private GitHub repo, https://github.com/rupertwoolger/paul.git. It holds **code and config only**.

The first push was commit a6435fd070 at 11:5x on 3 Dec: 518 files, about 4.9 MB, authored by Cocoder. It was pushed with the PC's existing GitHub credential.

**Layout:** the staging copy lives at `C:\Work\paul-backup`. Nothing in `~\.claude` is a git repo, and the live folders are never touched. The repo has four subfolders, `ncompass-backlog`, `ncompass-support`, `skills` and `memory`, plus a README, `.gitignore` and `refresh-backup.ps1`.

**What is left out:**
- `ncompass-support/state/` and `run-output/`;
- triage-tmp, kb-drafts and screenshots;
- logs, `*.bak`, `*.jsonl`;
- card, PR and comment data files (the backlog folder is ~34 GB, mostly card data);
- `skills/synced`;
- old `backup-*` copies;
- anything holding a secret. Only environment-variable names are kept.

**Refresh:** run `powershell -ExecutionPolicy Bypass -File C:\Work\paul-backup\refresh-backup.ps1`. Review its warnings (it flags files over 5 MB and lines that look like secrets), check `git status`, then `git add -A`, commit as Cocoder and `git push`.

Paula's support API stays on the dev endpoint (Rupert, 3 Dec). Related: [[ncompass-copilot-support]].
