---
name: ncompass-rds-menu-freeze
description: "RDS/server menu freeze (Sept 2026) - CONFIRMED root cause is the shared WebView2 environment shutting its browser process group down when the last controller closes; keep-alive WebView2 is the fix (Bug 20864, PR 3483); what was ruled out and the dump-reading gotchas"
metadata: 
  node_type: memory
  type: project
  originSessionId: 066b6115-8bae-4865-bdaa-f3bd4e1257f8
  modified: 2026-09-11T14:12:22.028Z
---

Multi-customer freeze: after closing the last open WebUI window, the next menu drop-down blocks
NCompass for minutes (black rectangle), then recovers. Server sessions only (RDS and a TeamViewer
console alike). Working doc: `C:\Users\RupertWoolger\.claude\plans\we-re-running-ncompass-on-cryptic-sprout.md`.

**Confirmed mechanism (2026-09-11).** Every WebView2 in NCompass shares one `CoreWebView2Environment`
(`modGlobal.GetWebView2Environment`, user-data folder = per-session `%TEMP%\EBWebView`) → one
`msedgewebview2.exe` browser process group. Closing the **last** `CoreWebView2Controller` shuts the
group down; on a GPU-less server that shutdown takes minutes and the UI thread's next topmost
`SetWindowPos` (every `ToolStripDropDown.Show`) waits in the kernel until it is gone. Dan observed it
directly: 6 browser processes on open, 2 after close (browser + crashpad), both vanish at the moment
the freeze ends. Closing a non-last WebUI window is harmless; with the status-column Finance Overview
pane live (a permanent controller) it never happens — which is why removing that hidden pane in
Bug 20756 surfaced this. Hang-dump signature: main thread `win32u!NtUserSetWindowPos` under
`ToolStripDropDown.ApplyTopMost`, no callback frame, all other threads waiting.

**Ruled out along the way (don't revisit):** sweeps/EDISubmit/DatabaseMonitor/menu handlers (config
checks); AnimateWindow/drop shadows/hook DLLs (resolved stack); WinForms dispose ordering (round 1,
PR 3483, retested identical); dashboard work continuing after close (freeze outlasts the load);
Today-specific content (Reports window triggers it too when last); WDDM RDP driver (console repro).

**Fix shape (approved):** a hidden keep-alive WebView2 created at MDI load and never disposed, behind
setting *WebView2 - Keep browser alive for the session* (default Yes); optional *WebView2 - Software
Rendering* (default No, `--disable-gpu --disable-gpu-compositing --disable-features=CalculateNativeWinOcclusion`).
Same card 20864 / branch `feature/20864-webui-close-freezes-next-menu` / worktree `C:\Work\nc-20864`.
Collateral defects logged as separate Bugs (StatusText default instance on pool threads; Today
arrears count always 0; unsuppressed CheckAccess; no cancellation on close; ctlStatusColumn.Closedown
Remove-then-Dispose order).

**Why:** three rounds of plausible theories failed before Dan's controlled tests (last-window,
pane-live, process counts) settled it — mechanism-level inference from a kernel wait is not enough;
insist on the discriminating experiment before coding again.

**How to apply:** for any "app hangs in SetWindowPos/ShowWindow after closing a WebView2" report,
check the msedgewebview2.exe count first. Dump-reading gotchas: open with Debug with Mixed; Managed
ID 0 everywhere = managed engine failed (symbol server / mscordacwks); Modules "Symbol loading
disabled by Include/Exclude setting" = Symbols page in "Load only specified modules" mode.

**Not the only 11.19 freeze (2026-09-22):** a permanent hang with the main thread in SystemEvents.OnUserPreferenceChanged -> Control.Invoke is a different bug - phantom MDIContainer forms built on pool threads. See [[ncompass-1119-freeze-userpreferencechanged]] (Bug 21319) before reaching for the WebView2 explanation.
