---
name: ncompass-1119-freeze-userpreferencechanged
description: "11.19 total freeze (Bug 21319, symptom card 21185) - root cause is AddressOf MDIContainer.HaltForLicenceSuspension evaluated on thread-pool threads building phantom MDI forms; VB default instances are per thread; how the WOW64 hang dump was read with ClrMD; what was delivered and what was deliberately not done"
metadata: 
  node_type: memory
  type: project
  originSessionId: 4cfab330-94cc-4da0-9cc8-31d975e85a45
  modified: 2026-09-22T12:50:49.298Z
---

**Confirmed 2026-09-22 from DF's hang dump** (`Downloads\NCompass_20260922_1046\NCompass.DMP`, releases-1119 test
build, Server 2022, CLR 4.8.9332): main thread blocked in `SystemEvents.OnUserPreferenceChanged ->
WindowsFormsSynchronizationContext.Send -> Control.Invoke`, every other thread idle. Heap held **6 MDIContainer
instances**; the five extras were built on pool threads 7/8/11/14 (+ one exited) and their MenuStrip /
ToolStripDropDownMenus registered SystemEvents handlers bound to those threads. The pending Invoke targeted
thread 11's MarshalingControl - an idle pool worker that never pumps - so the wait never ends.

**Mechanism:** `#20467` (1119 only) added `.OnLicenceSuspended = AddressOf MDIContainer.HaltForLicenceSuspension`
in `TodayController.New` (constructed by the WebView API router inside `Task.Run`, every dashboard request) and
`WebMessage.RefreshData` (classic Today, `Task.Run` from the MDI menu). VB `My.Forms` default instances are
**per thread**, and `AddressOf inst.Method` evaluates `inst` eagerly, so each pool thread that ever served a
request constructed its own MDIContainer. `modStartup` opens the dashboard at every login, so every 11.19 session
was armed; any UserPreferenceChanged broadcast (RDS reconnect/resize, lock/unlock, theme/colour change) then hangs
it. 11.18 is clean: the lines don't exist there and `StatusText`'s `MDIContainer IsNot Nothing` compiles to a field
read (never creates the instance) - Bug 20875's StatusText claim is not the cause of this hang.

**Delivered:** Bug **21319** (New, Owner rhw, FoundIn 1119PR54, CodingVersion 11.19, P1/Critical, Related to
21185/20467/20875, analyser + full analysis attached) with the exact fix: resolve the real MDI form via
`Application.OpenForms` + `BeginInvoke` (pattern `modCustomer.MDIForm_ForInvoke`), make
`HaltForLicenceSuspension` self-marshalling, log/throw-on-dev guard in `MDIContainer.New`, sweep, and a
copilot-instructions rule. The user queues it for backlog-run themselves; no code, no repo-note edit was made in
this session (feature branch 20571 was checked out) - the rule is part of 21319's scope. Nobody commented on
21185; DF has not been told yet.

**Reading a WOW64 dump with ClrMD:** Task-Manager dumps of the x86 exe are 64-bit dumps; ClrMD 3.x reads them as
x64 (PointerSize 8) and refuses the x86 DAC ("Could not find matching DAC"). Copy the file and overwrite the
SystemInfo stream's ProcessorArchitecture (UInt16 at the stream RVA, 9 -> 0); ClrMD then walks heap and main
stack fine, running as an x86 process (`RuntimeIdentifier win-x86`, x86 runtime is installed) with
`_NT_SYMBOL_PATH=srv*<cache>*https://msdl.microsoft.com/download/symbols` so the matching mscordacwks downloads.
No cdb/WinDbg on this machine. Analyser + README + REST create script kept under
`C:\Users\RupertWoolger\.claude\ncompass-backlog\attachments\21319\_x`. `ClrInfo.DacInfo`, `ClrThread.IsBackground`
and `DebugLibraryInfo.Version` do not exist in ClrMD 3.x.

**Why:** three earlier "freeze" theories (WebView2 shutdown, [[ncompass-rds-menu-freeze]]) were plausible but
different; the discriminating fact was the MDIContainer instance count on the heap. Ask for the main-thread stack
from VS first - it named the mechanism in one paste.

**How to apply:** any NCompass hang with `SystemEvents` + `Control.Invoke` on the main thread = a control built off
the UI thread; count MDIContainer instances and map `WindowsFormsSynchronizationContext.destinationThread`. Never
touch a form's default instance (`MDIContainer.X`, `AddressOf MDIContainer.X`) from code that may run on a pool
thread; only `Is Nothing` is safe. See also [[ncompass-devops-link-env]] for the REST card-creation route used.
