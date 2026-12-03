---
name: paul-paula-backup-pending
description: "Paul's and Paula's tooling (ncompass-backlog, ncompass-support, skills, memory) is NOT in git - backup decided 'code and config only'; Rupert to choose the destination 9am 3 Dec 2026"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-03T09:09:35.537Z
---

On 2 Dec 2026 Rupert asked whether Paul/Paula/devops-link work was committed and pushed "in case something happened to this machine". DevOps-Link (github rupertwoolger/DevOps-Link) is clean and fully pushed. But `~\.claude\ncompass-backlog`, `~\.claude\ncompass-support`, `~\.claude\skills` and this memory folder are **not git repositories** - nothing is backed up.

Decided: back up **code and config only**. Leave out ncompass-support `state/` and `run-output/` (service-job / customer content), ncompass-backlog `triage-tmp/`, `kb-drafts/`, kb-screenshots output, logs, `*.bak`, and anything holding a token (secrets live in environment variables).

Open: the destination. Rupert said "ask me again 9am tomorrow" (3 Dec). Options offered: Azure DevOps private repo (recommended, e.g. 'Cocoder Tooling' in 'App developer tools', bot PAT), GitHub private under rupertwoolger, or a local zip copy.

**3 Dec 09:09:** asked. Backup destination: "Ask again in an hour" (one-shot cron for 10:11). Paula live: "Stay on dev for now" - Paula's support API stays on the dev endpoint; do not switch it.

**Earlier (Rupert, 2 Dec 23:50) - ask at 9am 3 Dec:** whether to point Paula's support API (`ncompass-support/config.json` api.authenticateUrl/appsUrl, now the `/api/dev/` endpoint from 26 Nov) at the live endpoint. His words: "ask me again tomorrow before setting paula live for anything except jobs assigned to her". So nothing beyond jobs assigned to Paula goes live without his yes. Card builds that cite a service job (e.g. 25320, 25322) could not read it on dev.

**How to apply:** if this is still open, ask Rupert for the destination at the first chance, then git init each folder with a .gitignore for the exclusions, check nothing secret or customer is staged, commit as Cocoder and push. Delete this note once done. Related: [[ncompass-copilot-support]].
