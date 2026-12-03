---
name: ado-markdown-raw-lt-truncates
description: "Azure DevOps markdown fields silently drop everything from a raw '<' to the end; devops-link escapes it, other writers (Test Tools, REST scripts) must too"
metadata:
  node_type: memory
  type: reference
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-27T16:49:18.639Z
---

An Azure DevOps markdown field cuts off everything from a raw `<` to the end of the field, with no error. On 27 Nov 2026 David's round 2 Test Results on 24892 lost its whole table after the text "term is <36". Test Tools fixed this in PR 4060 (task 24909). Earlier rounds can still be recovered from the `test-results-rN.json` file attached to each round.

- devops-link already escapes `<` on every markdown write (`escapeAngleBracketsForMarkdown`, shared by `update` and notes `apply`), so its writes are safe.
- Anything else that writes a markdown field must write `&lt;` / `&gt;` itself: REST PATCH scripts, Test Tools, and hand-built JSON patches.

- **A raw `&` followed by an entity name is decoded too (1 Dec 2026, card 23509):** a query string like `...myshopify.com&timestamp=...` was stored as `...myshopify.com×tamp=...` (`&times` became the multiplication sign), so the tester would have signed the wrong string. Put URLs and query strings in a code block or backticks, and read the field back with paul-questions-tools.ps1 get-script after writing.

Related: [[devops-fields-markdown]], [[driving-test-tools-ui-from-scripts]].
