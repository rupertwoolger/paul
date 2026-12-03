$ErrorActionPreference = 'Stop'
$W = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work'
$ac = [IO.File]::ReadAllText("$W\22110-ac-v8.md")
function Rep([string]$old, [string]$new) {
  $n = ([regex]::Matches($script:ac, [regex]::Escape($old))).Count
  if ($n -ne 1) { throw "expected 1 match, got $n for: $($old.Substring(0, [Math]::Min(80, $old.Length)))" }
  $script:ac = $script:ac.Replace($old, $new)
}

# Preamble
$p0 = $ac.IndexOf('_Updated 8 Oct 2026 (late afternoon)')
$p1 = $ac.IndexOf('**Purpose**')
if ($p0 -lt 0) { throw 'preamble not found' }
$ac = $ac.Substring(0, $p0) + @'
_Updated 8 Oct 2026 (evening) after a final independent review against the code, using the Fable model. It found nothing that needs rethinking, but it did find eight points a developer would otherwise have to guess. They are **Q35-Q42** at the end, each with a recommended answer, so they can be agreed in one pass. The review also corrected four places where the text no longer matched the decisions: sections 9, 10 and 12, and the Rules._

_Smaller clarifications are marked **(new)** or **(Fable)** under &quot;Decisions taken&quot;. Everything already decided is listed under &quot;Decided at spec review&quot;._

'@ + $ac.Substring($p1)

# Section 9: Q30 placeholder -> decided behaviour
Rep @'
- **A field call that is picked and waiting to go** needs a decision: Q30.
  - _Earlier versions of this spec said it keeps its picked status and only the link is removed._
  - _That contradicts step 4, where the tray can only be released once it is empty._
'@ @'
- **A field call that is picked and waiting to go** offers two choices (Q30):
  - **Move to another tray:** scan the new tray. The items and the field call move to it, and the field call stays picked. The new tray must pass the same checks as Scan trays (Q42).
  - **Put back:** each item goes back to a bin as in step 2, and the field call returns to be picked again.
'@

# Section 10: agree with Q16 now that the field call is locked
Rep 'Today SLAM ticks every item of a fully picked field call, however it is opened. For tray-picked field calls it ticks only what is recorded in the tray (Q29).' 'SLAM ticks every item (Q16). A field call cannot change while it holds a tray (Q29, Q33), so what is recorded in the tray is the whole field call.'
Rep ' See Q29 for a field call that has changed since it was picked.' ' A field call cannot change while it holds a tray (Q29, Q33).'

# Section 12 and Rules: cancel keeps a tray that still holds items
Rep '- is completed or cancelled. This already happens today. See Q31 for a field call whose tray still holds items when this happens.' '- is completed (Q31), or is cancelled while nothing is recorded in the tray. A person cannot cancel it while the tray is in use (Q33). A field call cancelled by an automatic route while its tray holds items keeps the tray until it is emptied with Release tray (Q31, Q34).'
Rep '  - by its field call being completed or cancelled;' '  - by its field call being completed, or cancelled with nothing left in the tray (Q31, Q33, Q34);'

# Open questions -> Q35-Q42
$o0 = $ac.IndexOf('**Open questions** - none.')
if ($o0 -lt 0) { throw 'open questions marker not found' }
$ac = $ac.Remove($o0, '**Open questions** - none.'.Length).Insert($o0, @'
**Open questions** - raised by the final independent review against the code. Each has a recommended answer; &quot;Agreed&quot; under each is enough.

- **Q35. The engineer and the carrier are one field.** Q33 locks the carrier but lets the engineer change. In NCompass they are the same field: a carrier is a salesperson flagged as a carrier, and the field call's carrier comes from its engineer. _Recommended: an engineer change is allowed only from one van engineer to another. Any change that would alter the carrier is refused with the Q29 warning. This includes the diary's drag and drop and moving a field call to another day there._
- **Q36. Default dates in the Settings table.** It still has a single "default date: Today", which cannot express Dispatch = today and Delivery = tomorrow to tomorrow (Q28). _Recommended: two lockable settings: **default dispatch date** (Today or Tomorrow, default Today) and **default delivery range** (Today or Tomorrow, applied to both From and To, default Tomorrow). The Create screen and Configuration mock-ups are redrawn to match._
- **Q37. Which default branch (Q27).** WAS already knows the branch each operative is working in (chosen at login, defaulting to the configured branch), and has a setting that locks it. _Recommended: the Branch filter defaults to that working branch. It is locked when the existing "lock branch to default" setting is on, so no new settings are needed. Only field calls for that branch, its stock, and bins and trays locked to that branch or to no branch, are used._
- **Q38. Re-dating a field call that holds a tray.** Three routes can change its date besides the desktop: a web order amendment, the customer's own Delivery Tracker reschedule, and an NCM reschedule. _Recommended: a web order amendment goes ahead (automatic, as Q34) and the tray stays with the field call. The Delivery Tracker and NCM reschedules are refused: NCM shows the Q29 warning, and the customer sees "This delivery cannot be rescheduled online - please contact us"._
- **Q39. Cancelling from NCM.** Q33 refuses a person cancelling. On NCM the engineer's cancel is recorded first and applied later by the background sweep, which Q34 lets through. _Recommended: refuse it when NCM sends it, with the Q29 warning shown on the device. The sweep only applies cancellations recorded before the field call got its tray._
- **Q40. Removing or adding items by other routes.** Items can also come off a field call when a line is removed from its sale or order, when an engineer removes one on NCM, and when NCM adds items sold on site. _Recommended: all of these are refused while the tray is in use, with the Q29 warning. So sales staff cannot remove a line from an order whose field call is in a tray until the tray is released; the release notes will say so._
- **Q41. Cancelling a whole tray picking job on the desktop (Q20).** Each field call still on the job needs a reason on the removals list. _Recommended: a built-in reason **Job cancelled**, recorded against the operator who cancelled it. It does not hold the field call back, and a tray that still holds items is flagged as usual._
- **Q42. Moving to another tray (Q30).** _Recommended: the new tray must pass the same checks as Scan trays: it is a tray, it is not in use by another field call, nothing is recorded in it, and it has not expired. It must also be big enough for the field call (an unranked tray takes anything)._
'@)

[IO.File]::WriteAllText("$W\22110-ac-v9.md", $ac, (New-Object Text.UTF8Encoding($false)))
"v9: $($ac.Length) chars; images " + ([regex]::Matches($ac, '!\[[^\]]*\]\(').Count)
