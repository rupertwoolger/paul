---
name: ncompass-repricing-22678
description: "22678 Automatic Repricing spec - three artifacts, extended 16 Nov 2026 to general (non-competitor) pricing; Rupert's decisions and still-open questions"
metadata:
  node_type: memory
  type: project
  originSessionId: 7577aa57-b74b-43f0-8da9-27fe89b1ef0a
  modified: 2026-11-17T15:35:07.510Z
---

Card 22678 (Stellisons/TVA/Sparkworld, To Spec). Three artifacts: spec https://claude.ai/artifact/KUonzFvAnfwVhMXXCLuwy3, customer summary https://claude.ai/artifact/SYGy41KbcE1B6VBpbf8XiJ, technical design https://claude.ai/artifact/MYxG9dhsTsi8ekAAmx22Cd. All three use the same Q numbers. DevOps card not yet updated (16 Nov).

Rupert's decisions, 16 Nov 2026:
- Rule groups also do **general pricing** (products with no competitor data).
- Each group has a **price kind**: an override (9997, as today) or the normal price (9998). Remove is offered only for overrides.
- Normal-price groups may write only to categories set to the existing, previously unused option "Add/Remove Prices Using NCompass Price Engine" (AutoRefreshRetailPrice=2). Override groups may write to any category.
- New triggers: a cost price changes (queued and batched), and a new product is added.
- New price bases: target margin %, a named supplier's cost, and cost-price bands.
- A group may overwrite any price unless the price row has BlockAutomaticPriceChanges.
- Safeguards per group: ignore changes below a threshold, and hold price drops over X% for review (shown in NCompass Today).
- The Add default follows the price kind.
- Q2: the legacy Price Download run is kept for groups without their own trigger.
- Q11: the review window allows unticking rows and editing prices. Apply uses the same permission as editing rules (169).
- Q16: 22678 supersedes 1565 and 13755. Their extras go to a follow-up card, and the old cards are closed only after sign-off.

Rupert answered every remaining query on 17 Nov 2026:
- Q1: existing groups start with every RepricerID category ticked.
- Q3: any feed can trigger; the whole group runs; it fires on partial errors but not when the feed failed.
- Q4: per-day time lists only, no "every N hours". After a failure, back off 30 minutes; email after 3 failures in a row.
- Q5: free stock = any branch, excluding stock rooms with IsAvailable=0. A supplier due date = dated availability from EDITools.GetProductAvailability (a PO due date or supplier stock data).
- Q6: store the CIH competitor "Availability" value (we discard it today). No stock information counts as in stock.
- Q7: conditions are below our price, above our price, and same price as each other. Lowest/Highest/Average use only the competitors that met the condition.
- Q8: competitor selection stays per step.
- Q10: Remove ends only an override that a rule group set.
- Q12: one email per group, only when something changed, laid out like the 19877 Feed Report (PR 3301, still unmerged).
- Q13: enquiry matching is "contains".
- Q14: a new competitor's prices are used straight away, and merging moves its prices.
- Q15: product tagging stays on card 8373, so the tag criteria do nothing until that lands.
- Q17: item groups exist (ItemGroup and ItemInGroup tables, frmItemGroupsAdmin).
- Q18: any supplier cost change queues the product.
- Q19: a held change waits until the group's next run.

UI pivot (17 Nov 2026):
- The screen starts from the price category ("Pricing rules for Retail"), not from competitor repricing.
- It is reached from the Automatic Pricing Rules menu and from a button on the Customer Category window.
- The page has two ordered lists: normal-price rules and override rules (promotions and competitor matching).
- The first section top to bottom wins; this replaces "last run wins".
- A section is a row with exceptions ("Dishwashers 30% except Bosch 25%"), margin by default with a Markup switch.
- Advanced panels expand within a section, and "Open in full editor" covers the original complexity.
- Rounding gains pence ending with a direction, £1/£5/£10 steps less 1p, bands by price, and "never below the margin". Existing pence rules behave exactly as today.
- Open assumptions to confirm: Q20 (named rounding schemes) and Q21 (existing groups go into the Override list in Description order).

Later on 17 Nov:
- There is ONE ordered list, not two. The override (temporary price) is an advanced option on a section, and existing groups go at the top (revised Q21).
- A section that can't produce a price passes the product on to the next section.
- "Don't auto price" can be set on a section or an exception; it stops the product there and leaves its price alone.
- A new "Why this price?" window does a one-product dry run of the same engine. It shows the history and a trace of every section. Q22 (whether it uses permission 169) is an assumption to confirm.

Final answers (17 Nov):
- A matched exception that can't produce a price passes the product to the NEXT section, not to its own section's default.
- Q20: named rounding schemes, with a default per category.
- Q21: existing groups go at the top, ordered by PriceRuleGroup.Code.
- Q22: Why this price? uses permission 169.

Nothing is open now apart from checks to make during the build.

**Why:** Rupert wants one rules engine that can create and update prices in general, not only match competitors.
**How to apply:** when picking up 22678, build from these decisions. Do not re-ask them. No queries are open. It depends on 19877 (report helpers) and 8373 (tagging).
