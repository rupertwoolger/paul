# Knowledge base (BookStack)

Full mechanics for KB reads and writes. The safety rules are restated in SKILL.md; this file is
loaded when a stage actually searches, updates or creates a page, raises a documentation card, or
actions one.

The `docs` subcommands front the BookStack knowledge base — the product documentation support and
implementation staff work from. Same rule as the work items: the CLI is the only way to touch it.
`/wi-done` offers a KB check at the end of a batch that includes a Product Backlog Item, and
nothing is written until the user has said yes.

A delivered PBI ends in one of three places, and only the first writes to the KB:

| What the search found | What happens |
|---|---|
| A page covering the module, still accurate | Nothing to write — record `task update-kb <id> --state Removed` naming the page |
| A page covering the module, made wrong by this card | Refresh it — the rest of this file — then `task docs-review <id> --state "Ready to Start"` and `task update-kb <id> --state Done` |
| No page for the module | Raise a `kb-documentation` card — *When nothing documents the module* |
| A page, but only a customer copy (`excluded` non-zero) | Report it and stop; those are never targets |

**Whatever the outcome, it is recorded on the card** as an `Update KB` task — see
[tasks.md](tasks.md). The decision used to live only in the runner's local state, and on
2026-09-24 only 1 of 28 delivered pull requests mentioned the knowledge base at all.

## Finding the right page

- Search two or three phrasings — the card's feature name is often not the page's name. Try the
  module name and what a support person would call the feature.
- Prefer updating an existing page over creating a near-duplicate. A book for the module usually
  already exists.
- Search matches content, so it misses empty stub pages. If the user says a page exists that
  search cannot find, ask for its URL or page ID — do not conclude it does not exist, and do not
  create a duplicate beside it.
- Anything tagged `Manual Update Only` — the customer-specific books — is dropped from search
  results but counted in `excluded`. Report a non-zero count, so a filtered page does not look
  like a page that never existed, and never try to reach that content another way. The write
  commands refuse those targets too; report the refusal rather than working around it.

## When nothing documents the module

A delivered feature whose module has **no KB page at all** is a documentation gap, and the wrap-up
is the wrong place to close it. Writing a module up from nothing means surveying the whole module
and screenshotting it from a running app — a piece of work in its own right, not a paragraph
appended to a page. So the gap is **raised as a card** instead.

1. **Check one is not already open**, or every card delivered against that module raises another:

   ```
   devops-link query --wiql "SELECT [System.Id] FROM WorkItems WHERE [System.TeamProject] = @project AND [System.Tags] CONTAINS 'kb-documentation' AND [System.State] NOT IN ('Done', 'Removed')"
   ```

   If one already covers this module, say so, link the delivered card to it with
   `devops-link link`, and stop. Do not raise a second.

2. **Raise it**, as a sibling of the card that revealed the gap:

   ```
   devops-link create --type "Product Backlog Item" \
     --title "Document <module> in the knowledge base" \
     --sibling <delivered card id> --tags "kb-documentation" \
     --field "Custom.Owner=<email>" --description-file <path>
   ```

   **`Custom.Owner` is required** on a Product Backlog Item in this process: without it the create
   fails with `TF401320: Rule Error for field Owner`, and neither `--sibling` nor `--parent`
   supplies it — they inherit only area and iteration. Use the delivered card's Owner unless there
   is a reason not to.

   `--sibling` inherits the delivered card's area and iteration — so the new card lands on the
   board that owns the module — and links the two as Related, without making the documentation
   work a child of a feature it merely came out of.

3. **The description is the brief**, because whoever actions the card will not have this
   conversation. Write it as Markdown in a file and pass `--description-file` (then the Markdown
   overwrite in SKILL.md *Markdown for rich-text fields*): which module, which
   card exposed the gap and what it changed, the screens and process flows the page must cover,
   and anything already known about where the page belongs (the book or chapter). Say plainly that
   screenshots need the application running.

