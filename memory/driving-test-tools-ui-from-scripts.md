---
name: driving-test-tools-ui-from-scripts
description: "Clicking through Test Tools from a script - UI Automation sees only panes, mixed-DPI coordinates, covered windows; PrintWindow captures; only click while Rupert is away"
metadata:
  node_type: memory
  type: reference
  originSessionId: bc43ac65-3f8a-4b9e-9e88-5e778cc46b72
  modified: 2026-11-02T17:44:08.196Z
---

Driving Test Tools 1.24 (WinForms 4.6.2, 32-bit) from a script on Rupert's PC, 2 Nov 2026 (card 23495):

- **UI Automation is no use here.** From pwsh 7 and from Windows PowerShell 5.1, every element is a `Pane`, and the AutomationId is a window handle, not the control name. No list items, buttons or menu items can be read.
- **Coordinates:** the window sits on a monitor at a different scale. Call `SetThreadDpiAwarenessContext(-4)` (per-monitor v2) in the script's thread first. pwsh's process awareness cannot be changed. Without it, `GetWindowRect`, `SetCursorPos` and `CopyFromScreen` disagree.
- **Capturing:** `PrintWindow(hwnd, hdc, 2)` captures the window even when it is covered. `CopyFromScreen` only captures what is on top.
- **Clicking:** a real mouse click goes to whatever window is on top at that point. `SetForegroundWindow` is refused while Rupert is using another window.
  - One click-through right-clicked into his other window instead of Test Tools.
  - So click only when he is away, or ask him to click.
- **Finding the menu:** the queue's right-click menu is a top-level window of the process, class `WindowsForms10.Window.20808.*`.
- Scripts: the 23495 session scratchpad (`w32.ps1`, `step2.ps1`, `pw.ps1`).

Related: [[smoke-launch-before-tester-handover]], [[headless-edge-screenshots]].

**23 Nov 2026 (22959):** never host NCompass.exe inside a custom probe exe. The 22959 agent loaded NCompass into its own `nc22959probe.exe`, so NCompass's sockets (Caller Display falls back to `Listen()` on TCP 28001 when 127.0.0.1:28001 refuses) belonged to a new exe path, and Windows Firewall put up a prompt that dimmed Rupert's screen and blocked other agents' input. Launch the real built NCompass.exe and drive it from outside (UIA / PrintWindow).

**24 Nov 2026 (menu check):** NCompass desktop menus sort items alphabetically within each separator group (not code order), so never count Down-arrow presses. UI Automation sees only panes on the menus - read items through MSAA (`triage-tmp\menucheck-1124\msaa.ps1` + `msaa.cs`, 32-bit PowerShell). `win.ps1 capture` is not DPI-aware (crops on the scaled monitor); use `triage-tmp\menucheck-1124\cap.ps1` + `cap.cs`. A "missing menu item" report from key-counting was wrong (Product Feeds was there).
