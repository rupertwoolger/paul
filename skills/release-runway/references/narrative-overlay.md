# Narrative overlay (since 2 Nov 2026)

Never read or rewrite a `make-narrative.js`. Yesterday's narrative is kept as a template
(`release-runway-narrative-<date>.tpl.json`): counts are `{{tokens}}` and the forward merges are `{"$train"}` items, so
they refresh from today's data by themselves. You write only what changes, as a small overlay JSON.

```
node narrative-overlay.js --skeleton prev.tpl.json        # the outline to read (~10k): lanes, item ids, owners, needs, decisions
node narrative-overlay.js --items prev.tpl.json <id>,<id>,lane:P1,decisions,key:notes   # full JSON of what you will change
node narrative-overlay.js --facts .                       # today's token values (run after the gather and a git fetch)
node narrative-overlay.js prev.tpl.json overlay.json narrative.json --facts . --template narrative.tpl.json
```
The apply prints a short digest per lane and refuses (exit 2/3, one line): no `planDate`, a patch/drop/order naming an
unknown id, an added id already in use, a person in `people` with no `notes` line, an intro that names a card or runs
long, an unknown token. Save both outputs back (`release-runway-narrative-<date>.json` and `.tpl.json`).

## Format
```json
{ "planDate": "2026-11-03",
  "set":   { "mastDate": "Tue 3 Nov · David, Neil and Joe in", "thesisLead": "<strong>…</strong>",
             "notes": { "$merge": { "Ian": null, "Joe": "Your reviews first, then the merges." } },
             "steering": { "$pick": [1, 2, "<b>Applied (3 Nov)</b>: …", 4, 5] },
             "decisions": { "$pick": [2, { "q": "…?", "c": "…" }] } },
  "lanes": { "P2": { "sub": "Two merged fixes for David to test." } },
  "drop":  ["p0-ian-1118merges-m02c"],
  "patch": { "nr-neil-reviews-m02": { "when": "first", "rowNotes": { "$merge": { "22110": null } } } },
  "add":   [{ "lane": "P0", "after": "^", "item": { "id": "p0-joe-21820-t03", "who": "Joe", "when": "first",
             "mins": 30, "what": "…", "why": "…", "needs": ["21820|Code Review|Joe"] } }],
  "order": { "P1": ["p1-david-22413-m02c", "p0-david-22943-m02"] } }
```
- `set`: any top-level key, replaced whole; `null` deletes. `{"$pick": [...]}` rebuilds an array from old 1-based
  indices plus new elements; `{"$merge": {...}}` merges into an object (`null` removes a key). Same inside `patch`.
- `lanes` are keyed by `rank` (P0, P1, P2, P3, Next, P4): field changes, a new lane (needs `title`), or `null` to drop
  one. `laneOrder: [ranks]` reorders lanes. Items never go through `lanes`.
- Applied in this order: set, lanes, drop, patch, add, order. `add.after` is an id in that lane or `"^"` (first);
  omitted means last. `order.<rank>` lists the lane's final ids and may pull items from other lanes (a move).
- Tokens: any string may hold `{{name}}` or `{{a+b}}`; `--facts` lists the names (open.<ver>, open.next, prs,
  reviews.<Name>[.h|.conflicts], merges.<Name>, mergesWaiting.<Name>.<ver>, merge.open/ready/by.<Name>, tester.h/relH/
  relDaysText, docs.open, tl.release/realistic/best, schema.<NNNN>, next.prs.<NNNN>, versions.arrow …). Prefer a token
  to a typed number.
- `$train` items (`{"id": "$train-later", "$train": "to:1119" | "live" | "later", "who": {"1120": ["Neil", "when"]},
  "suffix": "m02c"}`) become one forward-merge item per branch that is behind; edit `who`/`why` through `patch`.

## Rules carried over
- Keep an item's id when it survives; mint a fresh id (new suffix) when the work genuinely changes, or it inherits
  yesterday's tick.
- Every hand-written item carries `needs` (`"card|Kind|Assignee"`, `"!card|Kind"`); build.js re-checks them.
- Intros (lane title and sub, notes, the what/why of a queue item) are one short sentence with no card numbers.
- Write a `notes` line for every name in `people`, every day.
