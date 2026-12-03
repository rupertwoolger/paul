---
name: ncompass-web-customer-sync-kb
description: KB pages 1098/1099 document the NCompass<->Magento customer account sync; where the code lives in both repos; how diagram PNGs were rendered for BookStack
metadata: 
  node_type: memory
  type: project
  originSessionId: 718a4d9f-7d00-424d-84e8-e74cc99a2c3d
  modified: 2026-09-07T09:09:25.373Z
---

**KB pages written 2026-09-07** (both stamped `requiresreview`, no DevOps card behind them so no docs-review task was raised):
- 1098 "Customer Account Sync between NCompass and WebPresence (Magento 2)" in book 18 *NCompass Website Sync* (internal technical overview, 6 diagrams).
- 1099 "Integrating Customer Account Sync with Your Own Website" in book 32 *NCompass API* (third-party developer version, 4 diagrams).
- Related existing pages: 774 WebPresence Trade Account Integration (book 34, setup), 818 Creating a Trade Account for a Customer (book 36, operator steps), 1001 NCompass Customer Code on Website Customer Records (book 18; claims an `nc_customer_code` attribute is written, but no such string exists in the Sync Tool `feature/20318-allens-bigcommerce-parity` branch - unverified).

**Where the code is** (not obvious from either repo alone): the sync loop is `Sync_Customers` in `MagentoAPILink.Common\SyncTools.vb` of the Magento Sync Tool (`C:\Users\RupertWoolger\source\Magento Sync Tool`), Magento REST calls in `MAGENTO_API_REST_FUNCTIONS.vb` (custom endpoints under `V1/Calculus/NCompassBtwoB/*`). NCompass side: `Libraries\NCompassAPICore\ProductsAndOrdersAPI.vb` (Get_WebCustomerAccountChangeList / Post_*_Synced / RequestNewCustomerAccount / ImportWebCustomer), `Sales.ImportWebOrder_ImportCustomer`, `WebCustomerAccount.vb`, `WebDomain.vb` (APIUtils_Magento2 email check), UI `frmCustomerWebAccounts` + `frmWebDomainAdmin`. The Magento PHP module source is in neither repo.

**Why:** the user asked for KB + developer docs; a future update to either page needs both repos and the branch note above.
**How to apply:** update pages 1098/1099 in place (docs update, HTML format) rather than creating new ones; regenerate diagrams from the session's `diagrams/gen.js` approach below.

**Rendering diagrams for BookStack:** headless Edge `--screenshot` silently writes nothing on this machine (exit 0, no file, no log). What works: `npm i @resvg/resvg-js` in the scratchpad and render hand-written SVG (Segoe UI, system fonts load fine) to PNG at 2x, then `devops-link docs images <page> --file x.png` and paste the returned `embed` snippet. Inline SVG was not attempted in the WYSIWYG editor.

See [[ncompass-devops-link-env]] for the docs command env setup.
