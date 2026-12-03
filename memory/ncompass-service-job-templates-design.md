---
name: ncompass-service-job-templates-design
description: "Service job templates + guided booking flow + charge price table design (v6 2026-11-02: web, workshop, old settings retired at upgrade) - artifact URL, decisions, source file location; no card or code yet"
metadata:
  node_type: memory
  type: project
  originSessionId: 1507c454-b3bc-4d0f-9f64-d875f01102ec
  modified: 2026-11-02T13:54:06.213Z
---

Design artifact: https://claude.ai/artifact/GTD76MiAuuEwuDow75UUvP (v3, 2026-10-31).
Editable source: C:\Users\RupertWoolger\.claude\ncompass-backlog\mockups\service-job-templates\service-job-templates.html. The session scratchpad copy was lost; publish from this file with `url`.

Settled decisions (do not re-ask):
- **Booking flow:** fixed steps What is it? -> What's wrong? -> What make?, then optional extra questions per appliance type.
  - Extra questions use the Survey engine (ServiceJobTemplate.BookingSurveyCode).
  - Answers are saved as a SurveyReply, shown on Service Job Details AND written into the first job entry.
- **Fault:** one fault type plus free-text comments.
  - Fault types are RepairPreset IsFault rows that have a template filter (new RepairPreset.ServiceJobTemplateCode). ONLY template-filtered presets count; others stay in the Job Details fault box.
  - The job stores the type in the new RepairJob.FaultPresetCode.
  - If an appliance type has no fault types, the list is not asked and the fault is free text only.
