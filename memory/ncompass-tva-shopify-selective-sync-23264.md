---
name: ncompass-tva-shopify-selective-sync-23264
description: "TVA Shopify \"send only price/stock/chosen features\" - PBI 23264 / draft PR 3841, stacked on 19568; 13507 removed (27 Oct 2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: c52225d8-afc0-427a-8224-743ab8e1ef64
  modified: 2026-10-27T12:59:54.191Z
---

On 2026-10-27 Rupert removed 13507 (Shopify Core Sync) in favour of extending 19568, the new GraphQL Shopify connection. TVA's need became PBI 23264: Owner Jordan Lane, assigned Joe Fisk, Coding Version 51.11.18.

- Draft PR 3841 targets Sync Tool `releases/51.11.18`. The branch `feature/23264-shopify-selective-sync` is cut from 19568's branch (PR 3614 not merged), so the PR shows 19568's commits until 3614 merges. The worktree is `C:\Work\st-23264`.
- Settings: `ShopifyGQL_FeatureAllowList`, `ShopifyGQL_SendSEO`, `ShopifyGQL_MinimalCreate`. On type 4 the title now follows `UpdateDescriptionIfChangedInNCompass`.
- Rupert's decisions: one PBI; an unmatched SKU is created with minimal data only; compare-at price is kept as in 19568.
- Still open: Jordan must say which features TVA want sent. 19568's test harness does not compile (BC30455 OrderStatusStep.vb:51), and this is flagged on 19568.
- Jordan prefers short summaries with a diagram on the card (see [[ncompass-sibling-repos]] for repo context).
