---
name: ncompass-ews-retirement-email-sweeps
description: "Exchange Online blocks EWS from 2026-10-01 (removed 2027-04-01); every NCompass email sweep is EWS; PR 3004 / card 17140 only changed the auth, not the protocol"
metadata:
  node_type: memory
  type: project
  originSessionId: 81f47a27-a499-4fb0-9086-5c2028d5d03f
  modified: 2026-09-23T17:17:36.954Z
---

Microsoft blocks EWS in Exchange Online from **1 Oct 2026** unless the tenant admin sets `EWSEnabled=True` plus an AppID allow list, and removes it for good on **1 Apr 2027** (Graph is the replacement). Every NCompass mailbox path is EWS via `clsExchangeLink`: the Service, Service2 (#17728), Invoice Assistant, SAS Member and SAS Supplier sweeps, the manual *Run Email Inbox Sweep* menu, and outbound mail when `Email_ExchangeEnhancedSupport` is on. They authenticate with ROPC (`AcquireTokenByUsernamePassword`, app `0d518c0c-…`), which fails for any MFA / conditional-access account.

PR 3004 (card 17140, branch `feature/exchangelink_m365update`, targets the dead `releases/1116`, never merged) swaps that auth for a salesperson's per-user M365 link (app `cb1726c9-…`) and adds per-scope consent tick boxes, but **stays on EWS**. It was reviewed on 2026-09-23 and should not be merged as it stands. It reuses setting IDs 2156-2159, which are taken on 1116/1118. Its consent columns (steps 6025-6028, already on 1116+) are nullable, and `NNLong(NULL) <> 0` reads as consented, so every existing link would request Mail.* scopes and get flagged RequiresReconsent. The M365 path runs only after a stored token fails. The single global `Email_Exchange_Token` is shared by all sweeps. The EWS scope is never consented interactively.

**Decision 2026-09-23 (Rupert):** migrate to Graph. **PBI 21405** (11.18, NCompass area, tags CopilotAuto + cocoder-ready-fable + cocoder-priority) holds it as ONE card - user chose one card over my suggested A/B split: Phase 1 = like-for-like EWS to Graph (same ROPC password sign-in, app 0d518c0c, per-instance tokens), Phase 2 = 17140's salesperson link + consent on Graph. 17140 got a description, review findings in Coding Notes and a comment; left Done / Sync Tool area for a person. Human prerequisites outside code: Graph Mail.* delegated permissions on apps 0d518c0c and cb1726c9, per-customer tenant admin consent, EWS allow-list as the stop-gap.

**Delivered 2026-09-23:** both phases in draft PR 3578 (→ releases/1118). Settings 2255-2259 (M365 Salesperson per sweep) and steps 6326-6329 (consent NULL backfill) were reserved on 1118 as 82a1728b3c. Child tasks: review 21410, test 21411. KB card 21408. Docs PRs 3579/3580. Nothing was run against a tenant. Still open outside code: Graph Mail permissions on both apps, whether the consent redirect URI is registered, and both Setup.vdproj files still listing the EWS DLLs.

**Why:** a working version of that PR buys time only until EWS goes (and needs the second app id allow-listed too); the durable fix is moving the sweeps to Graph mail.
**How to apply:** new mailbox work goes on Graph, not EWS; for customers that need time, the tenant admin allow-lists the app ids in use. Related: [[ncompass-backlog-queue]].
