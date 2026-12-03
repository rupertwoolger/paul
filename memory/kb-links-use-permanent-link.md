---
name: kb-links-use-permanent-link
description: "Link KB pages from DevOps cards and tasks as https://kb.findesolutions.com/link/<page id>, never a /books/<slug>/page/<slug> URL built from a guessed book slug (21648 gave Rupert a 404, 20 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-20T15:19:26.443Z
---

Whenever a card, task, comment or artifact links to a KB (BookStack) page, use the permanent form `https://kb.findesolutions.com/link/<page id>`. Use a `/books/.../page/...` URL only if it is copied verbatim from the API's `url` field.

**Why:** docs-review task 21648 linked `/books/reports/page/current-stock-additional-reports`. Page 982 actually lives in book 302, whose slug is not "reports", so Rupert got "page not found". A later comment had the right `/link/982` link, but the Description is what people click. The permanent link also survives page and book renames.

**How to apply:**
- Use `/link/<id>` in every docs-review task, Coding Notes entry and KB hand-back.
- When fixing a Description that is HTML, rebuild from the raw HTML field, not from `devops-link get`'s text view. The text view drops `href`s, and on 21648 the first rewrite silently lost the link.

Related: [[devops-fields-markdown]].
