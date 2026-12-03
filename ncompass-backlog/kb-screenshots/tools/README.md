# KB screenshot tools (from card 23689, 2 Dec 2026)

Drive NCompass and capture its screens for the knowledge base without touching the real mouse or keyboard. All
scripts run in Windows PowerShell 5.1 (`C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe -File ...`) unless
marked node.

| Script | Does |
|---|---|
| `launch.ps1` | Starts a build against one `...Test` database under `C:\Temp\nc-desktop.lock`, own profile, WebView2 debugging port on. Run detached (`Start-Process`), poll `<WorkDir>\status.txt` for `main ready`. Aborts if locate fails or NCompass connects to any other database. |
| `close.ps1 -WorkDir` | Closes it and releases the lock. |
| `ui.ps1 menu <mainHwnd> "eBusiness>Digital Signatures>Send for Signature..."` | Opens a menu path by item names (MSAA; never count key presses - menus sort alphabetically). `ui.ps1 windows <pid>` lists top-level and MDI child windows; `ui.ps1 cap <hwnd> <png>` captures one window, DPI aware. |
| `wc.ps1` | Window-message control: `list` (child controls with positions, relative to the window - use these for markup coordinates), `click`/`postclick`/`postclicktext`, `combo`, `lbselect`, `type` (posted characters, `\n` = Enter), `settext`, `key`, `clickat`, `focus`, `rect`. |
| `cdpshot.js <port> <urlPart> <png> [textToClick]` (node) | Screenshot of a WebView2 page (Designer, WebUI windows) through the debugging port. `cdpeval.js` evaluates, `cdpreload.js` reloads. |
| `cdppages.js <port> <urlPart> <outPrefix> [pages]` (node) | Pages through the PDF Document Designer, screenshotting each page, reporting whether the canvas has ink, and printing console errors - how 23689's blank pages 2+ were found ("Promise.try is not a function"). |
| `pdfpng.ps1 <pdf> <outPrefix> [width]` | Renders PDF pages with Windows' own renderer - for "what the customer receives" and for checking a built PDF. |
| `annotate.ps1 -Src -Dst -Spec` | Red outlines, numbered badges and arrows from a JSON spec. |

## Traps (each cost time on 23689)

- **UI Automation sees only anonymous panes** in NCompass WinForms windows - drive controls with `wc.ps1` (window
  messages), find them with `wc.ps1 list`.
- **Never `click` (SendMessage BM_CLICK) a button that opens a modal** (confirmation, MessageBox): SendMessage waits for
  the handler, which waits for the dialog - deadlock. Use `postclick`/`postclicktext`, then answer the dialog with
  `win.ps1 button <hwnd> Yes` (e2e runner).
- **A radio button ticks itself when it gets focus.** Clicking by message never moves focus, so when another window
  closes, focus returns to the first radio and changes the mode. Use `wc.ps1 focus <radio>` to choose a radio, not
  `click`.
- **DataGridView cells will not start editing from posted keys.** Put the values in the data instead (e.g. a default
  on the record being sent) and say so in the hand-back.
- **WebView2 content captures blank with PrintWindow** (Designer, PDF preview, WebUI screens) - use `cdpshot.js`.
  A page that is blank in CDP too: the WebUI was built without `--base-href /ncompass.webui/`; rebuild, copy into
  `<Bin>\ncompass.webui\`, `cdpreload.js` every open page (each page loaded before the fix stays blank).
- **`npm run build:nc` can run out of memory** - set `NODE_OPTIONS=--max-old-space-size=8192`, or run
  `npx ng build --base-href /ncompass.webui/` (build:nc also copies into the worktree's bin\debug).
- **Settings are cached** for the session: change a setting in the database, then restart NCompass to see it.
- **An MDI child moved with `win.ps1 move`** takes screen coordinates; keep it inside the MDI area (right of the left
  panel, above the status bar) or the capture shows what overlaps it.
- **Check free disk** before building: builds, `npm install` and restored databases fill C: quickly. Delete your own
  scratch build output and drop your database when done.
- **`settext` on a multi-line box never raises TextChanged** (Windows sends no EN_CHANGE for WM_SETTEXT on
  ES_MULTILINE), so the form never sees the value and drops it on the next rebuild; `type` it instead. `wc.ps1 list`
  also prints multi-line text as blank - capture to check, don't trust the list.
- **`launch.ps1` leaves `C:\Temp\nc-desktop.lock` behind when NCompass dies on start** ("no main window") - check the
  label is yours, delete it, then fix the cause (a scratch `-OutDir` build pruned for disk space lacked a DLL: build
  into the worktree's `bin\debug` and launch from there). `Start-Process` from the PowerShell tool silently ran nothing;
  run launch.ps1 from Bash with `run_in_background`.
- **A popup menu (ToolStripDropDown) is its own top-level window**: capture it and the form separately and paste the
  menu at its offset (screen rect difference) - PrintWindow of the form never includes it.
