using System; using System.Runtime.InteropServices; using Accessibility; using System.Collections.Generic; using System.Threading;
// Opens a menu path ("eBusiness>Digital Signatures>Send for Signature...") on a window through MSAA: the first name is
// found anywhere under the window, each next one under the item before it, after that item's drop-down is opened.
public static class NCMenu {
  [DllImport("oleacc.dll")] static extern int AccessibleObjectFromWindow(IntPtr h, uint id, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out object o);
  [DllImport("oleacc.dll")] static extern int AccessibleChildren(IAccessible p, int start, int count, [Out] object[] kids, out int got);
  static IAccessible FromWindow(IntPtr h) { Guid g = new Guid("618736E0-3C3D-11CF-810C-00AA00389B71"); object o; AccessibleObjectFromWindow(h, 0xFFFFFFFC, ref g, out o); return (IAccessible)o; }
  static List<IAccessible> Kids(IAccessible a) { var r = new List<IAccessible>(); int n = 0; try { n = a.accChildCount; } catch { } if (n == 0) return r; object[] k = new object[n]; int got; AccessibleChildren(a, 0, n, k, out got); for (int i = 0; i < got; i++) { var x = k[i] as IAccessible; if (x != null) r.Add(x); } return r; }
  static string Name(IAccessible a) { try { return (a.get_accName(0) ?? "").Replace("&", ""); } catch { return ""; } }
  static IAccessible FindDeep(IAccessible a, string name, int depth) {
    foreach (var k in Kids(a)) { if (string.Equals(Name(k), name, StringComparison.OrdinalIgnoreCase)) return k; }
    if (depth <= 0) return null;
    foreach (var k in Kids(a)) { var f = FindDeep(k, name, depth - 1); if (f != null) return f; }
    return null;
  }
  public static string Open(long hwnd, string path) {
    IAccessible current = FromWindow(new IntPtr(hwnd));
    string[] parts = path.Split('>');
    for (int i = 0; i < parts.Length; i++) {
      IAccessible next = null;
      for (int t = 0; t < 20 && next == null; t++) { next = FindDeep(current, parts[i].Trim(), i == 0 ? 6 : 2); if (next == null) Thread.Sleep(250); }
      if (next == null) return "not found: " + parts[i];
      next.accDoDefaultAction(0);
      Thread.Sleep(700);
      current = next;
    }
    return "opened " + path;
  }
}
