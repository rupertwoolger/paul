---
name: ncompass-ado-command-timeout-trap
description: "ADODB Command objects in NCompass default to a 30 s timeout regardless of the connection's CommandTimeout=500; Additional Reports (card 19304) hit this"
metadata: 
  node_type: memory
  type: project
  originSessionId: 370919b9-2e98-4650-9e00-7c7a51e7731e
  modified: 2026-09-02T12:03:33.105Z
---

`clsNCompassDb.OpenAdoConnection` sets `CommandTimeout = 500` on the shared ADO **connection**, but an ADO `Command` object never inherits that value: `New ADODB.Command With {.ActiveConnection = myDb.cnnConnection}` keeps ADO's default of 30 seconds. Every Additional Report query (`DynamicReportingUtils.RunReportForQuery` / `RunReportForStoredProcedure`, `ReportBuilder.RunQueryForFilterValues`) runs this way with no explicit timeout, which is the "timeout" failure on card 19304. `Recordset.Open(sql, connection)` calls *do* use the connection's 500 s value, so the two code paths behave differently on the same connection.

**Why:** It looks like the timeout is already 500 s when you read the connection code, so the 30 s failure is easy to misattribute to SQL or the network.

**How to apply:** When a query built on an `ADODB.Command` "times out at about 30 seconds", set `cmd.CommandTimeout` explicitly (ideally from a setting) rather than touching the connection.

**Status 2026-09-07:** DONE, pending merge. Card **20620** (PR 3434, targeting releases/1119) makes it configurable via `configReport_QueryTimeoutSeconds` = 2220 (default 30) and `configReport_BackgroundQueryTimeoutSeconds` = 2221 (default 300), and applies it to NINE command sites in the report path - six more than the three named above. The same PR adds this fact to `.github/copilot-instructions.md` (Database helpers), so once it merges this memory is redundant and can be deleted. Also learned: the interactive/background boundary is NOT `GetReportDataFile` (the WebUI download button and Anywhere call it with a user waiting) - it is the three NCompassMC scheduled-task call sites.

See [[ncompass-backlog-queue]] for how the card flows.
