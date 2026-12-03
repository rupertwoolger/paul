const fs = require('fs');
const dir = 'C:/Users/RupertWoolger/.claude/ncompass-backlog/';

const cards = [
  { id:20771, title:"Euronics Feed - Handle Invalid Data and report actions", cat:"ready-opus", cv:"11.17", slug:"euronics-feed-invalid-data", r:30,t:45,k:60, prev:"none",
    note:"Pass 1 said ready-fable (low); PASS 2 RAISED IT TO ready-opus (high) and cut the estimate from 200k to 60k.\n- **The trap in the obvious implementation**: after the row loop, `ImportSupport.ProductsInAgencyButNotInImport` expires cost prices / flags removal for products in the agency but absent from the import. **So simply skipping an invalid row makes the product look DELETED from the feed** - the opposite of 'do not change anything'. Skipped products must also be excluded from that sweep.\n- A skip-and-report path already exists in the same loop (`myLogger.LogEvent(\"Make column is blank - skipping row\")`) - this is an addition, not a new mechanism. It names nothing today; that is worth fixing.\n- **The feed email needs no work**: `AutoFeed_ProductFeedBase.EmailLogResults` dumps `objLogger.LogEntries` verbatim, so logging the products IS naming them in the email.\n- **The title's 'report actions in NCompass Today' is DEFERRED, not missing** - it is follow-up card 2 (needs a new `ncProductChangeType` plus a Today entry). Stale title, not a blocker.\n- **Follow-up 1 OVERLAPS this card** (same notification, 11.19 reformatted email). This card should add it to the CURRENT plain-text email only." },

  { id:20756, title:"Status Column - Finance Overview WebView2", cat:"ready-opus", cv:"11.18", slug:"status-column-webview2-lazy-init", r:30,t:60,k:80, prev:"none",
    note:"High confidence from card text alone - root cause, fix and acceptance are all written on the card: `SetupStatusColumn` calls `ConfigureNow()` unconditionally; gate it on the Enable Status Column setting. The second bullet ('consider' deferring `EnsureWebView`) is explicitly optional.\n- Related to 19460, which was worked today (PR 3455) - same WebView2 area, so worth a glance at that diff before starting." },

  { id:19097, title:"BAW - Make Columns Bold on TWP", cat:"ready-opus", cv:"11.18", slug:"twp-bold-columns", r:20,t:30,k:45, prev:"30/45/80",
    note:"Pass 1 low confidence (description is 'See attached' and `imageFields` was EMPTY). Pass 2 found the attachment does exist and settles it.\n- **THE TITLE IS MISLEADING - the screenshot is NOT the Two Week Planner grid.** It is the **Plan Route** window, which TWP merely launches. Work is in `frmScheduledCallsRouting_PlanRoute.vb` (grid `dgRoute`, columns in `UpdateGridSize` ~670-730, styling hook `dgRoute_CellFormatting` at 1786), launched from `frmScheduledCalls_TwoWeekPlanner.ShowPlanRoute`. **TWP itself needs no change.** Anyone taking the title literally looks in the wrong file.\n- **Columns**: Requested Time, Flags, Weight, Call Instructions (hand-drawn highlighter overlays, so annotations rather than cell colour).\n- **Follow the existing convention**: `dgRoute_CellFormatting` already does per-column `e.CellStyle.ForeColor`/`Font`; `frmHR_OvertimeApproval.vb:141` uses `col.DefaultCellStyle.Font = New Font(dg.Font, FontStyle.Bold)`. **Prefer bold to colour** - colour is already load-bearing on this grid.\n- **Grid-layout trap does NOT apply**: `ClientLayoutCache` is not used here.\n- **TIER DISAGREEMENT resolved to OPUS**: the recon said 'tier Fable' while reporting a single form, four named columns, no shared control, and estimating 45k. By the rubric that is opus. Recorded rather than silently overridden.\n- **Non-blocking question for the requester**: confirm **Weight** is intended - its overlay is near-white and the least certain of the four." },

  { id:20769, title:"Product Enquiry: keep the selected result after refresh", cat:"ready-opus", cv:"11.18", slug:"product-enquiry-keep-selection", r:45,t:60,k:100, prev:"none",
    note:"High confidence from text: one form (`frmProductEnquiry`) - capture the selected product code before the rebuild, reselect and scroll into view after, fall back cleanly when the product is gone. The card names the form and the matching rule.\n- From the 19950 umbrella but **explicitly independent of the rest** - do NOT bundle it with the 20766/20767/20768 feature-control trio." },

  { id:20568, title:"BAW - Changes to 'Competitor Data Max Age' setting", cat:"ready-fable", cv:"11.18", slug:"competitor-data-max-age-zero-today", r:45,t:60,k:40, prev:"none",
    note:"Pass 1 said ready-opus (low, flagged 'tiers up if it is in a pricing sweep'). **PASS 2 CONFIRMED IT IS IN THE SWEEP** -> ready-fable (high).\n- **Enum**: `configEDI_PriceScraper_CompetitorPriceMaxAge = 1655`; `clsSettings` already maps unset/`-999` to 14.\n- **Only 4 call sites**: `PriceService_NCompass.vb:373/459/492` (`Get_CompetitorMin`/`Max`/`Av`, three identical copies of the filter block) and `ProductsAndOrdersAPI.vb:2894-2899` - **where `0` OR `-999` already means 'fall back to the system setting', so a caller can never pass 0 to mean today. That collision must be resolved.**\n- **The sweep path**: `General_PollAnythingRequired` -> `PricingService_RunIfRequired` -> `PricePullAndSet` -> `PriceService_FetchRetailPrices` -> `GetPricingService` -> `PriceService_NCompass_Repricer`. **This setting drives unattended repricing on every polling client.**\n- **THE HEADLINE RISK**: today `If Not MaxAge = 0` means **0 = no date filter at all**. Redefining 0 as 'today only' collapses Min/Max/Av to `-999999.99` wherever nothing was scraped today, and **the sweep reprices off different inputs immediately after upgrade**. A schema update must migrate existing `0` to the new disable sentinel (`-1`) BEFORE the new semantics apply. `-999` is taken; `-1` is safe.\n- **The description text must change too**: `clsSchemaUpdate.vb:3202` is the only place the semantics are documented and does not mention 0." },

  { id:19063, title:"Batch Sending Texts with Timeslots & On Hold", cat:"ready-fable", cv:"11.19", slug:"field-call-text-batch-failure-summary", r:40,t:90,k:70, prev:"45/120/100",
    note:"Pass 1 low confidence (dialog only in a screenshot; 'each place we can bulk send' unbounded). Pass 2 pinned both -> high confidence, estimate DOWN from 150k to 70k.\n- **Screenshot**: `frmScheduledCalls3` with a modal titled **'Field Call Issue'** - 'This field call is currently ON HOLD and cannot be printed, Emailed or sent via text.' No call number, which pins it to the un-numbered variant.\n- **The dialog to replace**: `FieldCall2.SendReminderSMS` in `FieldCalls.vb` (~16202); the box is the `GUI.ShowError(..., \"Field Call Issue\")` at 16207. Two more interrupters in the same routine to fold in (send-failure, no-consent) plus a per-call success toast.\n- **Bulk-send entry points are CONTAINED - 2 UI commands, 1 routine**: `SendToAllToolStripMenuItem_Click` and `SendToUnsentToolStripMenuItem_Click`, both into the single private `SendReminderTexts` (`frmScheduledCalls3.vb:4335`), which has three view branches all looping `SendReminderSMS(False)`.\n- **`SendReminderTexts` wraps the loop in `On Error Resume Next` - so failures are currently SWALLOWED as well as popped.**\n- **The unattended path matters**: `FieldCalls.SendSMSReminders` / `SendSMSReminders_SearchEngineers`, driven from `GeneralClasses.vb:749`, has no UI - **so these dialogs currently block a service**. The same refactor should suppress them there.\n- **Not in scope**: `frmFieldCall.vb:6211` (single call) and `frmFieldCallEnquiry.vb:1369` (routes via `frmSMSBatchSend`, never touches `SendReminderSMS`).\n- **Pattern to copy**: `frmSMSBatchSend.SendMessages` already collects per-target outcomes into `MarketingTarget_WithResult.TextResult` and shows a results grid with `ProgressDisplay`. No existing failure-summary-with-clipboard dialog; nearest is `frmGenericMessage.ShowText` plus a Copy button.\n- `WebReport.SendSMS` returns `SendSMS_Reply` with `SentOK`/`ErrorMessageFriendly`, so per-call reporting is straightforward. Reason codes needed: on hold, no consent/no mobile, unscheduled, send error." },

  { id:20766, title:"Product features: reuse the Product Info feature control", cat:"ready-fable", cv:"11.19", slug:"product-features-shared-control", r:180,t:180,k:250, prev:"none",
    note:"**FIRST OF AN ORDERED CLUSTER (20766 -> 20767 -> 20768). Build this one first or 20768 has nowhere to live.** Both siblings say in their own text that they belong inside this control.\n- Extract the feature grid, the Configure Features button and its load/save (including `UpdateQuery_Features`) into a user control, and host it on both `frmListedItemDetails` and `frmListedItemWeb`.\n- **Named landmines to preserve**: the MasterLICode save, `MigrateFeaturesBetweenDepartments`, and read-only mode." },

  { id:20767, title:"Product features: validate input against the feature definition", cat:"ready-fable", cv:"11.19", slug:"product-features-validate-answers", r:120,t:120,k:200, prev:"none",
    note:"Second of the ordered cluster. Honour `DpFeatureDef.FeatureType` (drop-down answers vs free text, **and non-matching legacy answers must still show**), and filter the feature list to the product's department tree.\n- Grid editing plus DepartmentTree resolution. **The card pre-authorises building in the Product Info grid if 20766 has not landed**, so it is not hard-blocked on its sibling." },

  { id:20768, title:"Product features: copy the feature set from another product", cat:"ready-fable", cv:"11.19", slug:"product-features-copy-from-product", r:90,t:120,k:180, prev:"none",
    note:"Third of the ordered cluster, and the one that **does** depend on 20766 - it has nowhere to live until the shared control exists.\n- Copy `DpLiFeatureAnswer` rows from a product picked via `ProductSelector`. **Clash rules are left to the implementer but with a stated safe default and a named convention to follow** (`EPIWebDatasource_RetainLocalFeaturesAfterCopy`), so it is ready rather than blocked." },

  { id:19173, title:"Bunny Performance - OITO Window", cat:"questions", cv:"11.18", slug:"oito-window-performance", r:150,t:300,k:300, prev:"120/300/250",
    note:"Pass 1 ready-fable (low) -> **PASS 2 SAYS cocoder-questions**. The search space is now CLOSED - this is not an open hunt - but the success criterion is a *felt* speed, unverifiable without the named database.\n- **Form**: `frmRequestedItems.vb`, controller `ItemsToOrder.vb`.\n- **HEADLINE**: one open, or ANY filter change, fans out to **four concurrent tasks** each calling `GetRawData` - so **`EXEC nc_PORPerformanceBoost5` runs 4x per load**, `ProcessIncompleteProducts` 2x, `GetIncomingPOLookup` 2x. **All four tabs load though one is visible.**\n- **Ranked suspects**: (1) the 4x execution - fix is execute once, derive Summary from Detailed, no SQL change; (2) `CompanyStock`/`BranchStock` are correlated aggregate subqueries per row, repeated again in the WHERE; (3) dynamic SQL with literals, so a new plan per filter combination (explains why one item is still 5-7s); (4) nested `EXEC nc_GetListedItems` into table variables, no stats; (5) in-memory filtering after a full fetch; (6) `BuildSummaryModel` uses `List.Find` in a loop, O(n^2).\n- **Traps checked**: `ZQA_StockLocation_CurrentLocationCodes` NOT present; the ADODB 30s `Command` timeout NOT applicable (`NCRecordset` uses `SqlCommand`).\n- **THE CARD'S OWN STEER IS STALE**: 'load into objects' is already done (`ItemToOrderDetailed`) and the delivery-date N+1 is already batched (`ScheduledDeliveryDate_Batch`). Of the PO Enquiry precedent, only 'push filters into SQL' and 'load the visible tab' transfer.\n- `SendTimeInfo` instrumentation already exists in the form, so a timed run is cheap to produce." },

  { id:19150, title:"Bunny Performance - NCompass Today", cat:"questions", cv:"11.19", slug:"ncompass-today-performance-review", r:180,t:300,k:350, prev:"120/300/250",
    note:"Not a defect - an open review: profile every NCompass Today element, then migrate each into NCompassLib. **The card's own first step ('add level 6 logging and request a run against the example database') is a hand-off this loop cannot perform**, and the scope is at least two deliverables.\n- Estimate raised to 350k because it prices as reconnaissance across every dashboard element plus a library migration, not as one edit." },

  { id:19948, title:"Sales - Notes and Comms", cat:"questions", cv:"11.18", slug:"sales-notes-and-comms", r:300,t:240,k:400, prev:"300/240/380",
    note:"Three sentences requesting a whole comms-history subsystem - every email and SMS logged to customer notes, linked to an invoice, all in one place. **No storage model, no UI, no capture points, no backfill decision.** Needs-spec and over the project token threshold.\n- **NOT a sibling of 19949** despite same owner, version, iteration and `survey-project` tag - no link, no shared surface. Their only common trait is being under-specified." },

  { id:19949, title:"Product Prompts", cat:"questions", cv:"11.18", slug:"product-prompts-multi-area", r:180,t:120,k:300, prev:"180/120/280",
    note:"**Three unrelated asks on one card**, and only the first is small: (a) make prompt text selectable/copyable; (b) one prompt assigned to several areas - a data-model change needing an upgrade path for existing prompts; (c) replace the PO prompt panel with a per-line icon.\n- (b) and (c) need the raiser's decisions before any of it can be built. Splitting would let (a) ship now." },

  { id:4165, title:"Product Enquiry Filters / Channel Status Window", cat:"other-dev", cv:"11.19", slug:"channel-status-filters-proposal", r:60,t:0,k:180, prev:"300/240/350",
    note:"**Other-dev for a reason written on the card, not a judgement about difficulty.** Coding Notes: *'Initially, do not implement - design a proposal for this for review first.'* So the deliverable is a **design proposal** for a new channel-status model across Product Enquiry, a Crystal report and possibly a new window.\n- **And the spec round cannot produce it either**: the card's billing gate reports `specAllowed: false`. **Both halves are closed to this loop** - it must not build, and it may not specify.\n- Estimate changed from 300/240/350 (which priced an implementation the card does not ask for) to 60/0/180, which prices reading a proposal. The old figure would have misled anyone planning capacity." }
];

