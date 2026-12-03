# Nightly KB screenshot slot - brief (Rupert, 24 Nov 2026)

Rupert: "You could have 1am to 5am reserved every night for doing screenshots without needing to ask." So between
**01:00 and 05:00** (UK time) an agent may open NCompass on Rupert's PC to capture KB screenshots, without asking.

**Now a fallback (Rupert, 2 Dec 2026).** Screenshots are taken in-flow, while the card is built (backlog-run step 5b
*In-flow KB draft*) or when its page is published (step 3e), and NCompass windows are allowed at any time of day under
the desktop lock - Rupert no longer uses this PC by day. This slot only clears cards still tagged `kb-screenshots`
because a capture was impossible in-flow. Capture and mark up the same way: `devops-work-item` references/kb.md
*Writing from a run*, tools in `kb-screenshots\tools\` (README lists the traps). The older launch/capture scripts
named below still work; the tools folder replaces them.

## The queue
Cards (any type) tagged **`kb-screenshots`**. Each lists what it needs in Coding Notes under
`## Screenshots needed`: the KB page id, then one line per image - the screen (menu path), the state to show (which
record, which tab, what filled in), and the heading on the page it goes under. A KB writer adds the tag and that
section when it writes a page whose desktop screenshots it could not take. WebUI/Anywhere screens are captured by the
writer straight away with headless Edge (memory: headless-edge-screenshots) and never wait for the slot.

## The run (one agent, model opus, effort medium)
1. Start no earlier than 01:00; stop opening anything new at 04:30; NCompass closed and every lock released by 05:00.
   Whatever is left stays queued for the next night.
2. Take `C:\Temp\nc-desktop.lock` (create exclusively; if held, wait up to 30 min, then give up for the night) and
   `C:\Temp\nc-build.lock` while building. **The screenshots go first in the night, capped at 60 minutes of
   desktop time** (Rupert, 1 Dec 2026): nightly automated testing shares the window and waits for you. After 60
   minutes, or sooner when done, close NCompass, release the desktop lock and create `C:\Temp\kb-shots-night.done`;
   anything left stays queued for the next night. Write that file too if you give up or have nothing to do.
3. Build NCompass (Debug, MSBuild from Git Bash with dash switches, no Platform) from the release branch the card's
   feature merged into, in a temporary worktree from `C:\Work\nc-agent`. Several cards on one branch share one build.
4. Restore `C:\SQL Data\MSSQL17.NCOMPASS\MSSQL\Backup\NCompassTest_copyonly_20261124c.bak` (or the newest backup the
   memory `ncompass-test-database` names) as `NCompassKBShotsTest`. It cannot send anything outside
   (`triage-tmp\testdb-1124\README.md`). Never use NCompassDev or any company/live/customer database.
5. **Data on screen:** show only records you create for the shot, with obviously made-up names ("Demo Kitchens Ltd",
   "Jo Example", "DEMO-001", 01632 phone numbers, example.com emails). Never show a real customer, supplier, staff
   member, address, phone number, email, price list or licence key from the copy. Before uploading, look at every
   image and crop or retake anything that shows real data or a personal detail. Grids: filter to your demo records.
6. Launch as operator 9001 (`e2etest`, Admin, every tier) with an isolated profile, as in
   `triage-tmp\22683\launch22683.ps1`. Drive the menus by item **name**, never by counting key presses: NCompass
   sorts menu items alphabetically within each separator group, not in code order. UI Automation sees only panes on
   the menus - read them through MSAA with `triage-tmp\menucheck-1124\msaa.ps1` (+ `msaa.cs`, run in 32-bit
   PowerShell). Capture the window only, DPI-aware, with `triage-tmp\menucheck-1124\cap.ps1` (+ `cap.cs`) - the old
   `win.ps1 capture` is not DPI-aware and crops on the scaled monitor. No desktop, taskbar or other windows. Never
   answer a Windows/system dialog; NCompass's own prompts are fine.
7. Upload with `devops-link docs images` to the page, then `docs update` placing each image under its heading with a
   short caption (house style, KB page 36), passing `--base-updated-at`. Never edit a page that has lost
   `requiresreview` without a card asking for it. A page another person is reviewing right now: skip, leave queued.
8. On the card: append to Coding Notes what was captured (page, images), remove `kb-screenshots` when its list is
   done, and leave a plain comment. Close NCompass, drop `NCompassKBShotsTest`, remove the worktree, release the locks.
9. Report under 200 words: cards done, images per page, anything left and why.

Nothing to do (no `kb-screenshots` cards): end at once - no build, no NCompass.
