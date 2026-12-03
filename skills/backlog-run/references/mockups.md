# Mock-ups in a specification

Rupert's rule (2026-10-10): **when a specification going to someone for review involves a non-trivial UI
change, draw a mock-up of the proposed change and put it inline in the specification.** The reader is the
card's Owner, who judges a screen far faster from a picture than from a paragraph; the 22110 and 20819
spec rounds both turned on their mock-ups.

## When

Non-trivial means the reader cannot picture it from one sentence: a new window, tab or screen; a new
grid, panel or group of controls; a changed layout or flow (what the operator sees first, then next);
a new WAS/NCM screen or storyboard. Not needed for a new tick box or combo item on an existing window,
a renamed label, a report column, a setting with the standard System Configuration rendering, or a change
with no screen at all - say so in one line of the plan instead ("No mock-up: one new tick box on the
existing Options tab").

One board per screen or state that matters; a before/after pair when the change is to an existing
window; a numbered storyboard for a multi-step flow. Draw what the spec says and nothing it does not
decide - a mock-up that shows a control the text never mentions becomes the requirement.

## How - the kit

`~\.claude\ncompass-backlog\mockups\22110\lib.js` draws **NCompass WinForms windows** (Arial 8pt,
group boxes, ListBox + New/Edit/Delete, System Configuration rows, tree views) and **WAS/NCM Ionic
phone screens** (toolbar, scanner button, selects, footer buttons, alerts, toasts, storyboards) as SVG
and renders PNG with resvg. Read its `README.md` first; `../20819/boards.js` is the smallest consumer.

1. Make `mockups\<cardId>\` with a `boards.js` that `require('../22110/lib.js')` (its `node_modules`
   are already installed; nothing to install) and a `README.md` saying what each board shows. Take
   window geometry from the real `.Designer.vb` so the board is the size the operator will see.
2. `node boards.js` renders `out\*.png` (scale 2) and `.svg`. Look at every PNG with Read before using
   it - text overflow and overlapping labels are the usual faults; SVG drops leading spaces in `<text>`,
   so use U+00A0 after an inline link.
3. Upload each PNG as a work item attachment with the bot PAT and link it to the card as an
   `AttachedFile` relation: copy `../20819/upload-images.ps1`, set `$cardId` and `$files`, run it. It
   writes `out\image-urls.json`. Name files `mockup-<cardId>-<n>-<what>.png`; a redraw is uploaded
   under the same name and the old relation swapped (`../22110/swap-attachments.ps1` - match by
   `attributes.name`, not URL).
4. Embed inline in the **Acceptance Criteria** text as Markdown images with an alt text that starts
   "Mock-up:" - `![Mock-up: the new Tray Picking settings](<attachment url>)` - placed beside the
   section they illustrate, not in a gallery at the end. Keep a `*.template.md` with `{{IMG:n}}`
   placeholders and fill it from `image-urls.json` so a redraw is a re-render and a re-fill
   (`../22110/publish-v4.ps1` is the pattern). The field is written as usual with
   `devops-link update <id> --field acceptance-criteria --file ac.md --format markdown --mode overwrite`.
5. Say in the Spec Review task description and the card comment that the pictures are mock-ups of the
   proposal, not screenshots, and that the field's text is what gets built.

Attachment URLs are authenticated: they render for anyone who can open the card and for nobody else,
which is right for a specification. Never embed a data URI (the sanitiser strips it) and never link to
a file on this machine.