**Do not tag it `cocoder-ready-*` when raising it.** The tag is `kb-documentation` alone, and the
card is linked Related to the feature card it documents. Triage queues it later, once every pull
request of that feature card is completed, so the page includes what changed during testing
(Rupert, 2026-10-18 - `backlog-triage` *Documentation cards*, `backlog-run` step 3e).

## Actioning a documentation card

When `/wi` is pointed at a `kb-documentation` card, the deliverable is a KB page. There is no
branch, no schema, no code and no draft note fields — creating any of those puts noise on the board.

1. Read the card's description for the brief, and the Related card for what was actually delivered.
   **If the feature card has a KB draft** (`~\.claude\ncompass-backlog\kb-drafts\<feature card id>\`, written
   while it was built - backlog-run *In-flow KB draft*), start from it: check it against the merged code
   (`git diff <draft headSha>..origin/<release>` on the files it covers), fix what changed, retake only the
   screenshots of screens that changed, and publish it. That replaces steps 3 and 5.
2. Search the KB again before writing. The gap may have been closed by hand since the card was
   raised, in which case update that page rather than creating a second one.
3. Survey the module in the code well enough to describe its **behaviour** — screens, settings,
   process flows. The audience is support staff, so the source is research, never content. Then run it:
   *Writing from a run* below.
4. Agree the target book or chapter with the user before creating anything. `docs exclusions`
   shows what is off limits; a customer book is never the target.
5. Screenshots are the point of a module page. Take them while you run the feature (*Writing from a run*),
   desktop screens included - NCompass may be opened at any time of day under the desktop lock (Rupert,
   2 Dec 2026). Only when a capture is impossible this run, add the card tag `kb-screenshots` and a Coding Notes
   section `## Screenshots needed` (page id; per image the menu path, the state to show and the heading it goes
   under) for the nightly slot (`~\.claude\ncompass-backlog\kb-screenshots\nightly-brief.md`).
6. `docs create`, then `docs images`, then `docs update` with the returned embed snippets — in that
   order, since an image needs a page to attach to.
7. Report the page URL, and put it in the card's Coding Notes so the card records what it produced.

## User Guide chapters

The **NCompass User Guide** shelf is a different job from the rest of this file. Its cards carry
`kb-documentation` **and** `user-guide`, and each one is a *chapter* - a handful of pages covering
one group of menu functions - rather than a single page raised by a delivered feature.

`user-guide` is a project label, a third namespace beside `survey-*` (a finding about a card nobody
has read) and `cocoder-*` (a queue claim). Since 2026-10-19 (Rupert) a chapter card goes through the
same merge gate as an ordinary `kb-documentation` card and may be tagged `cocoder-ready-*`; worked from
the queue, it follows the six differences below, not the support-KB page procedure.

Six differences from an ordinary documentation card:

- **Write to [user-guide.md](user-guide.md), not to the support-KB altitude above.** The reader is
  somebody doing the job, not somebody configuring the system.
- **The card's brief names the functions**, by `ncFunctionCode`, with their menu captions, forms and
  licence gates. `node scripts/user-guide-coverage.js <ncompass checkout> --book <name>` in the
  DevOps-Link repo prints all of that, and is where the brief comes from.
- **Tag every page `guide-covers=<ncFunctionCode>`**, one per function it documents, in the same
  write that creates it. That tag is the coverage measure; an untagged page does not count.
- **Screenshots are batched per book, not per card.** Draft with the marker sentence, and capture the
  whole book in one session with the app running. A chapter card is not blocked by them.
- **A suspected defect becomes a Bug card, every time.** Raise it as a sibling of the chapter card,
  tagged `guide-finding`, with `Custom.Owner` and `Microsoft.VSTS.Build.FoundIn` set - both are
  required on a Bug and the create fails without them - and flag it on the page as well. It opens
  by saying it is unconfirmed, because it was found by reading code. Full rule in
  [user-guide.md](user-guide.md), *Probable defects*.
