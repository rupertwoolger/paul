---
name: webui-phone-width-rule
description: Every WebUI/Anywhere change must work at 360px touch-only; builders prove it with phone-width screenshots and I refuse WebUI work without them
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-09T14:58:55.497Z
---

Every WebUI page must work on a phone (360px, touch only): own scroll container with scrollShadows for wide tables (sticky first column only when the table has a row header), edge to edge at 599px, wrapping text (&ngsp; between inline elements), no hover-only info or matTooltip, 40px tap targets. In copilot-instructions on releases/1123 (e9dfec37e9) and the agent brief; the rules-check brief lists it as a finding.

**Why:** Rupert, 9 Dec 2026 - "a common issue that Neil is failing Anywhere/WebUI tickets on is that you are not considering they will be used on narrow (mobile) displays". 25482 went seven rounds on it in two days. Rupert corrected my draft: the sticky first column applies only when there is a row header.

**How to apply:** in every WebUI builder brief require the narrow-screen check (360/412px, hasTouch, no horizontal page scroll, swipe each scroller) and phone screenshots on the Code Review task; in my rules check, refuse a WebUI change that has none. See [[rules-check-before-push]].
