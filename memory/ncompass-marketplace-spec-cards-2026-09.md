---
name: ncompass-marketplace-spec-cards-2026-09
description: "Argos/The Range/Debenhams marketplace cards (21009/21024/21025) - all three are Mirakl-hosted; spec round done 2026-09-14, Spec Review tasks 21031-21033 on Joe Fisk; what to do when Billing clears"
metadata: 
  node_type: memory
  type: project
  originSessionId: ebad6b88-d52e-488b-a21e-3c7122f4fc31
  modified: 2026-10-12T15:14:23.707Z
---

Cards 21009 (Argos), 21024 (The Range), 21025 (Debenhams) - marketplace integrations "like Tesco and B&Q", Billing **To Spec** as of 2026-09-14. Spec round done that day: functional spec in Acceptance Criteria, technical plan in Coding Notes, estimates filled (90/300/150, 60/300/120, 90/300/150), Spec Review tasks **21031 / 21032 / 21033** assigned to Joe Fisk (Owner) in Ready to Start. No branch, no code.

Research findings (web, 2026-09-14) that are not in the repo:
- **All three run on Mirakl**, same platform as Tesco (`tescouk-prod.mirakl.net`) and B&Q (Kingfisher). Argos: Mirakl quoted in Sainsbury's Feb 2026 launch release, went live Aug 2026, seller-fulfilled only, Argos being sold to Swift Partners (Feb 2027). The Range: re-platformed in-house API to Mirakl, sellers migrated by Mar 2026, legacy "Partner Central" API being retired - never build against it. Debenhams: Mirakl since Oct 2021, renewed Nov 2025, portal `debenhamsuk-prod.mirakl.net`, orders arrive pre-accepted, tracking mandatory.
- Tesco + B&Q share one class (`Mirakl_MarketplaceIntegration`) keyed on `ncIntegrationType`; a new Mirakl marketplace is registration in 5 places (enum, `CreateIntegrationFor`, `AppliesToChannelTypes`, 3 `Select Case`s in `ctlMarketplaceOffers`, default endpoint). Next free `ncIntegrationType` values are -10/-11/-12 - reserve on the schema branch first.

**State 2026-10-12:** 21009 Argos delivered alone (PR 3656 into releases/1118, -10, in test). 21024 The Range delivered as draft PR 3713, stacked on the Argos branch (merge 3656 first), ncIntegrationType -11 reserved on releases/1118 (4abdd703a3) and merged into the branch. KB cards 22020 (Argos) and 22405 (The Range). 21025 Debenhams still To Spec. ncIntegrationType.vb is at Libraries/NCompassLib/Enums/ on releases/1118 too.

**How to apply:** when Billing moves on, deliver all three on one branch with 21009 primary (recommended in the plan); regenerate the technical plan from whatever Acceptance Criteria says then (Joe may have edited it). Card descriptions on 21024/21025 say "different between Argos and..." - a copy-paste, treat as "between this marketplace and Tesco/B&Q". See [[ncompass-enum-pool-collisions]] for the ID reservation rule.
