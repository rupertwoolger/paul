---
name: webui-phone-width-rule
description: WebUI width rule - every page works in a browser at any width; phone layout by default unless the card says otherwise; query when a phone layout is hard or conflicts
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-09T16:22:12.848Z
---

Every WebUI page works in a browser and the NCompass window at any width. If the card does not say otherwise, build it to work in Anywhere on a phone (360px touch: scrollShadows containers, sticky first column only with a row header, edge to edge at 599px, 40px taps). If a phone layout looks hard or conflicts with the card's layout spec, raise a query explaining why before building - the answer may be "scrolls sideways on a phone". Desktop-only = the card says so, or the route already has `requireHost('desktop')` in canMatch (Competitor Pricing, Rupert 9 Dec); a new desktop-only page adds that guard and uses a min-width container with overflow-x:auto. (The repo-notes line for the guard was refused at push on 9 Dec - not yet on releases/1123.) Always: no overlap/clipping, wrapping text, no matTooltip. In copilot-instructions on releases/1123 (41453dca20), the agent brief and the rules-check brief.

**Why:** Rupert, 9 Dec 2026 - Neil kept failing WebUI cards on narrow displays (25482, seven rounds). Neil then clarified the aim is "not look crappy when the window is resized narrow" for desktop pages and "work well on a narrow touchscreen" for Anywhere; Rupert set the default and the query step. Sticky first column only when there is a row header (Rupert).

**How to apply:** every WebUI spec I write states its surface (Anywhere/phone or desktop only); builders state the tier in RULES-CHECK READY with narrow-width screenshots; I refuse WebUI work with none, and treat an unasked desktop-only build as a finding. See [[rules-check-before-push]].
