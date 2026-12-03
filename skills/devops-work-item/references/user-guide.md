# User Guide page style

House style for pages on the **NCompass User Guide** shelf. Distinct from
[kb.md](kb.md), which covers the support and setup knowledge base: same BookStack, same commands,
different reader and a different job.

The guide answers **"how does the system work"** for the people who use it. The support KB answers
"how do I set this up" and "why has this broken" for the people who keep it running. A page that
would sit equally well in either has usually been written at the wrong altitude.

Reverse-engineered from the pages the team already accepted - Projects *Task Enquiry* (page 979) is
the worked example - and adjusted for the end-user reader.

## Who does what

**This tooling drafts the pages. A person reviews them and adds the screenshots.** That division
decides how a draft should be written:

- Draft the **whole** chapter, not a skeleton for somebody to fill in. A page arriving half-written
  costs the reviewer more than it saves.
- Draft from the **code**, and say so implicitly by being specific: the controls, the defaults, the
  validation, what each option changes. A reviewer can correct a precise claim; they cannot correct
  a vague one.
- **Never guess at a trap.** *Things worth knowing* is the section the reviewer is best placed to
  write, because they take the support calls. Put in what the code genuinely shows - a default that
  surprises, two settings that interact - and leave it at that rather than inventing plausible
  support anecdotes. An invented trap is worse than a missing one: it reads as authoritative.
- Where the code cannot settle something - behaviour that depends on configuration, a control whose
  visibility is conditional - **say so in the draft** rather than picking an answer. A flagged
  uncertainty is a question the reviewer can answer in seconds; a confident wrong sentence is one
  they have to catch first.
- Tag and mark the page so the review queue works: `guide-covers` per screen, and the screenshot
  marker sentence. Both are automated - see below - and neither is the reviewer's job to remember.

