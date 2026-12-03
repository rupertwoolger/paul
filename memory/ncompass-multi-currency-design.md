---
name: ncompass-multi-currency-design
description: "Multi-currency design decisions agreed with Rupert in chat (17-30 Nov 2026) - base stays sterling, document currency layer, rate feed card for Dalzells"
metadata:
  node_type: memory
  type: project
  originSessionId: 55955534-cef7-4e35-9b93-74d1d17653b3
  modified: 2026-12-02T09:51:02.407Z
---

Multi-currency design agreed in chat. **Rate-feed card raised 2 Dec 2026: PBI 25286** (sibling of 22563, tags Dalzells + Sprint, Owner Jasmine Richardson, tester Chris Weeks; spec in AC, pointers in Coding Notes), handed to the Backlog run session to build next on Rupert's go-ahead. The phase cards (purchasing, sales/ledgers, accounts export) are not raised yet.

- Sterling (base) columns stay master everywhere; documents add currency code + locked rate + foreign copies of line amounts (both pre-discount RRP and post-discount SellingPrice). Existing NC_Currency rate = foreign per GBP 1 (divide to get GBP).
- Supplier invoice / claimback FX differences ALWAYS update stock cost, even if sold (as sterling overrides do today). Goods-in costs at PO rate.
- ProductRetailPrice gets a currency (sales phase); per-currency tick "Use sterling prices when there is no price in this currency" (default Yes) + rounding rule on the currency record.
- Payment methods: "Offered on sales in" (list; empty = sterling only) + "Settled in" (one currency). Replaces the PaymentMethodCurrencyCode name-suffix convention.
- Rates: manual history now; auto-update via IExchangeRateProvider (freecurrencyapi first, Jordan's choice) configured as rate services (credentials + schedule), currencies point at a service, % safety limit. Plus WebSync Get_Currencies. That part = one card, tag Dalzells, tester Chris, API details from Jordan, build only after Rupert signs off the spec.
- Sales rate locks when the document is first raised; quote->order keeps rate. Orders: "Update rate" (today/manual) keeps foreign prices, moves sterling/margin. Quotes: "Refresh prices at today's rate" recomputes foreign from sterling (discount kept proportionally); euro-price-list lines keep euro price instead.
- Customer currency fixed once any sale; different currency = new customer record (offer "copy to new currency"). Customer -1 (No Customer Selected) exempt: any currency, but foreign-currency sales on -1 never go to ledger (sterling -1 behaviour and AllowLedgerForNoCustomerSelected unchanged).
- Amazon: keep sending our own EUR price (EUR list, else GBP x current rate + rounding); rate move >~1% marks that currency's listings for a price push. Amazon's CROSSBORDER_PRICING rule not used.
- Out of scope: second base currency (multi-entity). Risk: culture "£" formatting on documents.

**Why:** customers buying in USD/EUR and selling abroad (Dalzells first).
**How to apply:** use these as settled decisions when raising or building multi-currency cards; don't re-ask them. See [[cards-from-conversation-write-a-report]], [[spec-cards-need-review-task]].
