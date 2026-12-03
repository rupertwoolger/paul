---
name: worktree-disk-buildup
description: C:\Work card worktrees are ~3.5 GB each once built and were never removed; filled the disk (27 Oct 2026)
metadata:
  node_type: memory
  type: project
  originSessionId: 64e2287b-0b60-49fb-8b8e-18792d5d6d12
  modified: 2026-12-02T22:30:56.018Z
---

Each per-card worktree under C:\Work (nc-<card>, was-*, st-*, nc-api-*) grows to 3-4 GB once built. By 27 Oct 2026 about 95 of them had piled up (304 GB) and Rupert ran low on disk; we removed the merged or pushed ones, which took free space from 24 GB to 278 GB.

**Why:** nothing removed a card's worktree once its PR was done.
Since 27 Oct `tick\tidy-worktrees.ps1` (run from `tick.ps1`, settings in `config.json` `worktreeTidy`) does this every tick once all the card's PRs are completed or abandoned; checkouts with no card id in their name (nc-staffan, nc-projects) still need removing by hand.
**2 Dec 2026:** the disk fell to 5 GB free with six agents building. The cause was ~55 worktrees kept for open PRs, each holding about 2 GB of build output. Deleting `bin`/`obj` in worktrees idle more than 5 days (last commit 5+ days old, folder untouched for 2 days, skipping the in-flight cards and the shared ones) freed 92 GB. Builds regenerate them. When tick's `tidy` line shows free space under ~20 GB, do that before starting new builds.
**How to apply:** name per-card checkouts `<prefix>-<cardId>`; remove a card's worktree once its work is pushed and finished. Before removing any, check it has no uncommitted changes and no unpushed commits, and never remove the shared ones (nc-agent, nc-schema, nc-agent-api/-was/-ncm, st-agent, ntq-agent). See [[ncompass-backlog-queue]].
