---
name: ncompass-sql-server-2008-floor
description: "All NCompass T-SQL (schema steps, procs, views, inline SQL) must parse on SQL Server 2012 (floor lifted from 2008 to 2012 by Support, 2026-10-08); recorded in copilot-instructions on 1118 (card 21168); how a bad step strands old servers and why shipped steps were rewritten once"
metadata:
  node_type: memory
  type: feedback
  originSessionId: cdfd7989-32fb-46ef-8494-d7be273791b1
  modified: 2026-10-08T12:32:57.389Z
---

Rule (card 21168): every statement NCompass sends must run on **SQL Server 2012 and later**. Rupert
first stated 2008 on 2026-10-08; Support confirmed the same day that the minimum can be lifted to
**2012**, so 2012-era functions (`CONCAT`, `IIF`, `FORMAT`, `THROW`, `EOMONTH`, window frames) are
fine and only 2016+ features are banned: `DROP ... IF EXISTS`, `CREATE OR ALTER`, `STRING_SPLIT`,
JSON functions, `AT TIME ZONE`, `STRING_AGG`, `TRIM`. Written into `.github/copilot-instructions.md`
on `releases/1118` (schema-branch commits 3b69d8aeb6 then a340775cae, section "T-SQL must run on SQL
Server 2012 and later"). Idioms: `IF OBJECT_ID('tempdb..#T') IS NOT NULL DROP TABLE #T`; split
strings with the house `fn_split_string_to_column` (step 3510), which is what 6239/6247/6248 already
use instead of `STRING_SPLIT`.

**Why:** 11.17 steps 6227/6228/6232/6238 used `DROP TABLE IF EXISTS`; on 2012/2014 `EnsureQuery`
fails, the step returns -999 and the upgrade loop stops, so those sites could not reach 11.17 at
all. An unmatched step number fails the loop the same way (`Case Else` -> `Return -999`), which is
also why a *new* step can never be added to a release whose numbers a later release has taken over
(1117 is at 6303, 1118 owns 6303+).

**How to apply:** a parse failure in a schema step is a release blocker for every older site, not a
bug one site hits. Syntax (`DROP ... IF EXISTS`, `CREATE OR ALTER`) fails at the step; a 2016
table-valued function in a FROM clause (`STRING_SPLIT`) is deferred and fails only when the proc
runs, which is why the RTS/SASNC report procs at steps 5681-5721 never blocked an upgrade.
Rewriting a shipped step is normally forbidden; it was done once on 21168 as an explicit user
decision (the four steps became an empty stub, the real body is rebuilt by 6246/6251). The 2026-10-08
scan (scratchpad `scan-sql-compat.pl`) found no other 2016 syntax on the 11.17/11.18 path.
Related: [[ncompass-enum-pool-collisions]], [[knowledge-files-per-release-branch]].
