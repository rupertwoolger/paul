---
name: ncompass-arnie-port
description: "ARNIE (remote monitoring/control of NCompass apps) - state after the 2026-09-05 VB.NET port on PBI 20578, ids, decisions, and how to run it locally"
metadata: 
  node_type: memory
  type: project
  originSessionId: 5a289b46-a833-42d1-9b65-d33b7b09ae45
  modified: 2026-09-05T15:32:25.127Z
---

ARNIE = hub (customer server) + manager (central, self-host or IIS) + Angular UI + ArnieClient inside ServerGui. Ported 2026-09-05 from the C# prototype on card 7470 (branch feature/7470-arnie, never merged, contains multitenant merges) to VB.NET/net462 on **PBI 20578**, branch `feature/20578-arnie`, draft **PR 3431** to releases/1118. Child tasks 20579 (coding, user, In Progress) 20580 (review) 20581 (test, David Fogarty) 20582 (release notes, user). KB book **ARNIE = book 1074**, pages 1076 Overview, 1077 Architecture, 1078 Components, 1079 Protocol, 1080 Configuration, 1081 Operations, 1082 Security, 1083 Defects/roadmap, 1084 Developer guide (diagrams uploaded to page 1076's gallery). Progress artifact: https://claude.ai/code/artifact/ad8a25e6-ce59-491e-bf84-729d40819379

**Why:** the user (Rupert) wants to project-manage ARNIE next and cannot read C#; 7470's branch could not be merged forward safely.

**How to apply:**
- Decisions already made (don't reopen): no OWIN/Rx/Newtonsoft; System.Text.Json + HttpListener; SDK-style vbproj; manager on-premise not Azure; NCompass.Location, Launcher, Arnie.WinForms deliberately dropped; `General_PollAnythingRequired(Optional cancellationToken)`.
- Local run: manager `--console --localhost --port 54990 --ui <ui\dist\ncompass.manager\browser>`, hub `--console --port 54999 --manager http://localhost:54990 --memory-credentials`, ServerGui `--configfile <yaml with hub:/manager:>`. HttpListener on `localhost:` needs no urlacl; `+:` does. A PS WebSocket test client is in the session scratchpad idea: never cancel `ReceiveAsync` (aborts the socket).
- Open items (roadmap in KB 1083): auth + TLS (S1), persisted registry, central log store, WebUpdate trigger, other apps, IIS host untested on real IIS, Task Scheduler launch untested.
- Traps: circular DI -> `Lazy(Of ICommunicationManager)`; socket layer must not use ILogger; VB name shadowing (json/path/Console) in SDK projects.
- Diagrams for KB: rendered with System.Drawing (`Draw-Diagram.ps1` idea) because headless Edge screenshot hung on this machine.
