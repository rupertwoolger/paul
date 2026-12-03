---
name: ncompass-cloud-server-kb-rewrite
description: 2026-09-15 rewrite of KB book 9 "Cloud Server Setup & Migration" - card 21108, review task 21109 on Daniel Hudson, new chapter/page ids, what was flagged not resolved, and how to finish
metadata:
  type: project
---

Rewrite delivered 2026-09-15 for support (card **21108**, kb-documentation, Owner/assigned Rupert, Coding Version 11.19, In Progress; docs-review task **21109** assigned dhudson@findesolutions.com).

- Book 9 now has five new chapters: Start Here 1227 (pages 1232 How to Use, 1233 Master Checklist), Phase 1 1228 (1234-1236), Phase 2 1229 (1237-1243), Phase 3 1230 (1244-1247), Phase 4 1231 (1248-1249). All 18 pages carry `requiresreview`. 30 screenshots re-uploaded to the new pages (gallery 2026-09).
- The original chapters 6/14/7 and pages 20,21,48,49,51,52,25,26,27,231 are kept, renamed " (pre rewrite)", priorities 5-7. **Delete them and strip requiresreview once Daniel approves** - that is the open follow-up.
- Decisions made with Rupert: drop the "pending multi-tenant workstation config" banner; keep the VPN PSK "j3" verbatim; four contradictions left in-page as "Confirm before running" (ncConfig code 11 'NONE' vs ''; RefreshAllViews x1 vs x5; WorkstationSite codes 2,4 vs all rows; serial folder directly under C:\Server). Do not re-resolve these without Daniel's answer.
- Drafts + final HTML are in the 2026-09-15 session scratchpad (`new/`, `final/`), not in any repo.

**Why:** the review may come back with edits or the old chapters may need restoring; the ids above avoid re-discovering the book. **How to apply:** for follow-ups on 21108 read Daniel's task 21109 comments first. See [[ncompass-devops-link-env]] for the create/rename traps hit on this run.
