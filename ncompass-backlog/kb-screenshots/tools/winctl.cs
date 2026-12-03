using System; using System.Runtime.InteropServices; using System.Text; using System.Collections.Generic; using System.Threading;
// Drives WinForms controls with window messages only (no real mouse or keyboard), for the KB screenshots.
public static class WC {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EnumProc p, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr GetParent(IntPtr h);
  [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, string l);
  [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool ScreenToClient(IntPtr h, ref POINT p);
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint t);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
  static string Text(IntPtr h) { var s = new StringBuilder(1024); GetWindowText(h, s, 1024); return s.ToString(); }
  static string Cls(IntPtr h) { var s = new StringBuilder(256); GetClassName(h, s, 256); return s.ToString(); }
  public static List<IntPtr> All(IntPtr root) { var r = new List<IntPtr>(); EnumChildWindows(root, (h, l) => { r.Add(h); return true; }, IntPtr.Zero); return r; }
  public static string List(long root) {
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    RECT w; GetWindowRect(new IntPtr(root), out w);
    var sb = new StringBuilder();
    foreach (var h in All(new IntPtr(root))) { RECT r; GetWindowRect(h, out r); string c = Cls(h); int i = c.IndexOf(".app"); if (i > 0) c = c.Substring(0, i).Replace("WindowsForms10.", "");
      sb.AppendLine(h + "|" + c + "|" + (IsWindowVisible(h) ? "v" : "-") + "|" + (r.L - w.L) + "," + (r.T - w.T) + "," + (r.R - r.L) + "," + (r.B - r.T) + "|" + Text(h).Replace("\r", " ").Replace("\n", " ")); }
    return sb.ToString();
  }
  public static IntPtr ByText(long root, string text, string cls) {
    foreach (var h in All(new IntPtr(root))) if (IsWindowVisible(h) && Text(h).Replace("&", "") == text && (cls == "" || Cls(h).Contains(cls))) return h;
    return IntPtr.Zero;
  }
  public static string Click(long h) { SendMessage(new IntPtr(h), 0x00F5, IntPtr.Zero, IntPtr.Zero); return "clicked " + h; } // BM_CLICK
  public static string Combo(long hw, string item) {
    var h = new IntPtr(hw);
    int idx = SendMessage(h, 0x0158, new IntPtr(-1), item).ToInt32(); // CB_FINDSTRINGEXACT
    if (idx < 0) return "no item " + item;
    SendMessage(h, 0x014E, new IntPtr(idx), IntPtr.Zero); // CB_SETCURSEL
    int id = GetDlgCtrlID(h);
    SendMessage(GetParent(h), 0x0111, new IntPtr((1 << 16) | (id & 0xFFFF)), h); // WM_COMMAND CBN_SELCHANGE
    return "selected " + item + " at " + idx;
  }
  public static string Type(long hw, string text) {
    var h = new IntPtr(hw);
    foreach (char ch in text.Replace("\r\n", "\n")) { PostMessage(h, 0x0102, new IntPtr(ch == '\n' ? '\r' : ch), new IntPtr(1)); Thread.Sleep(15); } // WM_CHAR
    return "typed " + text.Length;
  }
  public static string Key(long hw, int vk) {
    var h = new IntPtr(hw); long scan = MapVirtualKey((uint)vk, 0);
    PostMessage(h, 0x0100, new IntPtr(vk), new IntPtr(1 | (scan << 16))); Thread.Sleep(50);
    PostMessage(h, 0x0101, new IntPtr(vk), new IntPtr((long)(1 | (scan << 16) | (3L << 30))));
    return "key " + vk;
  }
  // A left click at a point given relative to the top-level window passed (screen pixels), posted to the child at that point.
  public static string ClickAt(long target, int screenX, int screenY) {
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    var h = new IntPtr(target); var p = new POINT { X = screenX, Y = screenY }; ScreenToClient(h, ref p);
    var lp = new IntPtr((p.Y << 16) | (p.X & 0xFFFF));
    PostMessage(h, 0x0200, IntPtr.Zero, lp); PostMessage(h, 0x0201, new IntPtr(1), lp); Thread.Sleep(60); PostMessage(h, 0x0202, IntPtr.Zero, lp);
    return "clicked at " + p.X + "," + p.Y;
  }
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool attach);
  [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr h);
  // Keyboard focus within the target's own thread, without bringing its window to the front.
  public static string Focus(long hw) {
    var h = new IntPtr(hw); uint pid; uint tid = GetWindowThreadProcessId(h, out pid); uint me = GetCurrentThreadId();
    AttachThreadInput(me, tid, true); var prev = SetFocus(h); AttachThreadInput(me, tid, false);
    return "focus " + hw + " (was " + prev + ")";
  }
  public static string ListSelect(long hw, string item) {
    var h = new IntPtr(hw);
    int idx = SendMessage(h, 0x01A2, new IntPtr(-1), item).ToInt32(); // LB_FINDSTRINGEXACT
    if (idx < 0) return "no item " + item;
    SendMessage(h, 0x0186, new IntPtr(idx), IntPtr.Zero); // LB_SETCURSEL
    int id = GetDlgCtrlID(h);
    PostMessage(GetParent(h), 0x0111, new IntPtr((1 << 16) | (id & 0xFFFF)), h); // WM_COMMAND LBN_SELCHANGE
    return "selected " + item;
  }
  public static string PostClick(long h) { PostMessage(new IntPtr(h), 0x00F5, IntPtr.Zero, IntPtr.Zero); return "posted click " + h; } // BM_CLICK, never blocks
  public static string SetText(long hw, string text) { SendMessage(new IntPtr(hw), 0x000C, IntPtr.Zero, text); return "settext " + hw; } // WM_SETTEXT
  public static string Rect(long h) { SetThreadDpiAwarenessContext(new IntPtr(-4)); RECT r; GetWindowRect(new IntPtr(h), out r); return r.L + "," + r.T + "," + (r.R - r.L) + "," + (r.B - r.T); }
}
