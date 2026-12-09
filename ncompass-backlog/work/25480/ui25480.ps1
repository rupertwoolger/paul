# Card 25480 - UI helpers for the screenshot run (Windows PowerShell 5.1, 64-bit). Dot-sourced by run-25480.ps1.
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing, System.Windows.Forms
if (-not ('Shot25480' -as [type])) {
Add-Type -ReferencedAssemblies System.Drawing, Accessibility -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.Runtime.InteropServices;
public static class Shot25480 {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  public static void PostClick(IntPtr h) { PostMessage(h, 0x00F5, IntPtr.Zero, IntPtr.Zero); }
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr p, EnumProc f, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
  public static string Cls(IntPtr h) { var b = new System.Text.StringBuilder(256); GetClassName(h, b, 256); return b.ToString(); }
  public static string Txt(IntPtr h) { var b = new System.Text.StringBuilder(4096); GetWindowText(h, b, 4096); return b.ToString(); }
  [DllImport("user32.dll")] public static extern IntPtr GetParent(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, string l);
  [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
  // Select the item starting with text in a ListBox (list=true) or ComboBox, then tell WinForms it changed (LBN/CBN_SELCHANGE)
  public static int SelectString(IntPtr h, string text, bool list) {
    int idx = (int)SendMessage(h, list ? 0x018Cu : 0x014Du, (IntPtr)(-1), text);
    if (idx < 0) return idx;
    IntPtr w = (IntPtr)((GetDlgCtrlID(h) & 0xFFFF) | (1 << 16));
    SendMessage(GetParent(h), 0x0111, w, h);
    return idx;
  }
  // Left click at a point in the window's client area
  public static void ClickAt(IntPtr h, int x, int y) {
    IntPtr lp = (IntPtr)((y << 16) | (x & 0xFFFF));
    PostMessage(h, 0x0201, (IntPtr)1, lp); PostMessage(h, 0x0202, IntPtr.Zero, lp);
  }
  public static void SetText(IntPtr h, string s) { SendMessage(h, 0x000C, IntPtr.Zero, s); }
  public static int TabCount(IntPtr h) { return (int)SendMessage(h, 0x1304, IntPtr.Zero, IntPtr.Zero); }
  [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr h, uint id, ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  [DllImport("oleacc.dll")] static extern int AccessibleChildren(Accessibility.IAccessible p, int start, int n, [Out] object[] kids, out int got);
  // MSAA: the WinForms menus are not in the UI Automation tree here, but their MSAA items are. Runs the default action
  // (open / click) of the first item named label (ignoring &, spaces and dots) under the window's client object.
  public static string AccDo(IntPtr h, string label) {
    Guid iid = new Guid("618736E0-3C3D-11CF-810C-00AA00389B71"); object o;
    if (AccessibleObjectFromWindow(h, 0xFFFFFFFC, ref iid, out o) != 0) return "no-acc";
    return Walk((Accessibility.IAccessible)o, Norm(label), 0);
  }
  public static string AccList(IntPtr h) {
    Guid iid = new Guid("618736E0-3C3D-11CF-810C-00AA00389B71"); object o;
    if (AccessibleObjectFromWindow(h, 0xFFFFFFFC, ref iid, out o) != 0) return "";
    var sb = new System.Text.StringBuilder(); ListNames((Accessibility.IAccessible)o, 0, sb); return sb.ToString();
  }
  static void ListNames(Accessibility.IAccessible a, int depth, System.Text.StringBuilder sb) {
    if (depth > 3) return; int n = 0; try { n = a.accChildCount; } catch { return; } if (n <= 0) return;
    var kids = new object[n]; int got; if (AccessibleChildren(a, 0, n, kids, out got) != 0) return;
    for (int i = 0; i < got; i++) { var k = kids[i] as Accessibility.IAccessible; string name = null;
      try { name = k != null ? k.get_accName(0) : a.get_accName(kids[i]); } catch { }
      if (!string.IsNullOrEmpty(name)) sb.Append(name).Append(" | "); if (k != null) ListNames(k, depth + 1, sb); }
  }
  static string Norm(string s) { return (s ?? "").Replace("&", "").Replace(" ", "").Replace(".", "").ToLowerInvariant(); }
  static string Walk(Accessibility.IAccessible a, string want, int depth) {
    if (depth > 4) return null;
    int n = 0; try { n = a.accChildCount; } catch { return null; }
    if (n <= 0) return null;
    var kids = new object[n]; int got; if (AccessibleChildren(a, 0, n, kids, out got) != 0) return null;
    for (int i = 0; i < got; i++) {
      var k = kids[i] as Accessibility.IAccessible; string name = null;
      try { name = k != null ? k.get_accName(0) : a.get_accName(kids[i]); } catch { }
      if (Norm(name) == want) { try { if (k != null) k.accDoDefaultAction(0); else a.accDoDefaultAction(kids[i]); return "ok"; } catch (Exception e) { return "err " + e.Message; } }
    }
    // nearest match first: only go deeper when no item at this level has the name
    for (int i = 0; i < got; i++) { var k = kids[i] as Accessibility.IAccessible; if (k != null) { var r = Walk(k, want, depth + 1); if (r != null) return r; } }
    return null;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string s);
  [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint p);
  [DllImport("kernel32.dll")] static extern IntPtr VirtualAllocEx(IntPtr p, IntPtr a, uint s, uint t, uint pr);
  [DllImport("kernel32.dll")] static extern bool VirtualFreeEx(IntPtr p, IntPtr a, uint s, uint t);
  [DllImport("kernel32.dll")] static extern bool ReadProcessMemory(IntPtr p, IntPtr a, byte[] b, uint s, out IntPtr r);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  // WinForms control Name of a window in another process (WM_GETCONTROLNAME), without UI Automation
  public static string Name(IntPtr h, uint pid) {
    uint msg = RegisterWindowMessage("WM_GETCONTROLNAME");
    IntPtr proc = OpenProcess(0x0008 | 0x0010 | 0x0020 | 0x0400, false, pid);
    if (proc == IntPtr.Zero) return "";
    IntPtr mem = VirtualAllocEx(proc, IntPtr.Zero, 1024, 0x1000 | 0x2000, 0x04);
    string s = "";
    try { IntPtr r; if (SendMessageTimeout(h, msg, (IntPtr)1024, mem, 0x0002, 500, out r) != IntPtr.Zero) { var b = new byte[1024]; IntPtr n; ReadProcessMemory(proc, mem, b, 1024, out n); s = System.Text.Encoding.Unicode.GetString(b).Split('\0')[0]; } }
    finally { VirtualFreeEx(proc, mem, 0, 0x8000); CloseHandle(proc); }
    return s;
  }
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc f, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  public static IntPtr[] Tops(uint pid) { var l = new System.Collections.Generic.List<IntPtr>(); EnumWindows((h, x) => { uint p; GetWindowThreadProcessId(h, out p); if (p == pid && IsWindowVisible(h)) l.Add(h); return true; }, IntPtr.Zero); return l.ToArray(); }
  public static IntPtr[] Kids(IntPtr p) { var l = new System.Collections.Generic.List<IntPtr>(); EnumChildWindows(p, (h, x) => { l.Add(h); return true; }, IntPtr.Zero); return l.ToArray(); }
  public static void Save(IntPtr h, string path) {
    RECT r; GetWindowRect(h, out r);
    int w = r.R - r.L, ht = r.B - r.T; if (w <= 0 || ht <= 0) return;
    using (var bmp = new Bitmap(w, ht, PixelFormat.Format32bppArgb)) {
      using (var g = Graphics.FromImage(bmp)) { IntPtr dc = g.GetHdc(); bool ok = PrintWindow(h, dc, 2); g.ReleaseHdc(dc);
        if (!ok) g.CopyFromScreen(r.L, r.T, 0, 0, new Size(w, ht)); }
      bmp.Save(path, ImageFormat.Png);
    }
  }
}
'@
}
$script:W = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\25480'
$script:AE = [System.Windows.Automation.AutomationElement]
$script:TS = [System.Windows.Automation.TreeScope]
New-Item -ItemType Directory -Force "$script:W\shots" | Out-Null

function Log([string]$s) { $l = "$(Get-Date -Format HH:mm:ss) $s"; try { [IO.File]::AppendAllText("$script:W\run3.log", "$l`r`n") } catch { }; Write-Host $l }
function PidCond([int]$p) { New-Object System.Windows.Automation.PropertyCondition($script:AE::ProcessIdProperty, $p) }
# Win32, not a UIA search of the desktop root: that waits on every other window on the desktop and can hang
function TopWins([int]$p) { @([Shot25480]::Tops([uint32]$p) | ForEach-Object { try { $script:AE::FromHandle($_) } catch { } } | Where-Object { $_ }) }
# WinForms controls only, found through their window handles: a UIA Descendants search also walks the WebView2
# dashboards inside the MDI window and can hang for minutes.
function FormsKids($root) {
  if (-not $root) { return @() }
  $h = [IntPtr]$root.Current.NativeWindowHandle
  if ($h -eq [IntPtr]::Zero) { return @() }
  @([Shot25480]::Kids($h) | Where-Object { [Shot25480]::Cls($_) -like 'WindowsForms10*' })
}
function ById($root, [string]$id) {
  if (-not $root) { return $null }
  $p = [uint32]$root.Current.ProcessId
  foreach ($k in FormsKids $root) {
    if ([Shot25480]::Name($k, $p) -eq $id) { try { return $script:AE::FromHandle($k) } catch { return $null } }
  }
  $null
}
function ByName($root, [string]$name) {
  if (-not $root) { return $null }
  $root.FindFirst($script:TS::Descendants, (New-Object System.Windows.Automation.PropertyCondition($script:AE::NameProperty, $name)))
}
# Forms have no UIA AutomationId, so the main window is the top window holding the MDI client, and a form is found
# through a control it holds (named in the designer), walking up to the window just under the MDI client.
function MainWin([int]$p) {
  foreach ($h in [Shot25480]::Tops([uint32]$p)) { foreach ($k in [Shot25480]::Kids($h)) { if ([Shot25480]::Cls($k) -like '*MDICLIENT*') { return $script:AE::FromHandle($h) } } }
  $null
}
function FormOf($ctl) {
  if (-not $ctl) { return $null }
  $h = [IntPtr]$ctl.Current.NativeWindowHandle
  while ($h -ne [IntPtr]::Zero) {
    $par = [Shot25480]::GetParent($h)
    if ($par -eq [IntPtr]::Zero -or [Shot25480]::Cls($par) -like '*MDICLIENT*') { return $script:AE::FromHandle($h) }
    $h = $par
  }
  $null
}
function WaitId([int]$p, [string]$id, [int]$secs = 20) {
  $end = (Get-Date).AddSeconds($secs)
  while ((Get-Date) -lt $end) {
    if ($id -eq 'MDIContainer') { $m = MainWin $p; if ($m) { return $m } }
    else { foreach ($w in TopWins $p) { if ($w.Current.ClassName -ne '#32770') { $e = ById $w $id; if ($e) { return $e } } } }
    Start-Sleep -Milliseconds 500
  }
  $null
}
function WaitForm([int]$p, [string]$ctlId, [int]$secs = 20) { FormOf (WaitId $p $ctlId $secs) }
function Dialogs([int]$p) { TopWins $p | Where-Object { $_.Current.ClassName -eq '#32770' } }
function DlgText($d) {
  (@([Shot25480]::Kids([IntPtr]$d.Current.NativeWindowHandle)) | Where-Object { [Shot25480]::Cls($_) -eq 'Static' } | ForEach-Object { [Shot25480]::Txt($_) } | Where-Object { $_ }) -join ' / '
}
function Press($e) {
  if (-not $e) { return $false }
  try { $e.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); return $true } catch { return $false }
}
function PressName($root, [string]$pattern) {
  if ($root.Current.ClassName -eq '#32770') {
    foreach ($k in [Shot25480]::Kids([IntPtr]$root.Current.NativeWindowHandle)) { if ([Shot25480]::Cls($k) -eq 'Button' -and [Shot25480]::Txt($k) -match $pattern) { [Shot25480]::PostClick($k); return $true } }
    return $false
  }
  $c = New-Object System.Windows.Automation.PropertyCondition($script:AE::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
  foreach ($b in @($root.FindAll($script:TS::Descendants, $c))) { if ($b.Current.Name -match $pattern) { return (Press $b) } }
  $false
}
function PressAsync($e) { if ($e) { [Shot25480]::PostClick([IntPtr]$e.Current.NativeWindowHandle) } }
function SetText($e, [string]$v) { $e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($v) }
function SelectItem($root, [string]$name) {
  $i = ByName $root $name
  if (-not $i) { return $false }
  try { $i.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select(); return $true } catch { return $false }
}
function ComboPick($combo, [string]$name) {
  try { $combo.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Expand() } catch { }
  Start-Sleep -Milliseconds 600
  $ok = SelectItem $combo $name
  try { $combo.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern).Collapse() } catch { }
  $ok
}
function Shot($e, [string]$name) {
  if (-not $e) { Log "shot $name skipped - no element"; return }
  $h = [IntPtr]$e.Current.NativeWindowHandle
  [Shot25480]::Save($h, "$script:W\shots\$name.png"); Log "shot $name"
}
# Opens a menu path in the MDI window, e.g. Menu $p 'Administration','Product Feeds...'
function FindMenuItem($roots, [string]$label) {
  $want = ($label -replace '[\s&\.]', '').ToLower()
  $c = New-Object System.Windows.Automation.PropertyCondition($script:AE::ControlTypeProperty, [System.Windows.Automation.ControlType]::MenuItem)
  foreach ($r in $roots) { foreach ($m in @($r.FindAll($script:TS::Descendants, $c))) { if ((($m.Current.Name -replace '[\s&\.]', '').ToLower()) -eq $want) { return $m } } }
  $null
}
function Popups([int]$p) { $m = MainWin $p; @(TopWins $p | Where-Object { $_.Current.ClassName -ne '#32770' -and (-not $m -or $_.Current.NativeWindowHandle -ne $m.Current.NativeWindowHandle) }) }
function MenuBar([int]$p) {
  ById (MainWin $p) 'MainMenu1'
}
function Menu([int]$p, [string[]]$path) {
  $bar = MenuBar $p
  if (-not $bar) { Log 'menu: no menu bar found'; return $false }
  $r = [Shot25480]::AccDo([IntPtr]$bar.Current.NativeWindowHandle, $path[0])
  if ($r -ne 'ok') { Log "menu: '$($path[0])' $r"; return $false }
  $main = MainWin $p
  for ($i = 1; $i -lt $path.Count; $i++) {
    Start-Sleep -Milliseconds 900
    $r = $null
    foreach ($h in [Shot25480]::Tops([uint32]$p)) {
      if ($h -eq [IntPtr]$main.Current.NativeWindowHandle -or [Shot25480]::Cls($h) -eq '#32770') { continue }
      $r = [Shot25480]::AccDo($h, $path[$i]); if ($r -eq 'ok') { break }
    }
    if ($r -ne 'ok') { Log "menu: '$($path[$i])' not found under '$($path[$i - 1])' ($r)"; foreach ($h in [Shot25480]::Tops([uint32]$p)) { if ($h -ne [IntPtr]$main.Current.NativeWindowHandle) { Log "  popup: $([Shot25480]::AccList($h))" } }; return $false }
  }
  $true
}