The reviewer's handbook is a separate document, in the knowledge base:
[Writing NCompass User Guide Pages](https://kb.findesolutions.com/link/1041). Keep the two
consistent; when this file changes in a way that affects what a reviewer sees, that page changes too.

## The reader

Somebody who does the job: on the shop floor, in the service office, at the till. They know retail
and they know their own work. They do **not** know the module's internal names, and they are usually
reading because something in front of them is not obvious.

Support staff read the guide too, and should be able to. That does not make them the audience: when
the two readers want different things, the user wins, and the support-only material goes on a support
KB page the guide links to.

## Shape of a page

One page per screen, six headings. Closely-related screens that a user thinks of as one thing share a page - the
three New Product variants, the four Till Status options.

```markdown
## What <screen> is for                 one short paragraph, in the reader's language
## Getting there                        the menu path, plus any other way in
## The screen                           tabs, filters, fields, buttons - what each DOES
## Doing the job                        the ordinary task, start to finish
## Things worth knowing                 the traps, in the reader's words
## Settings that change this screen     what configuration alters here, and how
```

Headings are `h2`; use `h3` beneath only when a section genuinely has parts. Not every page needs
every section - a simple maintenance screen may have nothing worth putting under *Doing the job* -
but they always appear in that order.

*Things worth knowing* is the most valuable section on most pages and the one most likely to be
skipped. It is where "the customer rings up because…" goes: the filter that is set by default, the
two settings that look alike and are not, the reason a list came back empty.

## Getting there

**Always give the full menu path as the user sees it**, in *italics* - the knowledge base has
housed that convention since long before this guide existed, and it is set out on
[Writing & Updating Guides](https://kb.findesolutions.com/books/infrastructure/page/writing-updating-guides):

```html
<em>Products &gt; Ordering &gt; New Purchase Order</em>
```

The rest of that page applies here too, and this file does not restate it: inline `<code>` for
settings and option names, **bold** for buttons, field names and genuine emphasis. Where the two
files ever disagree, the knowledge base page is the house style and wins.

The wording of the leaf comes from the function's `Description` in
`SecurityManagementFunctions.ReturnAllFunctions()`, with the `&` accelerator and the trailing `...`
removed. **Never invent a name for a menu item** - the reader is looking for the words on their
screen, and `scripts/user-guide-coverage.js` prints the caption for exactly this reason.

Say where else the screen is reached from, because most are reached more than one way: another
screen's button, a right-click, a shortcut key, or the same window opened with filters pre-set under
a different menu entry.

## Licence and permission

Where a licence or permission gates the screen, **say so, and say which**. A user who cannot see a
menu item needs to know whether it is not licensed for their company or not permitted for them -
those lead to two different conversations, and guessing wrong wastes a support call.

Both are declared on the function (`RequiredLicences`, `SecurityAccess`) and both are printed by the
coverage script. Name them the way the customer would recognise them - "the HR module", not
`ncLicencing_HR`.

## Voice

- Plain sentences, present tense, active voice. "The list shows today's jobs", not "jobs for the
  current date will be displayed".
- Say what a control **does**, never merely that it is there. "Tick *Show Completed* to include
  finished tasks" earns its line; "there is a Show Completed tick box" does not.
- The reader's nouns, not the schema's. "Customer", "job", "agreement" - never a table name, column
  name, class name, file path, stored procedure or algorithm. If a sentence cannot be written without
  one, it belongs on a support page.
- No version archaeology and no changelog. The guide describes the system as it is now. What changed
  in a release is the release notes' job.
- British English, to match the application.
- **The words are settled on [NCompass Terminology](https://kb.findesolutions.com/link/1075)**, and a
  draft uses them: *the customer* or *the customer's details*, never a record; a *product* is the
  catalogue line and an *item* is one physical thing with a stock number; *screen*, *tick box*,
  *list*, *box*, *button* - never window, checkbox, dropdown, field or control; *service job* not
  repair; *field call* for any visit; *user* not operator. The page is the authority - when it and
  this file differ, the page wins, and a new word settled in review goes there, not here.

## Screenshots

Pages are about screens, so most need pictures. But capture needs the application running in front of
you with sensible data, so **draft the text first** and mark the gap:

```html
<p><em>Screenshots for this page are still to be added - please capture them when reviewing.</em></p>
```

That exact sentence is what `scripts/user-guide-coverage.js` counts, so keep the wording. Screenshots are
then taken a book at a time in one session with the app up - see *Screenshots on a KB page* in
[kb.md](kb.md) for the `docs capture` / `docs images` / `docs update` mechanics.

**Screenshots are taken against the database IMPs provide for documentation**, not against a
customer system and not against whatever happens to be to hand. Ask IMPs for it before the first
capture session of a book. Never publish a screenshot containing real customer data - check the
window for names, addresses, account numbers and order values before it goes anywhere.

## Settings that change this screen

Every page ends with this section, after *Things worth knowing*. It is the part of a page a code
survey is genuinely best at: grep the form for `Settings.` and `mySettings.`, read what each one
changes, and write it down. Reviewers cannot produce this list from the screen, and it is what
support reaches for when "the same screen behaves differently on the other till".

**It is a table, with no preamble.** Two columns - *Setting* and *What it changes here* - under
the heading, nothing else. The reader is scanning for the one setting that explains what they are
looking at, and a paragraph in front of the table is in their way. A screen that reads no settings
says `None.` in one line rather than omitting the section - silence reads as "not surveyed".

- **Name a setting by what it does, in the reader's words**, never by the property or the
  `configXxx` id. The captions a user sees in *Tools > Configuration* are rows in the `ConfigSetting`
  and `ConfigGroup` tables - they exist in no source file - so the exact wording cannot be read from
  code. The reviewer handbook tells reviewers to match the wording; the page does not need to.
- **Newer settings do carry a caption in code**: `AddSettingToGCE` in `clsSchemaUpdate.vb` seeds the caption
  for every setting added since it existed, so use that wording when present. Only older settings'
  captions exist solely in the `ConfigSetting` table.
- **Say which are defaults and which are gates.** "Starts ticked" is a different sentence from
  "the button is not there at all". Order the rows that way when a screen has several.
- **Mark security permissions and per-user memory in the Setting cell** - *(security permission)*,
  *(not a system setting)* - so nobody goes looking in Configuration for something that is not there.
  A permission is `ncSettingID.configSecurity_*` checked through `Security.CheckAccess`; per-user
  memory is a `GetSetting`/`SaveSetting` registry value such as SmartMatch width.
- **The three levels are said once, in Getting Started, not on every page.** A setting resolves at
  global, workstation or user level and the most specific wins (`configEffective` in
  `clsSettings.vb`); that single fact explains most "it works on my PC" calls, and belongs where a
  reader meets Configuration for the first time.

## Four things a code survey gets wrong, measured

The Customers pilot was re-audited after the lead found errors in it. Every one traced to the same
habit: inferring what a thing is from its name instead of reading what it does. Check each of
these explicitly on every chapter.

- **The menu caption comes from `frmMDI Container.Designer.vb`, not from `FunctionPath`.** The
  function paths say `Customer>`; the menu bar says *Customers*. `MenuToWindowsMenu` only replaces
  the drop-down items and never renames the top-level entry, so the designer's `.Text` is what
  the user sees. Every *Getting there* on the pilot had it wrong.
- **A "popup" menu is attached to something - find out what.** `menupopup*` and `ContextMenuStrip`
  names say nothing about how the menu is opened. On the customer record the *Tools* and
  *Hot-links* menus are opened by **buttons** (`cmdTools_Click` calls `menu.Show(...)`); the pilot
  called them right-click menus on five pages. Read the `_Click` that shows the menu.
- **A menu item does what its handler does, which may be nothing.** *New Address* sounded like an
  address paste and is actually "the customer has moved"; *Standardise Case* on the Tools menu
  has an empty handler while the tick box of the same name does the work. Read the handler for
  every item you name. An empty one is a `guide-finding` card, not a feature.

- **Never describe where anything is on the screen from code.** The pilot said Customer Enquiry
  had its search in the "top half" and its buttons "down the side"; the screenshot showed two
  panels side by side with the buttons in rows *under* the results. A list of control names says
  nothing about layout, and a reader who cannot find a button where the page says it is stops
  trusting the page. Say what a control does and leave *where* to the screenshot session - or,
  when a screenshot has been supplied, describe what it shows. Designer coordinates (`Location`)
  are the one code-only source that justifies a spatial word, and even then say "top" not
  "top half".

Two smaller ones from the same audit: match semantics differ per search box (`Like 'x%'` is
from-the-start, `Like '*x*'` is anywhere - say which), and a sentinel is not an account (`-999`
means "no customer at all", `-1` is the *No Customer* account; they are not interchangeable).

Then write from the user's side. Before each section ask what the person at the screen is trying
to get done - a caller with only a phone number, a customer who has moved, an erasure request, a
cheque run - and let that decide what is worth a sentence. A control that serves no task the
reader has is a control the page can leave out.

## Probable defects — raise a card, do not write them up as behaviour

Surveying a screen closely enough to document it is one of the better ways to find bugs in it, and
the drafting pass will keep turning them up. **A suspected defect becomes a Bug card, every time.**

Two things must not happen to it instead:

- **Do not document it as though it were intended.** A guide page that explains a fault teaches
  people to work around it and quietly makes it permanent.
- **Do not leave it as a note on the page and nothing else.** A `To confirm when reviewing` note is
  the right place to *flag* it, but a note nobody converts is a finding lost the moment the page is
  reviewed. Do both: flag it on the page, and raise the card.

Raise it as a sibling of the chapter card, so it inherits the area and iteration and links back to
the work that found it:

```
devops-link create --type "Bug" \
  --title "<screen>: <what is wrong, in one line>" \
  --sibling <chapter card id> --tags "guide-finding" \
  --field "Microsoft.VSTS.Build.FoundIn=<release>;Custom.Owner=<email>" \
  --description-file <path>
```

Both those fields are **required** on a Bug in this process and the create fails without them.
`Found In` records the release whose code was read, and the description must say so — a version in
that field otherwise implies somebody watched it happen.

Then set Repro Steps and Actual Outcome with `update --field repro-steps` and
`--field actual-outcome`; a Bug without them is a note, not something anybody can action.

**Say plainly that it is unconfirmed.** These are found by reading code, not by using the screen, so
every one opens with that and invites the reader to close it as No Fault if it does not stand up.
The alternative — a confident bug report that turns out to be a misreading — costs somebody a
morning and makes the next one easier to ignore.

Write the evidence for a developer, not for a user: the method, the condition, what the code does
and what it looks like it was meant to do. This is the one output of the drafting pass where
internal names belong.

`guide-finding` is a third tag namespace beside `user-guide` (a chapter to draft) and
`kb-documentation`. It exists so the project lead can ask what the documentation work has turned
up, in one query, without it landing in the queue of chapters still to write.

## Link, do not restate

Much of the configuration and integration material already exists in the support KB - book 5
*NCompass System*, *Marketplaces*, *WebPresence*, *Purchase Invoice Assistant* and others. **If a page
already answers the question, link to it.** Two versions of the same explanation is worse than one,
because neither can be trusted once they drift.

This is why the eBusiness and Administration books are deliberately thin: they orient the reader and
send them to the support pages, rather than restating them.

## The guide-covers tag

Every guide page carries a `guide-covers` tag per function it documents, valued with the
`ncFunctionCode` name:

```
guide-covers=modProduct_Enquiry
guide-covers=modProduct_StockAvailability
```

This is what makes coverage countable: `scripts/user-guide-coverage.js` treats a tagged function as
documented and everything else as outstanding. An untagged page is invisible to the report and gets
listed as such.

Write them with `--tags` on the same `docs create` that makes the page, never as a later pass - a
page that exists untagged is a page the report says is missing:

```
devops-link docs create --name "Product Enquiry" --chapter <id> --file page.html \
  --tags "guide-covers=modProduct_Enquiry,guide-covers=modProduct_StockAvailability,review=1y"
```

`--tags` is additive: it merges with whatever the page already carries and with the `requiresreview`
stamp the CLI applies itself. It de-duplicates on name **and** value, which is what lets one page
carry several `guide-covers` tags. It cannot change a value or remove a tag. To change a
single-valued tag such as `review` or `covers-version`, use `--set-tags name=value`, which replaces
every tag of that name; never use it for `guide-covers`, which would collapse the page's screens
into one. Removing a tag is still done by hand in BookStack.

Add `review=1y` too, matching the convention on
[Writing & Updating Guides](https://kb.findesolutions.com/books/infrastructure/page/writing-updating-guides).
