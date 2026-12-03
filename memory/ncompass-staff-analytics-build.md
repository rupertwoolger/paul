---
name: ncompass-staff-analytics-build
description: "Staff analytics build (22853 sales, 22855 service, 22857 field) started 26 Oct 2026 - one shared branch feature/staff-analytics off 1119, ONE PR, all phases, foundation then 3 parallel agents; sales targets decided"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-26T12:46:59.631Z
---

On 26 Oct 2026 Rupert queued the three staff analytics PBIs to be built together: **22853** Sales, **22855** Service Job and **22857** Field Engineer Analytics.

**Settled 26 Oct (do not re-ask):**
- **Specs:** all phases of each card's spec are in scope.
- **22853 targets:** in Phase 1. Monthly targets per person and per branch for net sales, gross profit and warranty attach rate, against actuals.
- **22853's other answers (inline in its AC):** credit by the line's salesperson; turnover basis by default; web and marketplace orders out by default, with a box to include them; ranking included; self-view in this pass.
- **Branch:** one shared branch `feature/staff-analytics` off `releases/1119` (worktree `C:\Work\nc-staffan`). All three cards are "Next Release After Tested OK".
- **PR:** ONE PR for all three cards.
- **How it is built:** a shared foundation first. Then three Fable agents work in parallel on sub-branches (`feature/staff-analytics-sales` / `-service` / `-field`, in their own worktrees). I merge them into the shared branch one at a time and resolve the joins.
- **Timing:** run alongside the Projects WebUI work (23168) in separate worktrees.
- **Specs settled earlier:** 22855 and 22857 were reviewed by Joe and closed by Rupert. 22854 (the sales spec review) was closed by Cocoder on 26 Oct after Rupert's answers.

**Watch:**
- Both efforts reserve shared IDs through the one `C:\Work\nc-schema` worktree. Agents must check `git status` there and commit only their own files: Projects Phase 0 swept another session's note into its commit.
- HR Analytics (22452, PR 3720) is the pattern to copy, but it is NOT merged. Copy its patterns; never base on its branch.

**Why:** a large parallel build. The decisions and branch layout must survive a context reset.
**How to apply:** check `items/staff-analytics.md` for the phase state before acting. Related: [[ncompass-staff-analytics-proposals]], [[ncompass-projects-webui-23168]].

**Build Board (Rupert, 26 Oct):** https://claude.ai/artifact/V3ybFyWEzaHwUwTqEnFDPv - kanban of both efforts; UPDATE IT on every phase start/finish/review via ArtifactData: `cards/<slug>` {effort, title, workItemId, column: not-started|in-progress|review|done, note, startedAt, finishedAt, commits[], order, updatedAt} (slugs p0,p1a,p1b,p2a,p2b,p2c,p3,p4, a-foundation,a-sales,a-service,a-field,a-merge,a-review) and `efforts/projects|analytics` {statusLine, updatedAt,...}. Always set updatedAt.
