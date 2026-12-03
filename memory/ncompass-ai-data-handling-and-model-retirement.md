---
name: ncompass-ai-data-handling-and-model-retirement
description: "GEL AI data-protection reply (2026-10-12), Bug 22369 (OpenAI calls with no key), OpenAI retiring gpt-3.5-turbo/gpt-4-turbo/fine-tunes on 2026-10-23 and Assistants API gone 2026-08-26"
metadata:
  node_type: memory
  type: project
  originSessionId: 01add0ee-9b33-4fb9-94b9-53c224fa1180
  modified: 2026-10-12T11:28:12.979Z
---

On 2026-10-12, Rupert asked for a reply to GEL's AI data-protection questionnaire. The draft went through three revisions in chat. GEL has **no AI features enabled**. Next steps, both pending Rupert:
- Rupert approves the draft, then it becomes a KB page in book 26 (Security & Data Protection) or book 39 (Module Setup), without the GEL-specific lines.
- The reply is sent only after Bug 22369 is fixed.

Facts established from code (all NCava calls go to the hard-coded api.openai.com):
- Service job summaries send `Customer.Description` and every entry's full text. There is no redaction.
- Supplier Invoice Assistant = Azure Document Intelligence `ncompassinvai`, in UK South. Training samples are in storage account `invoiceaitraining`, in **West Europe**. The Azure subscription is "NCompass".
- An OpenAI key is in a source comment (NCava.vb ~1434) and an Azure key in SupplierInvoiceAuto.vb ~21. Rotation is recommended; no card has been raised for it yet.

**Bug 22369:** three paths call OpenAI with a blank key, which sends job text even though the request is refused:
- Service Enquiry "Tag and Assign using AI..."
- the `%SJAIINVOICESUMMARY%` template tag
- frmAIHelper on load

**OpenAI retirements** (from OpenAI's deprecations page, checked 2026-10-12):
- `gpt-3.5-turbo` (the `NCava_Settings.Model` default used by most features), `gpt-4-turbo` (AssignTags) and fine-tuned gpt-3.5 models shut down **2026-10-23**.
- The Assistants API (the NCompass Assistant, help documents and vector stores) shut down **2026-08-26**.
- Creating fine-tuning jobs is being withdrawn; it ends for everyone on 2027-01-06.
- gpt-4o-mini and text-embedding-3-small have no text-model retirement notice.

**Why it matters:** every AI site loses most AI features on 2026-10-23 unless a build with new model names is deployed. The GEL reply's model table and its department-tuning and Assistant lines also need revising.

**Cards raised 2026-10-12:**
- **Bug 22371** (P1, CV 11.18): move to gpt-4o-mini. It also adds a default-model setting, stops using fine-tuned department models, nulls retired `NCAVA_Prompt.ModelName` values and hides the NCompass Assistant.
- **PBI 22372** (P2): review and migrate to gpt-6-luna later.

Rupert chose gpt-4o-mini for now. The GEL reply was rewritten to match: gpt-4o-mini throughout, no Assistant row, department suggestions not tuned on customer data.

**22371 vs 20661:**
- 22371 must base on and target `releases/1118`, independent of 20661, which may ship later. Rupert's call, 2026-10-12.
- 20661 covers none of 22371's scope; everything 22371 changes is already on 1118.
- 22371's card lists where to avoid 20661's insert points: the clsSchemaUpdate/clsSettings AI block ends, the NCava_Settings fields, and RequestCompletion's retry lines.
- The blank-key guard for 20661's `PostJsonAsync` is now a spec requirement on 20661, under "No AI key, no request" in its Description (added 2026-10-12). It is not coded yet.

**How to apply:** read 22371 and 22372 before touching NCava. `UsesCompletionTokenParameters` only recognises gpt-5 and o-series names, so a gpt-6 model gets max_tokens and temperature and will likely be rejected.