- **The brief lists the support-KB pages to link rather than restate, and says one page per
  screen** - not a proposed page count. Both learned on the Customers pilot (card 20460), where the
  links had to be found by searching and the count was wrong. The drafter re-runs
  `user-guide-coverage.js --book <name>` at the end; anything short of n/n is a missing tag.

Search before writing, exactly as elsewhere - much of eBusiness and Administration is already
documented as setup material, and the guide links to those pages rather than restating them.

## Read before you write

- Always `docs get <pageId>` first. It reports the authored `format`, the body (as `content`),
  `updatedAt` and `updatable`. `--full` adds both raw bodies if the other format is ever needed.
- **Write in the authored format.** Sending HTML to a Markdown-authored page silently discards
  the Markdown source, and restoring an earlier revision does not bring it back. That is exactly
  the destructive case the `format` field exists to prevent.
- The underlying API replaces the whole page body. `--mode append` (the default) merges below the
  existing content for you; with `overwrite`, carry the existing images and anything else worth
  keeping into the new body yourself.
- **Always pass `--base-updated-at`** with the `updatedAt` from your read. There is no
  server-side revision guard; this flag is the only concurrency check there is.
- Pass that value **exactly as `docs get` printed it**, microseconds and all
  (`2026-08-19T16:17:01.000000Z`). It is compared as an opaque revision token, not as a time, so a
  timestamp round-tripped through a JSON parser — PowerShell's `ConvertFrom-Json` rewrites it as
  `2026-08-19T16:17:01Z` — is refused as a concurrent edit. That refusal is the guard working, not
  a fault; re-read and copy the raw string.

## What KB content looks like

**Read the house rules live before drafting, every session:** `docs get 36` (Writing & Updating Guides)
and `docs get 1075` (NCompass Terminology), plus `docs get 1041` for User Guide pages. They are the source
of truth and change as reviews teach us (the kb-feedback-review skill); where they and this file differ,
they win. Every `docs create`/`docs update` also saves the draft it wrote for that review (the write's
`feedback` field) - if it reports an `error`, say so in the hand-back.

