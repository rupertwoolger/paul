---
name: ncompass-projects-webui-23168
description: "Projects module full WebUI (PBI 23168, 26 Oct 2026) - Rupert's decisions, phase tasks 23169-23176, branch feature/projects-webui off 1119, proposal Doc, working method (one PR, Fable review before delivery)"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-26T12:00:12.067Z
---

**PBI 23168** "Projects - full WebUI version for Desktop and Anywhere (alongside WinForms)". Owner Rupert, assigned Copilot Coding, CV "Next Release After Tested OK". Related to 20101-20107, 20124-20126 and 21518. AC holds the scope and behaviour.
- Proposal Doc (parity inventory with file:line, gap list, window design, merge-tree findings): https://claude.ai/artifact/RVuuzSyw1TMqdpPXvwh4tC. Its "Decisions" section records Rupert's answers.
- Source analysis: `ncompass-backlog/triage-tmp/projects-webui/proposal.md`.

**Phase Coding tasks** (children of 23168, all on Copilot Coding; Rupert asked for one per phase to keep context):
- 23169 Phase 0: foundation (branch, ID reservations, WindowService + `post:ui/window`, per-route window size cache, data-changed relay, port 21518)
- 23170 Phase 1a: port the 20104 / 20125 / 20124 / 20126 / 20105 stack
- 23171 Phase 1b: port 20103, 20101, 20102, 20106, 20107 + the ncompass.api client
- 23172 Phase 2a: enquiry parity + soft delete
- 23173 Phase 2b: detail parity, Quick Add, project detail read view
- 23174 Phase 2c: full Task Calendar
- 23175 Phase 3: (WebUI) menus and function codes, LinkHandler and Service Job links
- 23176 Phase 4: Fable parity review, fixes, then the ONE PR

**Settled 26 Oct 2026 (do not re-ask):**
- Project Admin, Project Types and the M365 tools stay WinForms. The FULL Task Calendar is in this build.
- The ten draft PRs stay open and untouched: port their work, never merge or abandon them.
- Base `releases/1119`. Windows in NCompass for task, project (read view) and calendar; in-page dialogs for Quick Add and pickers.
- New "(WebUI)" function codes. Soft task delete gated on 5202.
- Anywhere refreshes on navigation only.
- Cocoder rebuilds the ncompass.api tarball.
- Take only the router SynchronizationContext change from Neil's poc/webui-background.
- One PR, with a Fable review for parity before delivery. Goal: works first time.

**Why:** a long multi-phase build. A context reset must not lose the decisions or re-ask them.
**How to apply:** each phase is a Fable agent run on worktree `C:\Work\nc-projects` (branch `feature/projects-webui`). Push after each phase (bot PAT) and close that phase's Coding task with a comment. Raise the PR only after Phase 4, then add the normal review, test, merge and release-notes tasks on 23168. Related: [[legacy-replacement-parity-first]].

**Build Board (Rupert, 26 Oct):** https://claude.ai/artifact/V3ybFyWEzaHwUwTqEnFDPv - kanban of both efforts; UPDATE IT on every phase start/finish/review via ArtifactData: `cards/<slug>` {effort, title, workItemId, column: not-started|in-progress|review|done, note, startedAt, finishedAt, commits[], order, updatedAt} (slugs p0,p1a,p1b,p2a,p2b,p2c,p3,p4, a-foundation,a-sales,a-service,a-field,a-merge,a-review) and `efforts/projects|analytics` {statusLine, updatedAt,...}. Always set updatedAt.