- **Fault type overrides** engineer skill (added to the product's skills), work category, visit length and POINTS. These are four more optional RepairPreset columns: 5 new RepairPreset columns in total.
- **Templates:** a template is a product (ServiceJobTemplate table). A brand is a child template, e.g. "Washing machine - Miele" under "Washing machine".
- **Prices:** ServiceCalloutPrice is template x fault type x customer category x branch, the last three each "or any", with valid dates and an inc-VAT charge.
- **Lookup order:** template (brand then generic parent) > fault type > category > branch. Brand beats a generic fault price; category beats branch.
- **Precedence:** a Service Profile callout preset WINS over the price table.
- **Changing the fault type after booking:** offer to re-price if the callout is uninvoiced and the new price differs. New skill, visit length and points apply only to field calls booked afterwards.
- **Real model found:** the job moves to the real item, ReportedSICode keeps the template, and the callout is not re-priced.
- **Quick Create:** the callout is priced from the template matching the department + brand (else the department's generic template).
- **Existing Service Work items:** left as the General service work template, no migration.

Risk: NCM UpdateProduct_ForServiceJob can rename the shared product (-1 today). A possible separate bug, not yet raised.

**Why:** Rupert asked for an artifact only, no card or code yet.
**How to apply:** when this becomes a card, write the spec from the artifact's decisions, reserve schema steps on the schema branch first, and run a parity inventory of frmRepairJobDetails' item/fault behaviour before coding.

## Website extension (2026-10-31)
- Jordan's Magento site runs the same flow live: new WebSync calls `Get_ServiceJobTemplates` and `Get_ServiceJobCalloutPrices`; the changed `Get_ShippingServiceAvailability` (on NCompassApps.asmx) gains `ServiceFaultPresetCode`. The site sends the template's ListedItemCode with RequiresService=True.
- Checkout: one callout line plus a `service_job_data` XML order extension attribute; the visit slot goes in `shipping_selected_option`. The Sync Tool adds one call, `OrderServiceJob_Set`, writing to the new `WebOrderServiceJob` table. The import sweep then creates the job, callout entry, field call, invoice and payment instead of a sale order.
- Rupert, 2026-10-31: the delivery must include a **Postman collection** (a request per call, with an environment and example replies) and **brief KB pages with diagrams** in the Web API book (book 1254). Jordan is technical but wants it short and diagram-led.
- Rupert asked for a Fable review of the website design, with issues resolved, before it is presented to him.
- Fable review done 2026-10-31 (v4): 15 findings, all applied. Key outcomes:
  - The Sync Tool passes `ledger_payment` as IsLedger for service orders and checks the account number against the signed-in web account; guests cannot pay by Ledger.
  - Failed checks go to 52 with WebOrder.ImportFailureReason, not 42.
  - The callout product must be shippable; job customer = delivery site, Charge To = billing customer.
  - VAT comes from the Service default rate; a line below today's price (tolerance setting, default 0) goes to 52.
  - No engineer means an unscheduled call; AM/PM comes from AvailabilityList.Availability.
  - CompleteOrder3 is called before the Magento write-back.
  - Open: refunds/cancellation of web callouts, mixed baskets, tolerance default, which invoice is the tax invoice for VAT-override trade customers.

## Workshop jobs (2026-10-31, v5, Fable-reviewed)
- A "Visit or workshop?" step comes straight after "What is it?" (skipped if only one is allowed). Template flags OffersVisit/OffersWorkshop (brands inherit); fault type RepairPreset.AllowedJobType narrows them.
- ServiceChargePrice (renamed from ServiceCalloutPrice) has a required JobType: Visit (callout) | Workshop (examination fee).
- Shared enum ncServiceJobType (Visit = 1, Workshop = 2) replaces the private JobDefaultStatusType enums.
- RepairJob.BookedJobType is NULL unless set by the flow, the Confirm buttons or the web import.
- ServiceProfile gains an optional examination-fee preset. For workshop jobs: exam preset > callout preset > price table.
- Entry text comes from two TEXT settings (no RepairPreset setting type exists).
- Web workshop: Get_ServiceJobPrices (renamed) takes JobType + BranchCode; Get_ServiceJobTemplates returns WorkshopBranches.
  - The order uses a click_collect_<branch> shipping method, which arrives as order type -2 = "Account" in NCompass, so the import ignores the order type.
  - The import creates the job at the drop-off branch with a new status setting and no field call. Condition notes and the label are done at drop-off.
  - Magento shows the order as shipped once it is invoiced.

## Old default-charge settings retired at upgrade (2026-11-02, v6, Fable-reviewed)
- Rupert asked to migrate and deprecate the existing callout settings at upgrade.
- The settings: 46/47 NCompassServe_DefaultJobEntryDesc/Charge; 59/60 Serve_AlternativeExamFee/ExamFeeDesc, which drive cmdAlternative; 58 OfferAlternativeExamFee, which is dead.
  - The only readers are in frmRepairJobDetails (SaveJob, cmdAlternative, init).
  - None of them has an AddSettingToGCE line.
- They become General service work's Visit and Workshop "any" rows.
  - Workshop takes 59/60 only when 60 is set to anything but "< None >"; otherwise it takes 46/47.
  - Values are copied exactly: an unset or non-numeric charge becomes £0.00, an unset text becomes "<New Entry>".
- General service work is now the last rung of the lookup for every template and for real items. Its any rows can never be removed, so a chargeable job always gets a first charge.
- ServiceChargePrice has a required EntryText column. It replaces the two text settings proposed in v5, and the web import uses the matched row's text.
- ConfigSetting has no Expired column, so the settings are **deleted**, the house precedent:
  - the instance rows, then the setting rows;
  - live Level 2/3 overrides are first written to NCompassLog;
  - the Support query filters Deleted = 0;
  - the enum members stay as comments.
- Still to confirm: the Workshop price on sites with the Alternative button (proposed: the alternative fee), and whether to turn workstation overrides into branch prices automatically (proposed: by hand).

## Split-out card 23417: engineer skills for departments and manufacturers (2026-11-02)
- PBI 23417 is assigned to Joe Fisk (jfisk@), with Owner Rupert, linked Related to 23400. 23400 builds on it.
- Spec Review task 23418 is on Joe, in Ready to Start.
- The spec in Acceptance Criteria:
  - ItemInGroup gains nullable DepartmentCode and ManfCode; ListedItemCode is NULL on those rows; engineer-skill groups only.
  - A view, ZQA_ListedItem_EffectiveSkills, unions the product's own rows, a recursive department ancestry on Departments.ParentCode, and the manufacturer's rows.
  - Every skills reader switches to it: FieldCalls Skills_SkillsForListedItem/s and SurveyPipeline RequiredSkill.
- Six mock-ups, in ncompass-backlog\mockups\23417 (boards.js on the 22110 kit; attach.ps1):
  - an Engineer Skills tab on Departments Management;
  - an Engineer Skills tab on Manufacturers & Suppliers;
  - a read-only inherited box on product Group Maintenance (before and after);
  - an "Also set for" list on Item Groups admin (before and after).
- **Revised 2 Nov (Rupert): "Skills", not just "Engineer Skills"**, plus a Show: filter. The card and task 23418 were renamed "Skills for departments and manufacturers".
  - **Code fact:** a skill is `ItemGroup.EngineerSkill = 1` for service AND delivery. The Applies To flags (NULL = 1) narrow it. In Skills_SkillsMatch, a skill with neither flag counts for both. Non-skill groups are used only by shipping-option ItemGroup rules (FieldCalls 4901, IncludeItemGroups) and by swap groups, flags and reports.
  - **The view:** product rows for any group; department and manufacturer rows only for skill groups. Its recursive CTE on Departments.ParentCode mirrors DepartmentAncestry. VB code that resolves inherited skills must use `DepartmentAncestry.AncestorsAndSelf` (Libraries/NCompassLib/DepartmentAncestry.vb, #20069, on origin/releases/1119 since 26 Oct). An earlier "doesn't exist" claim came from a stale local branch, 159 commits behind; always check origin.
  - The ItemInGroup CREATE TABLE and the QAItemInGroup view definition are in no source file on origin either, as they come from the base database. The spec keeps them as build checks.
  - **Show: options:** All groups (Item Groups admin only), All skills, Service skills = not delivery-only, Delivery skills = not service-only.
  - **Renames:** the "Engineer Skill" tick becomes "Skill", and the menu description becomes "Item Groups And Skills...".
  - Mock-ups 1, 2, 3b and 4b were redrawn and swapped by name.
- Still pending for the 23400 rework (Rupert, 2 Nov): profile-based pricing, the template-matching rule plus RepairJob.ServiceJobTemplateCode, departments as appliance types with template products created on demand, merged skills (now 23417), the "Not sure" fault option, and work category settled by the profile.

## Design moved onto card 23400 + Postman contract (2026-11-02)
- **The card is now the master copy.**
  - Its Acceptance Criteria hold the full design converted to markdown, with 14 inline PNG diagrams and mock-ups, plus section 11a, the fixed API contract.
  - The artifact is a frozen copy, and its footer says so.
  - Working folder: ncompass-backlog\mockups\23400:
    - capture.mjs and to-markdown.js turn the page into images, markdown and a PDF through headless Edge on port 9333;
    - attach.ps1 replaces attachments by name;
    - jordan-summary.html is the one-page summary for the website team (PNG and PDF on the card).
- **The Postman collection and environment are attached** for Jordan and Jan to build the website before the API exists.
  - They are generated, with contract.md (section 11a), by postman\gen-postman.js. It validates every sample against its type registry.
  - **A contract change means editing the generator, regenerating, re-attaching and telling the website team.**
- Contract facts:
  - SOAP 1.1 only; web.config has no protocol override.
  - The new calls are on WebSync.asmx. Get_ShippingServiceAvailability stays on NCompassApps.asmx and gains ServiceFaultPresetCode as its last, optional parameter.
  - The token comes from Authenticate.asmx Authenticate_GetToken (EncodedToken).
  - service_job_data is the XmlSerializer form of `ServiceJobData`, the same object OrderServiceJob_Set takes, matching how the Sync Tool deserialises shipping_selected_option.
  - Availability codes: 5 AM, 6 PM, 7 all day. Date numbers count days since 1 January 1900.

## All open points settled + card raised (2026-11-02, v7)
- **Implementation card: PBI 23400.**
  - Owner and Assigned To are Rupert; it is in New; Billing reads No charge; no Coding Version (it bases on the schema branch); no tags (Rupert queues it).
  - The Description has the summary and scope by repo; the Acceptance Criteria hold the build spec.
  - No Spec Review task was raised, because Rupert settled the spec live in session.
- Rupert's decisions, 2 Nov:
  - the Workshop row takes the alternative fee;
  - overrides are logged and set up by hand, with a Support callout in the Internal Release Notes;
  - web cancellation and refunds are done by hand;
  - a workshop item never brought in is the branch's decision;
  - no mixed baskets;
  - **no price check at import** (charge what Magento took, no tolerance setting);
  - for a trade customer with a VAT override, the NCompass invoice is the tax invoice.

## Reworked design on card 23400 (2026-11-02 afternoon), superseding the template design above
- **Pricing is in Service Profiles.**
  - Charges tab: ordered rows, first match wins. Search order: the profile's rows, its "(any)" row, the Default profile's rows, the Default "(any)" row.
  - Multi-select departments and brands are saved as one row per combination, grouped by PriceGroupCode.
  - Not offered rows, Points and entry text live on the rows. Move Up/Down is allowed.
  - **Default profile = the EXISTING ServiceProfile -1** (step 3738).
  - Category default profile: the `DefaultForCustomerCategory` tick.
- **Surcharges tab:** postcode prefixes, longest match wins on postcode boundaries, visits only, on the site (job customer) postcode. The profile's own surcharges are checked first, then the Default profile's.
  - The engineer-coverage PostcodeAreas tree is NOT reused: it would change coverage, and `nc_GetAreasForPostcode` uses a global `##` temp table.
- **Appliance types = departments; brands = ManfSupp,** each with ServiceBookable and booking settings.
  - Service products are created on demand (`ServiceTemplateProduct` table).
  - Real products price as their nearest ticked parent department, via DepartmentAncestry.
  - `Departments.AssociatedServiceProductCode` is a sale add-on (frmInvoice). Never reuse it.
- **Fault types:** RepairPreset.OfferInServiceBooking, plus the existing AppliesTo filters. "Not sure" = -999.
- **Skills come from card 23417.**
- **Desk "Not offered" override:** needs a new ncFunctionCode. The override prices from the next match.
- **Upgrade:**
  - the Default profile's "(any)" rows come from settings 46/47/59/60;
  - each profile's callout preset becomes its own "(any)" rows;
  - the settings are then deleted.
- **Contract (section 11 of the AC):**
  - Get_ServiceJobTemplates returns ApplianceTypes and Brands;
  - Get_ServiceJobPrices takes DepartmentCode and CustomerPostcode, and returns a ServiceProfileCode;
  - each price carries ManfCode, ListedItemCode, Surcharge, Points, and a Source of Profile, DefaultProfile or NotOffered;
  - availability gains ServicePoints;
  - ServiceJobData carries DepartmentCode, ManfCode, QuotedSurchargeIncVAT and QuotedServiceProfileCode.
- **Sources:**
  - mockups\23400-v2 holds the boards (body.html, shoot.mjs), ac-head.md and ac-tail.md, and attach2.ps1.
  - The contract is generated by 23400\postman\gen-postman.js.

## Fable review applied + phase-1 cut (2026-11-02, later; origin/releases/1119 @ c2f453a)
- **Survey (extra questions) is PHASE 2.** Removed from the flow, contract, ServiceJobData and Departments.
- **ExtraNotes** (website only, <= 2000 chars) becomes its own job entry, "Notes from customer: ...":
  - saved via AddUpdateRepairJobEntry (GeneralClasses 3447: ADO recordset fields, FullText whole, ShortText cut at 196);
  - stored verbatim (no CleanString; read with NNText AllowReturnOfQuotes).
- **Profile resolution:** own profile -> NEW category-default tick -> today's GetCustomer_ServiceProfile rule (lowest Code for the category) -> -1. A second tick per category is refused. Nothing changes at upgrade.
- **Settings retirement** is a guarded EnsureGCE sweep: it deletes 46/47/58/59/60 only once the Default Visit (any) row exists. Old clients can still start (DatabaseMigration.vb 457-460) and re-create the settings.
- **Default rows** come from profile -1's own preset if set, else the settings.
- **Ranking:** more named dimensions first, then dept > brand > fault > branch; a new row goes below rows of equal rank.
- **Contract additions:**
  - QuotedBranchCode (the import prices on it and uses it as OverrideBranchCode), QuotedSurchargeText, QuotedPostcode;
  - the availability parameters are Long?/Decimal?;
  - the 404 example says "does not exist" (400 = exists but not bookable).
- **Not done:** no re-review by Fable after these fixes.
