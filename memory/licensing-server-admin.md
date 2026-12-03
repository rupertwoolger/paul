---
name: licensing-server-admin
description: "Neil and Joe do NOT administer the Calculus licensing server (secure.findesolutions.com/webservices1114); don't name an owner for server deployments; deploying = bin DLLs, not the .asmx stub"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 2d5e7c02-b68c-43f1-9d85-3de9fa75d7c3
  modified: 2026-09-25T11:43:03.940Z
---

Don't say who deploys to the licensing server at `secure.findesolutions.com/webservices1114` (the StockSales web services). Neil Cumpstey and Joe Fisk do not administer it or its uploads. Naming them in the answer on task 21515 (2026-09-25) confused the MD. Say "whoever administers the licensing server" instead, or ask.

When a server-side fix needs deploying there, the code is compiled into the `bin` DLLs. The `.asmx` file is only a one-line stub. So:
- Tell them to copy the **whole** build `bin` over the live one: overwrite only, and keep DLLs that only the server has. Don't offer a "minimum set". Copying just the seven core DLLs (StockSales, NCompassAPICore, NCompassLib, NCompassMC, NCompass.Models, NCompass.Logging, NCompass.Locations) on 2026-09-25 produced an ASP.NET "Runtime Error" page (client log: NO REPLY), almost certainly missing or mismatched dependency DLLs.
- The live licensing-server Web.config had **no `<runtime>` section at all** (as of 2026-09-25), while the 11.18 build's has 77 bindingRedirects. With new DLLs, tell them to copy the build's whole `<runtime>…</runtime>` block, which holds nothing server-specific. Don't hand out single redirects, and if you quote XML always include `xmlns="urn:schemas-microsoft-com:asm.v1"` on `<assemblyBinding>`: without it the block is silently ignored.
- To diagnose, browse the site locally on the server, or check Event Viewer, Application log, ASP.NET 4.0.30319.0 event 1309.
- The server keeps its own `Web.config`. Merge only new entries.
- Recycle the app pool afterwards.

**Why:** David Fogarty copied only `Warranty.asmx` on the first advice, and nothing changed.
**How to apply:** any answer about deploying NCompass web services. Related: [[ncompass-backlog-queue]].

**licencing400 is different (16 Nov 2026):** the side-by-side licencing400 site's `bin` must be licencing200's bin plus `NCompassLicencing.dll/.pdb/.xml` ONLY. Copying the whole build bin brings `Microsoft.SqlServer.Replication.dll` and the site fails with HTTP 500. The "copy the whole bin" rule above is for the NCompass web services server, not licencing400. A 21700 agent wrote "copy the whole build bin" into the release notes on 17 Nov and it had to be corrected.
