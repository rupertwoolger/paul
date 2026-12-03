<#
  23689 KB screenshots - UI helper for NCompass windows (Windows PowerShell 5.1).
  ui.ps1 menu <mainHwnd> "<Top>Sub>Item>"           opens a menu path (runs the MSAA part in 32-bit PowerShell)
  ui.ps1 windows <pid>                               top-level and MDI child windows of the process (title, hwnd, rect)
  ui.ps1 set <hwnd> <automationId> <value>           types a value into a text box
  ui.ps1 select <hwnd> <automationId> <itemText>     picks an item in a combo box
  ui.ps1 press <hwnd> <automationId>                 presses a button, or selects a radio button / tick box
  ui.ps1 rects <hwnd> <automationId>,<id2>,...       control bounds, relative to the window, in screen pixels
  ui.ps1 cap <hwnd> <file.png>                       the window only, DPI aware (PrintWindow full content)
  ui.ps1 cell <hwnd> <gridId> <row> <col> <value>    types into a DataGridView cell
#>
param([Parameter(Mandatory, Position = 0)] [string] $Command, [Parameter(Position = 1, ValueFromRemainingArguments)] [string[]] $Rest)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
if ($Command -eq 'menu') {
  if ([IntPtr]::Size -ne 4) { & C:\Windows\SysWOW64\WindowsPowerShell\v1.0\powershell.exe -NoProfile -ExecutionPolicy Bypass -File $PSCommandPath menu @Rest; return }
  Add-Type -ReferencedAssemblies Accessibility -Path "$here\menu.cs"
  [NCMenu]::Open([int64]$Rest[0], $Rest[1]); return
}
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Drawing, System.Windows.Forms
if (-not ('ShotWin' -as [type])) {
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Runtime.InteropServices; using System.Drawing; using System.Text; using System.Collections.Generic;
public static class ShotWin {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr hdc, uint f);
  [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  public static string Text(IntPtr h) { var s = new StringBuilder(512); GetWindowText(h, s, 512); return s.ToString(); }
  public static string Cls(IntPtr h) { var s = new StringBuilder(256); GetClassName(h, s, 256); return s.ToString(); }
  public static List<string> Windows(int pid) {
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    var r = new List<string>();
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p != pid || !IsWindowVisible(h)) return true;
      RECT a; GetWindowRect(h, out a); r.Add("top|" + h + "|" + Cls(h) + "|" + Text(h) + "|" + a.L + "," + a.T + "," + (a.R - a.L) + "," + (a.B - a.T));
      EnumChildWindows(h, (c, l2) => { if (Cls(c).Contains("MDICLIENT")) { EnumChildWindows(c, (m, l3) => { if (IsWindowVisible(m) && Text(m).Length > 0 && GetParentOf(m) == c) { RECT b; GetWindowRect(m, out b); r.Add("mdi|" + m + "|" + Cls(m) + "|" + Text(m) + "|" + b.L + "," + b.T + "," + (b.R - b.L) + "," + (b.B - b.T)); } return true; }, IntPtr.Zero); } return true; }, IntPtr.Zero);
      return true; }, IntPtr.Zero);
    return r;
  }
  [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
  static IntPtr GetParentOf(IntPtr h) { return GetParent(h); }
  public static string Capture(long hw, string file) {
    SetThreadDpiAwarenessContext(new IntPtr(-4)); var h = new IntPtr(hw); RECT r; GetWindowRect(h, out r); int w = r.R - r.L, ht = r.B - r.T;
    using (var bmp = new Bitmap(w, ht)) using (var g = Graphics.FromImage(bmp)) { var hdc = g.GetHdc(); PrintWindow(h, hdc, 2); g.ReleaseHdc(hdc); bmp.Save(file, System.Drawing.Imaging.ImageFormat.Png); }
    return w + "x" + ht;
  }
}
"@
}
[void][ShotWin]::SetThreadDpiAwarenessContext([IntPtr]-4)
function Root($h) { [System.Windows.Automation.AutomationElement]::FromHandle([IntPtr][int64]$h) }
function ById($root, $id) {
  $c = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::AutomationIdProperty, $id)
  $e = $root.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $c)
  if (-not $e) { throw "No control '$id'" }
  $e
}
switch ($Command) {
  'windows' { [ShotWin]::Windows([int]$Rest[0]) }
  'set' {
    $e = ById (Root $Rest[0]) $Rest[1]
    $e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($Rest[2])
    "set $($Rest[1])"
  }
  'select' {
    $e = ById (Root $Rest[0]) $Rest[1]
    $exp = $null
    if ($e.TryGetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern, [ref]$exp)) { $exp.Expand(); Start-Sleep -Milliseconds 400 }
    $c = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, $Rest[2])
    $item = $e.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $c)
    if (-not $item) { if ($exp) { $exp.Collapse() }; throw "No item '$($Rest[2])' in $($Rest[1])" }
    $item.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select()
    if ($exp) { Start-Sleep -Milliseconds 200; try { $exp.Collapse() } catch {} }
    "selected $($Rest[2])"
  }
  'press' {
    $e = ById (Root $Rest[0]) $Rest[1]
    $p = $null
    if ($e.TryGetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern, [ref]$p)) { $p.Select() }
    elseif ($e.TryGetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern, [ref]$p)) { $p.Toggle() }
    elseif ($e.TryGetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern, [ref]$p)) { $p.Invoke() }
    else { throw "Cannot press '$($Rest[1])'" }
    "pressed $($Rest[1])"
  }
  'rects' {
    $root = Root $Rest[0]
    $wr = New-Object ShotWin+RECT; [void][ShotWin]::GetWindowRect([IntPtr][int64]$Rest[0], [ref]$wr)
    foreach ($id in $Rest[1].Split(',')) {
      $b = (ById $root $id).Current.BoundingRectangle
      "$id|$([int]($b.X - $wr.L))|$([int]($b.Y - $wr.T))|$([int]$b.Width)|$([int]$b.Height)"
    }
  }
  'cell' {
    $grid = ById (Root $Rest[0]) $Rest[1]
    $rows = $grid.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition) | Where-Object { $_.Current.ControlType -eq [System.Windows.Automation.ControlType]::Custom -or $_.Current.Name -like 'Row *' }
    $row = @($rows)[[int]$Rest[2]]
    $cells = $row.FindAll([System.Windows.Automation.TreeScope]::Children, [System.Windows.Automation.Condition]::TrueCondition)
    $cell = @($cells | Where-Object { $_.Current.Name -notlike 'Row *' -and $_.Current.Name -notlike '*Header*' })[[int]$Rest[3]]
    $cell.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($Rest[4])
    "cell set: $($cell.Current.Name)"
  }
  'cap' { [ShotWin]::Capture([int64]$Rest[0], $Rest[1]) }
  default { throw "Unknown command $Command" }
}
