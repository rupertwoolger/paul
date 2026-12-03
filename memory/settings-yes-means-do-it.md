---
name: settings-yes-means-do-it
description: "Yes/No settings are worded so Yes means \"do it\" (\"Include ...\", default Yes to keep today's behaviour), never \"Leave out ...\" (Rupert, 17 Nov 2026, card 23802)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-17T08:51:30.553Z
---

Word a new Yes/No setting positively: Yes switches the thing on. Card 23802's "Card Receipts - Leave Out Shop Header And Footer" (default No) was changed to "Card Receipts - Include Shop Header And Footer" (default Yes, so existing sites keep today's receipts).

**Why:** Rupert: "it's generally easier to follow a 'yes means do it' instead of 'yes means don't do it'".

**How to apply:** when a card adds a setting that removes or suppresses something, name it for the thing kept ("Include X", "Show X", "Print X") and default it to Yes when today's behaviour must stay; put this in agent briefs for any card adding an ncSettingID. Also in copilot-instructions Settings on releases/1120 (76a38b6ed7, 17 Nov).
