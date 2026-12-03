# Release Note Generation Instructions

House style for the customer-facing **Draft Release Notes** field (`Custom.DraftReleaseNotes`).
Revised 2026-10-07 from an audit of 147 cards where the release-notes task was closed in Sep/Oct
2026 and the lead wrote `Custom.ReleaseNotesContent` by hand: 32 drafts were kept as written, 36
lightly edited, 79 rewritten. Every rule below that is new is something he did to the draft by hand
on several cards. The tone rules are unchanged.

The field holds the **source** the release document is built from: every PBI first, each under its
own `##` heading, then every Bug as one flat bullet list. Shape is therefore not a matter of taste -
a note in the wrong shape lands in the wrong half of the document or breaks the list it is dropped
into.

## The field holds the note and nothing else

The single biggest hand edit: 50 of 147 drafts opened with something that is not the note - a date
(`2026-09-03`, `## 2026-09-14`), a run label (`Cocoder run 2026-09-03`, `2026-10-06 - first
delivery`), a title line (`Draft Release Notes - #19761`), or a stacked second round (`## Round 2`,
`SUPERSEDES the block above`, `---`). Every one was deleted by hand.

- The first non-blank line of `draft-release-notes.md` is the `##` heading (PBI) or the `- ` bullet
  (Bug). No date, no card id, no "Draft Release Notes" title, no `---`, no `#` level-1 heading.
- The field is written **once**, on first delivery, with `--mode overwrite`, **no `--heading`**, and
  only when it is empty. A fix round never writes it: if the round changes what the note claims,
  write a full replacement file, leave it out of the manifest and flag it in the PR.
- The file is checked mechanically before it is applied (see *Shape check* at the end). A file
  that fails is regenerated, not sent.

## Shape - by work item type

**Bug** - one bullet, no heading, one sentence (two at most). 23 of the last 41 bug drafts were
prose paragraphs, often with their own title line; all were reduced to a bullet by hand.

```markdown
- Resolved an issue which could prevent an item from being manual stored
```

Where a card fixes two **distinct** things the customer would notice separately, use two bullets.
Never a heading on a Bug - if the note genuinely needs a heading and paragraphs, the card type is
wrong; say so rather than shaping around it.

**Product Backlog Item** - a `##` heading, an optional product tag line, then one or two
paragraphs. `###` sub-headings and a flat bullet list inside the section are fine when the card
bundles several discrete sub-changes; that is not nesting.

```markdown
## Stock Location - Block Manual Store
`NCompass WAS`

A new "Block Manual Store" tick box in _Stock Location Administration_ lets you mark locations
that stock must reach through the proper route (such as Loading Vans) rather than using Manual Store.
```

## Headings

- **ATX style only**: `## Heading`. Never a setext heading (a title line underlined with `-----`
  or `=====`) - the merge does not recognise it, and a line of dashes also reads as a thematic
  break. Never `#` (level 1); the release document owns that level.
- **The heading names the screen or area, not the benefit** - what a customer would look for in a
  contents list, optionally ` - ` and the aspect: `## NCompass Today`, `## Reordering`,
  `## Item History`, `## Stock Locations - Filter by Current, All or Expired`,
  `## Supplier Return Improvements`. It is never a claim or a sentence. Rewritten by hand on ~20
  PBIs: "Website categories are now kept, not deleted" became "Website Category Sync Changes";
  "Returns uplift notes for supplier returns" became "Supplier Return Uplift Notes".

## Product tag line

When the change lives somewhere other than the core NCompass desktop, the line directly under the
heading names where, in backticks, one tag per product, several on one line:
`` `NCompass Mobile` ``, `` `NCompass WAS` ``, `` `NCompass Enterprise` ``, `` `WebPresence 11` ``,
`` `Shopify` ``, `` `Magento 2` ``, `` `Projects` ``, `` `NCompass Desktop` `NCompass WAS` ``.
Added by hand to 11 finals; no draft had one. Omit it for plain desktop changes.

## Closing callout

One `>` blockquote at the end of a PBI note carries the single thing a customer must know before
using the feature: a security right it needs, a prerequisite mapping, a data-volume caution, a
limitation ("End of day manifesting and returns labels are not part of this release"), or a usage
tip. At most one per note; never on a Bug.

## Altitude - what to keep and what to cut

