$ErrorActionPreference = 'Stop'
$W = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work'
$ac = [IO.File]::ReadAllText("$W\22110-ac-v9-answered.md")
function Rep([string]$old, [string]$new) {
  $n = ([regex]::Matches($script:ac, [regex]::Escape($old))).Count
  if ($n -ne 1) { throw "expected 1 match, got $n for: $($old.Substring(0, [Math]::Min(80, $old.Length)))" }
  $script:ac = $script:ac.Replace($old, $new)
}

# Preamble
$p0 = $ac.IndexOf('_Updated 8 Oct 2026 (evening)')
$p1 = $ac.IndexOf('**Purpose**')
if ($p0 -lt 0) { throw 'preamble not found' }
$ac = $ac.Substring(0, $p0) + @'
_Updated 8 Oct 2026 (evening): Ben answered Q35-Q42, the points raised by the final independent review. **The specification is complete: no questions remain open.** Every decision is listed under &quot;Decided at spec review&quot;, and smaller clarifications are marked **(new)** or **(Fable)** under &quot;Decisions taken&quot;. The Create screen and Configuration mock-ups are still to be redrawn for the branch and date changes (Q27, Q28, Q36)._

'@ + $ac.Substring($p1)

# Open questions -> none
$o0 = $ac.IndexOf('**Open questions**')
$o1 = $ac.IndexOf('**Decided at spec review (7 and 8 Oct 2026)**')
if ($o0 -lt 0 -or $o1 -lt $o0) { throw 'open questions block not found' }
$ac = $ac.Substring(0, $o0) + "**Open questions** - none.`n`n" + $ac.Substring($o1)

# Q33 decided: the engineer cannot change (Q35); NCM cancel is allowed (Q39)
Rep 'Notes, contact details and the engineer can still be changed.' 'Notes and contact details can still be changed; the engineer and carrier cannot (Q35).'
Rep '  - A person **cancelling** it on the desktop or NCM sees the warning' '  - A person **cancelling** it on the desktop sees the warning'
Rep 'and must release the tray first.' 'and must release the tray first. Cancelling on NCM is allowed (Q39).'

# Q35-Q42 decided, after Q34
Rep '- **Q26. The Picking Job Removed Item Enquiry**' @'
- **Q35. The engineer and the carrier cannot change** while a field call holds a tray. This includes the diary's drag and drop. The change is refused with the Q29 warning.
- **Q36. Default dates:** two lockable settings. **Default dispatch date** is Today or Tomorrow, default Today. **Default delivery range** is Today or Tomorrow, applied to both From and To, default Tomorrow.
- **Q37. Branch filter default:** the branch the operative is working in, chosen at login. It is locked when the existing &quot;lock branch to default&quot; setting is on; there are no new settings. Only field calls for that branch, its stock, and bins and trays locked to that branch or to no branch, are used.
- **Q38. Re-dating a field call that holds a tray:**
  - a web order amendment and an NCM reschedule go ahead as automatic routes (Q34), and the tray stays with the field call;
  - the customer's Delivery Tracker reschedule is refused, with &quot;This delivery cannot be rescheduled online - please contact us&quot;.
- **Q39. Cancelling on NCM is allowed.** A driver whose customer is not in must be able to cancel the call. It follows Q34: the tray stays assigned with what is in it, and the field call shows on the removals list as &quot;tray still holds items&quot;.
- **Q40. Removing or adding items by other routes:** removing a line from the field call's sale or order is refused with the Q29 warning while the tray is in use. NCM can still remove items and add items sold on site, because it is used on the day of delivery.
- **Q41. Cancelling a whole tray picking job** on the desktop records the built-in reason **Job cancelled** for each field call still on it, against the operator who cancelled it. It does not hold the field call back, and a tray that still holds items is flagged as usual.
- **Q42. Moving to another tray (Q30):** the new tray must pass the same checks as Scan trays. It must be a tray, not in use by another field call, have nothing recorded in it and not be expired. It must also be big enough for the field call; an unranked tray takes anything.
- **Q26. The Picking Job Removed Item Enquiry**
'@

# Settings table: single default date -> two settings (Q36)
Rep '| Tray picking - default date, and its lock | _Tools &gt; Configuration_ | Today, not locked |' "| Tray picking - default dispatch date, and its lock | _Tools &gt; Configuration_ | Today, not locked |`n| Tray picking - default delivery range, and its lock | _Tools &gt; Configuration_ | Tomorrow, not locked |"

[IO.File]::WriteAllText("$W\22110-ac-v10.md", $ac, (New-Object Text.UTF8Encoding($false)))
"v10: $($ac.Length) chars; images " + ([regex]::Matches($ac, '!\[[^\]]*\]\(').Count)
