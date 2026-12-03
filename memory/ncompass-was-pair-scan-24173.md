---
name: ncompass-was-pair-scan-24173
description: "WAS Goods In pair scanning card 24173 (EAN + serial, Print label, serial for stock number) - Ben approved the two-chip sheet 16 Nov 2026; queued cocoder-ready-fable, held by Neil's Spec Review task 24174"
metadata:
  node_type: memory
  type: project
  originSessionId: a4c79193-7f88-4904-963f-2181633cd672
  modified: 2026-11-16T14:50:12.876Z
---

PBI 24173 (Area WAS, Owner Rupert) specifies four things:
- pair scanning in Goods In, behind an NCompass Yes/No setting;
- GS1 product + serial in one barcode;
- a Print label option for a single unit;
- a serial number accepted wherever WAS asks for a stock number.

The proposal page is https://claude.ai/artifact/E9EH8g7W5y6Foty3c7QPLK. Card image tooling is in `~\.claude\ncompass-backlog\mockups\24173\`: `page.html`, then `shoot.mjs`, then the upload scripts, then `ac.template.md`.

**Decided 16 Nov 2026:** Ben chose the "two chips" layout. The sheet is EAN and Serial chips along the bottom with no instruction text, and the purchase-order list stays visible behind it. Card mock-ups 3-16 are `mockup-24173-b-fig-NN.png`. Ben has approved the spec.

**State:** tagged `CopilotAuto` + `cocoder-ready-fable`. Estimates are review 300, test 480, tokens 2500k. Coding Version is empty, so the run writes the placeholder.

**Why:** Rupert wants Neil to add technical notes and specify "multi-scan support" in AC section 12 before the build.

**How to apply:**
- Spec Review task 24174 (Neil, Ready to Start) keeps the card out of the saved queue query until he marks it Done. Then the backlog run builds it from AC plus Neil's Coding Notes.
- Don't tell anyone it's waiting on anything other than Neil.
- The work crosses three repos: WAS (`ncompass.was2`), `ncompass.api` and NCompass. See [[ncm-was-route-to-ncompass-session]] and [[ncompass-sibling-repos]].