Finals run at about two-thirds of draft length for PBIs and one-third for Bugs. The cuts are
consistent:

**Bug bullets** say where and what the user saw, in the house openers *Resolved an issue
where/which could…*, *Corrected…*, *Improved the performance of…*. Drop the mechanism, the
"Previously…" narrative and the inventory of side-fixes. Keep only a consequence the user will
notice ("the ordering will be reset in these cases") or an action they must take ("you should
relink NCompass to your eBay account after installing this update"). A performance bug is one line:
"Significantly improved performance when using X on systems with a large number of Y".

**PBI paragraphs** say what the user can now do, the setting or menu path in underscores, and the
default in a short clause ("off by default"; "set _X_ to No to revert"). Cut:
- "can be set for the whole site, a workstation or an individual user"
- "existing rows default to…", "nothing changes until…", "the setting is not set to begin with"
  (reduce to "off by default", or drop)
- internal mechanics: stored field names, API payloads, "requires NCompass 11.17", "no settings or
  database changes", "the figures themselves are exactly as before"
- numbered "How to enable" step lists and administrator procedures - prose naming the setting does
  the job
- anything still to come ("ready for the upcoming warehouse app update", "follows in a later
  release") unless it is a limitation the customer will hit, which goes in the `>` callout
- the exhaustive list of every screen a rule applies to; name the main two or three

**Integrations and licensed features are commercial, not technical.** A new marketplace, carrier
API, payment provider, warranty provider, OAuth registration, or anything Calculus enables or
configures (sync-tool settings, licences, consent links) gets two or three sentences on what is now
possible and ends with "Please contact Calculus Sales" (new paid capability) or "Please contact
Support" (enablement). Never the setup steps. Six such drafts of 90-185 words were each cut to under
45 by hand.

## Formatting

- **Menu paths, settings and options in underscores**, full path form: `_Admin > Trunking > Direct
  Moves_`, `_Administration > Salespersons_`, `_Retain Listings Instead Of Deleting_`. Added by hand
  wherever a draft left them plain. Window names and column headings may stay plain or take double
  quotes.
- **No bold.** `**` is stripped from drafts; a human adds it, rarely, for an `**Important**` warning.
- Hyphen with spaces (` - `) as the dash; British spelling; present tense.
- No tables, no links, no HTML, no `#` level-1 headings, no horizontal rules.

## Voice

Professional and friendly, active, present tense. "We've improved…" / "We've added…" is house
voice and fine as an opener. The banned openers are "This update…" and "This release…". Address the
customer as "you". Lead with what they can now do, not how it was built; no class, file or routine
names, no internal terminology.

**Good:** "Search results now load up to 50% faster, making it quicker to find the information you need."
**Bad:** "Optimized SQL queries in the search module by adding indexes and refactoring the ORM layer."

If the change has no customer-visible effect at all (an internal refactor, a build fix, a
diagnostics change), leave the file empty and say so in the PR rather than inventing a benefit.

Return the release note text and nothing else - no preamble, explanation or commentary.

## Applying this through devops-link

The draft is written to `draft-release-notes.md` by name and **its contents are markdown**; write
the heading, the bullet, the backticks and the underscores literally. The field is written in
Markdown format (2026-10-19), so the card renders it and the stored value is still the Markdown
source the release merge reads. Never send `<h2>`, `<ul>` or `<em>`.

Write it with `devops-link update <id> --field draft-release-notes --file draft-release-notes.md
--format markdown --mode overwrite` and **no `--heading`**, so the field ends up holding the note and
nothing else; an HTML field is moved to Markdown by that overwrite. Use `--mode append` only when a
human has asked for a second draft to sit under the first, and then follow the HTML-field
conversion rule in SKILL.md *Markdown for rich-text fields*.

## Shape check

Before any write, the file must pass all of these; a failure means regenerate, not patch:

- Bug: first non-blank line starts `- `. PBI: first non-blank line starts `## `.
- No line matches `^\s*#\s` (level-1 heading), `^[-=]{3,}\s*$` (setext underline or rule),
  `^\s*(##\s*)?\d{4}-\d{2}-\d{2}` (date), `Draft Release Notes`, `Cocoder`, `first delivery`,
  `Round \d` or `SUPERSEDES`.
- No `**`.
- At most one `>` line block, and none on a Bug.