// per-item notes
for (const c of cards) {
  const p = dir + 'items/' + c.id + '.md';
  const header = '# ' + c.id + ' - ' + c.title + '\n\n## 2026-09-09 20:45 - TRIAGED (auto-triage batch from backlog-run step 3)\n' +
    '- **Category**: `cocoder-' + c.cat + '`\n' +
    '- **Coding Version**: ' + c.cv + '\n' +
    '- **Branch slug**: `' + c.slug + '`\n' +
    '- **Estimates written**: review ' + c.r + ' / test ' + c.t + ' / token load ' + c.k + 'k' +
    (c.prev !== 'none' ? '  (previous: ' + c.prev + ' - overwritten per the standing decision of 2026-08-26)' : '') + '\n\n' +
    c.note + '\n';
  fs.appendFileSync(p, (fs.existsSync(p) ? '\n' : '') + header);
}

// batch summary
const byCat = {};
for (const c of cards) (byCat[c.cat] = byCat[c.cat] || []).push(c);
let s = '# Triage batch - 2026-09-09 20:45 (auto-triage fired by backlog-run step 3)\n\n' +
  'Queue had been empty since 15:45; the user refilled it with 14 untriaged cards.\n' +
  'Pass 1: 1 agent, 97,698 tokens, 14 cards. Pass 2: 5 recons on the low-confidence cards, 274,847 tokens.\n' +
  '**All 14 routed `current-repo` and billing cleared on every one.**\n\n' +
  '## Counts\n\n| Category | Count | Cards |\n|---|---|---|\n';