The audience is support and implementation staff: behaviour, screens, settings and process
flows. No file paths, no function names, no algorithm internals — describe what the system does,
not how it is coded. Internal Release Notes is the right altitude, and often the right starting
draft. Use the words on
[NCompass Terminology](https://kb.findesolutions.com/link/1075) - the customer, not a record; an
item is a physical thing and a product is the line; screen, tick box, list, box, button. Unlike the work item fields, pages are ordinary documents: headings and images are fine,
and most pages are WYSIWYG HTML.

Settings that change a screen go in their own section at the end of the page ("Settings that change this
screen"), never in the middle of the flow; the flow describes the control and points there. Every step that
changes stock or money says so - e.g. marking a return collected and what it does to stock (Rupert, 2 Nov 2026,
task 18648).

A page, book or shelf replaced by newer content gets " (Legacy)" on its name (the User Guide shelf's convention), a
Legacy notice at its top linking the replacement, and the valueless `legacy` tag (Rupert, 2 Nov 2026, card 23409).
Adding a book to a shelf has no devops-link command: GET `/api/shelves/<id>`, then PUT the full `books` id list with
the new id inserted - the PUT replaces the list (BOOKSTACK_TOKEN_ID / _SECRET user env vars).

## Writing from a run (Rupert, 2 Dec 2026)

The 23689 eSign pages (1399, 1401) are the model. Three rules made them good, and every page this tooling
writes follows them:

1. **Run the feature before you describe it.** Build the branch the page documents, restore your own
   `NCompass<card>...Test` from the safe backup (memory: ncompass-test-database), create made-up demo records, and do
   what the page tells the reader to do, end to end, on that copy - send the email, open the window, let the
   status change. Write the steps in the order you actually did them. Running it on 23689 found a missing
   capability, two display bugs, an account refusal (eSign HTTP 422) and a setting without which nothing is saved -
   all things a reader needs and none visible in the code. A defect you find goes to the card (or the coordinator),
   never quietly round it on the page.
2. **Take the screenshots while you run it, and mark them up.** One image per screen the reader acts on, from your
   run, with numbered red outlines (and an arrow where a button is easy to miss) whose numbers are the numbers of
   the page's steps; the caption or list under the image says what each number is. Menus as a composite of the
   menu bar and its open drop-downs. What the customer receives (a PDF, an email) as its own image. Tools and the
   traps that cost time are in `~\.claude\ncompass-backlog\kb-screenshots\tools\README.md`: drive windows with
   window messages, capture WebView2 screens through the debugging port (PrintWindow gives a blank), build the
   WebUI with `--base-href /ncompass.webui/`, render PDFs with `pdfpng.ps1`. Look at every image before upload and
   retake any that shows real data from the copy.
3. **Check every factual sentence.** Against the code or your run: setting names exactly as Tools > Configuration
   shows them, defaults, permission tiers, menu paths, column and button names, what happens on failure. A sentence
   you could not confirm is softened ("normally") or removed - never stated as fact. Where the screenshot had to
   be staged (a status the sandbox would not reach, a value put in the data because a grid would not take posted
   keys), say so in the hand-back, not on the page.

Write for the reader the card names, doing the task they do: numbered steps in the order they act, the screens
they will see, what they get at the end and how to tell it worked. A one-time set-up goes in its own section
(or an internal page for Support, cross-linked), not in the middle of the everyday task.

## Screenshots on a KB page

The KB documents a WinForms application, so most pages carry screenshots. Two rules matter more
than anything else here.

**Never lose the ones already there.** The API replaces the whole page body, so a rewrite that
does not carry the existing `<img>` tags across deletes those screenshots. `docs update` refuses
any revision that would drop one and names what would be lost. When that happens, carry the images
into your new body and retry — that is nearly always the right fix. `--drop-images` exists only for
a deliberate removal, must list exactly the dropped set, and needs the user's explicit agreement
first. Do not reach for it to get past the error.

**New ones come from a run** (*Writing from a run*): a page written or refreshed for a card gets screenshots of the
screens it describes, taken on a test copy with demo data. Never capture someone's live screen or database.

- `devops-link docs capture --window "<match>"` screenshots a running window; `--child "<match>"`
  takes a single MDI child form instead of the whole app, and `--list` shows every window and MDI
  child currently open, which is how you find a child form's exact title.
- It captures what is on screen, so it refuses when the window is minimised, obscured or blank
  rather than saving the wrong picture. Ask the user to bring the right screen up first, and say
  which form you are about to capture. If it fails, say so and continue without a screenshot.
- `devops-link docs images <pageId> --file <path>` uploads it and returns an `embed` snippet.
  **Use that snippet verbatim**; do not hand-build an `<img>`. Then merge it into the body with
  `docs update`.
- Images attach to a page that already exists, so a **new** page is three steps in this order:
  `docs create`, then `docs images`, then `docs update` with the snippet embedded.
- `docs book` creates a book, and exists only because a page occasionally needs a home that is not
  there yet. **Never create one implicitly** — where a page belongs is a decision about how the KB
  is organised, so propose the book and let the user settle it before running it. A new book is on
  no shelf and carries no tag, so it starts outside every exclusion.
- `docs chapter --name <t> --book <id>` creates a chapter, on the same footing: agree it with the
  user first. `docs create --chapter <id>` then puts pages in it.
- `docs move <pageId> --chapter <id>` (or `--book <id>`) moves a page. It sends no body and no
  tags, reads the page back and reports `contentUnchanged`/`tagsUnchanged`, and does not stamp
  `requiresreview` — a move is not a content edit. Splitting a long page is therefore: `docs
  chapter`, `docs create` the new pages in it, `docs update` the original into an overview, then
  `docs move` the original into the chapter so its `/link/<id>` URL survives.
- Screenshots already on the card (`devops-link attachments`) are usable too, but on a bug they
  usually show the *broken* state — never present one as an illustration of how the feature works
  without saying what it depicts.

## Writing

- `--dry-run` first, and show the user `merged` — or a summary, with the full text on request.
- `docs update`, `docs create` and `docs images` are deliberately kept off the permission
  allowlist, so the prompt is the final gate on every write to the shared KB. `backlog-run` runs
  in a mode that accepts its own writes, so for that loop the gate is not the prompt but the
  **`docs-review` task in `Ready to Start`** it must raise on the Owner for every page it
  refreshes — and the loop may only refresh an existing page, never `docs create` or
  `docs images`.
- **The `requiresreview` stamp marks a page; it does not hide it.** Raised on task 21100
  (2026-09-15) and still undecided: a refreshed page is customer-facing from the moment it is
  written, so confine an edit to the passages the card actually invalidated rather than
  regenerating a page that merely reads untidily.
- **Every page this tooling creates or edits is stamped with the `requiresreview` tag** — the CLI
  does it automatically, merging it into the page's existing tags rather than replacing them. A
  human reviews the page and removes the tag; the review queue is one search away —
  `docs search "[requiresreview]"`. Report the `tags` field each write returns so the stamp is
  visible.
- **Every page marked for review links back to the card that changed it, in two places** (Rupert,
  28 Oct 2026), so the reviewer can see why it changed:
  1. **A note as the page's first line**, in the authored format. In HTML,
     `<p class="callout info">Under review: updated for <a href="<card url>">#<id> <card title></a>. This note is removed when the review is done.</p>`.
     In a Markdown page, write the same HTML line, which BookStack renders. When the page already carries a note from
     another card, add this card's link to that note rather than stacking a second note.
  2. **A tag, `review-card=<card url>`**, passed with `--tags` in the same write (it is additive, so
     a page changed by two cards carries two).
  The note is visible to customers until the review is done, by Rupert's choice. The reviewer deletes the note and
  both tags (`requiresreview`, `review-card`) together; the `docs-review` task's description says so.
- Report the page `url` each write returns.
- **Every page this tooling creates or changes carries one `covers-version=<release>` tag** (Rupert,
  26 Oct 2026): the release whose behaviour the page now describes, as customers see it - `11.18`
  for NCompass and Anywhere, the Sync Tool's own `51.11.18`, NCM/WaS `11.18`. Take it from the
  Coding Version of the card the change documents, which by then holds a real release (KB cards
  run after the PR merges, when the Merge task has written it). Never write the
  `Next Release After Tested OK` placeholder or guess; if the card has no release yet, stop and ask.
  Pass it in the same write: `--set-tags covers-version=11.18`. Raise it on every edit that changes what
  the page says about behaviour; a wording-only tidy leaves it as it is.

## After any KB write — raise the review task

**Whenever a page is created or amended, raise a `docs-review` task on the card the work came
from.** Nobody proof-reads the knowledge base by accident, and a page written from a card is
exactly the page most likely to describe the change in the author's terms rather than the reader's.

```
devops-link task docs-review <card id> --state "To Do" --description-file <path>
```

Three things make it useful rather than noise:

- **It goes to the Owner, not the assignee.** The CLI does this for you — `docs-review` is the one
  kind marked that way. Owner is the person the work was *for*; Assigned To is the developer who
  built it, and they are different people on 20 of 25 sampled PBIs. Check `assigneeSource` in the
  output: `owner` is what you want, and `parent` means the card had no Owner and it fell back to
  the assignee. Say which happened.
- **Hyperlink every page you touched**, using the `url` each write returned, and say whether each
  was *created* or *updated*.
- **One or two short paragraphs, maximum.** What you added or changed, in the reader's language,
  and explicitly whether anything was removed. This is a prompt to go and look at the page, not a
  substitute for looking at it — a long description defeats the point.

Write the description to a Markdown file and pass `--description-file`, then overwrite it as Markdown
(SKILL.md *Markdown for rich-text fields*); `--description`
on a command line mangles multi-line text.

One review task per KB session, not one per page: list several pages in the one description. A
second, later KB update on the same card raises a second review task, because the first is `Done`.
