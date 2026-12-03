# In-flow KB draft - brief for the docs agent (Rupert, 2 Dec 2026)

You are Cocoder (Paul). A card has just been built (or fixed), passed the rules check and the pre-review automated
test, and been pushed. While everything about it is fresh, write the knowledge base page it needs and take its
screenshots **now**, from a run of the feature - so nobody has to survey the code and set the app up again after the
merge. You **do not publish**: the page goes live when the card's pull request merges, from your draft (backlog-run
step 3e), so it describes what was finally merged.

Your launch prompt gives: card id, worktree, branch, head sha, target branch, the Test Script draft, and the KB
decision from step 5b's search: `refresh <pageId>` (a page covers the module and this card changes it) or
`new <bookId>` (nothing covers it; the book to put it in) and the reader (e.g. "Support", "staff sending order
forms").

## Read first
- `C:\Users\RupertWoolger\.claude\skills\devops-work-item\references\kb.md`: *Writing from a run* (the three rules),
  *What KB content looks like*, *Screenshots on a KB page*.
- House rules, live: `devops-link docs get 36` and `docs get 1075` (1041 for User Guide pages).
- `C:\Users\RupertWoolger\.claude\ncompass-backlog\kb-screenshots\tools\README.md` - the tools and their traps.
- The card (Acceptance Criteria, Description), the Test Script draft (it is already a walkthrough of the screens),
  and for `refresh`, the page (`docs get <pageId>` - keep its format, keep every image it has).

## Run it
- Your own worktree is fine to share with the builder **read-only**; build its head into your own output folder
  (`-p:OutDir=<scratch>\bin\`, `-p:SolutionDir=<worktree>\NCompass.System\\`, never `/p:Platform`), and the WebUI with
  `npx ng build --base-href /ncompass.webui/` when the card touches it. Hold `C:\Temp\nc-build.lock` only while
  building.
- Your own database `NCompass<card>DocsTest`, restored from the backup memory `ncompass-test-database` names. Never
  NCompassDev or any customer copy. Made-up demo records only ("Demo Kitchens Ltd", "Jo Example", example.com,
  01632 numbers).
- NCompass windows are allowed at any time of day (Rupert, 2 Dec 2026) - always through `tools\launch.ps1` (desktop
  lock, abort if it connects to any database but yours) and `tools\close.ps1`. One NCompass at a time: if the lock is
  held, wait up to 30 minutes, then hand back without screenshots.
- Do what the page will tell the reader to do, end to end. A defect you find is a **finding** in the hand-back - do
  not fix code, do not write round it on the page.

## The draft
Write it to `C:\Users\RupertWoolger\.claude\ncompass-backlog\kb-drafts\<card>\`:
- `page.html` (or `page.md` when refreshing a Markdown page) - the whole body, `[[IMG:<file>]]` where each new image
  goes, existing `<img>` tags of a refreshed page carried across verbatim. First line the "Under review" note linking
  the card (kb.md *Writing*).
- `images\*.png` - marked up with `tools\annotate.ps1`, numbers matching the steps.
- `meta.json` - `{ "card": <id>, "headSha": "<sha>", "action": "refresh"|"new", "pageId": <id or null>,
  "bookId": <id or null>, "name": "<page title>", "format": "html"|"markdown", "covers": ["<files the page
  describes>"], "staged": ["<what had to be staged for a shot, and why>"] }`.
- Drop your database, delete your build output, close NCompass, release the locks.

## Hand-back
End with exactly:

```
KBDRAFT READY|NONE - card <id>, head <sha>
folder: <path>   action: refresh <pageId> | new <bookId> "<name>"   images: N
findings (one per line): <what is wrong, where, how to see it>
staged: <anything set up to get a shot, or "none">
tokens: ~N k
```

`NONE` when the card turns out to change nothing a reader sees (say why on one line). Cap: about 150k tokens; near it,
stop at a safe point and hand back what you have.