for (const k of ['ready-opus','ready-fable','questions','other-dev']) {
  const l = byCat[k] || [];
  s += '| `cocoder-' + k + '` | ' + l.length + ' | ' + l.map(c => c.id).join(', ') + ' |\n';
}
s += '\n## One line each\n\n';
for (const k of ['ready-opus','ready-fable','questions','other-dev']) {
  s += '\n### ' + k + '\n\n';
  for (const c of (byCat[k] || [])) {
    s += '- **' + c.id + '** ' + c.title + ' - cv ' + c.cv + ', ' + c.r + '/' + c.t + '/' + c.k + 'k\n';
  }
}
s += '\n## Pass 2 changed five answers\n\n' +
  '- **20771** ready-fable -> **ready-opus**, 200k -> 60k. But found that skipping a row makes the product look DELETED from the feed unless also excluded from the unmatched sweep.\n' +
  '- **20568** ready-opus -> **ready-fable**. It IS in the repricing sweep, and today `0` means "no date filter" - so redefining it silently reprices every site set to 0. Needs a data migration.\n' +
  '- **19097** stayed opus but the TITLE IS WRONG: the screenshot is the Plan Route window, not the Two Week Planner.\n' +
  '- **19173** ready-fable -> **questions**. Search space closed (the proc runs 4x per load) but "faster" is unverifiable without the database.\n' +
  '- **19063** stayed fable, confidence low -> high, 150k -> 70k. Dialog and entry points both pinned; the unattended sweep path currently blocks a service with modal dialogs.\n\n' +
  '## The ordered cluster\n\n' +
  '**20766 -> 20767 -> 20768** is a genuine, ordered cluster: 20766 creates the shared feature control and 20768 has nowhere to live until it exists. 20767 is pre-authorised to fall back to the Product Info grid.\n' +
  '**20769 is NOT part of it** - same 19950 umbrella, but explicitly independent.\n' +
  '**19948 and 19949 are NOT siblings** - no link, no shared surface; they merely share an owner and an under-specified description.\n';
fs.writeFileSync(dir + 'batches/triage-20260909-autotriage.md', s);

console.log('wrote ' + cards.length + ' item notes and the batch summary');
