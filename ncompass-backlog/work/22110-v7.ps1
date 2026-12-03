$ErrorActionPreference = 'Stop'
$H = 'C:\Users\RupertWoolger\.claude\ncompass-backlog'
$ac = [IO.File]::ReadAllText("$H\work\22110-ac-current.html")
function Rep([string]$old, [string]$new) {
  $n = ([regex]::Matches($script:ac, [regex]::Escape($old))).Count
  if ($n -ne 1) { throw "expected 1 match, got $n for: $($old.Substring(0, [Math]::Min(80, $old.Length)))" }
  $script:ac = $script:ac.Replace($old, $new)
}

# 1. Preamble
$pre0 = $ac.IndexOf('_Updated 8 Oct 2026 after two final reviews:_')
$pre1 = $ac.IndexOf('**Purpose**')
$ac = $ac.Substring(0, $pre0) + @'
_Updated 8 Oct 2026 (afternoon) with Ben's answers to Q27-Q32, which are now under "Decided at spec review". Those answers raised two new questions, **Q33** and **Q34**, at the end. Both are about how the new field call lock fits with cancelling and with the routes that change a field call automatically._

_Smaller clarifications are marked **(new)** or **(Fable)** under &quot;Decisions taken&quot;. Everything already decided is listed under &quot;Decided at spec review&quot;._

'@ + $ac.Substring($pre1)

# 2. Section 1 filters
Rep '| Date type | Dispatch, Delivery |' "| Branch | Your branches | Only field calls picked from this branch are included, using its stock, bins and trays. Defaults to the default branch in configuration (Q27). |`n| Date type | Dispatch, Delivery |"
Rep 'Delivery takes only the field calls scheduled on the date. |' 'Delivery takes the field calls scheduled in the From - To range. |'
Rep '| Date | Today, Tomorrow | See Q28 for what Tomorrow means on a Friday. |' "| Date (Dispatch) | A date, default today | Every field call not yet complete whose dispatch date is on or before this date (Q28). |`n| From - To (Delivery) | A date range, default tomorrow to tomorrow | Field calls scheduled for delivery between the two dates. Tomorrow is the next calendar day, whatever the day of the week and including bank holidays (Q28). |"
Rep '- It is picked from the branch the scanner is working in (Q27).' '- It is picked from the branch chosen in the Branch filter (Q27).'

# 3. Open questions -> Q33, Q34
$o0 = $ac.IndexOf('**Open questions**')
$o1 = $ac.IndexOf('**Decided at spec review (7 and 8 Oct 2026)**')
if ($o0 -lt 0 -or $o1 -lt $o0) { throw 'open questions block not found' }
$ac = $ac.Substring(0, $o0) + @'
**Open questions** - raised by the answers to Q29 and Q31. Please answer under each one, as before.

- **Q33. The field call lock (Q29) and cancelling (Q31) disagree.** Q29 locks a field call once it has a tray: it cannot be edited, and it cannot be cancelled until the tray is released. Q31's accepted answer allows cancelling: the tray stays assigned and shows on the removals list as "tray still holds items" until it is emptied. Which should win, and what exactly does the lock cover?
  - _Recommended:_
    - _the lock stops people **editing** the field call: adding or removing items, changing quantities, its dates, branch or carrier. These would make the tray contents wrong. Notes, contact details and the engineer can still be changed;_
    - _a person **cancelling** it on the desktop or NCM sees Ben's warning, "Field Call is in the picking process, the tray needs to be released before the field call can be cancelled", and must release the tray first;_
    - _**completing** it is allowed, as Q31 says: what is recorded in the tray goes with the field call and the tray is freed;_
    - _Q31's "cancel allowed, tray shown on the removals list" then applies only to the automatic routes in Q34._
- **Q34. Routes that change a field call with nobody watching.** Several routes cancel or change field calls automatically, and NCompass sends nearly all of them through one cancellation routine:
  - order cancellation on the desktop;
  - a cancelled web order arriving on import;
  - the on-stop auto-cancel;
  - an NCM cancellation, applied by the background sweep.

  None of these can show a warning, so a lock that refuses them fails in the background. A cancelled web order would fail to import, an NCM cancellation would retry on every sweep, and nobody would be told. A refused order cancellation would leave the order and its field call out of step.
  - _Recommended: automatic routes are **not** refused. They go ahead and follow Q31: the tray stays assigned with what is in it, and the field call shows on the removals list as "tray still holds items" until someone empties it with Release tray. The Today alert counts it, so it is seen._

'@ + $ac.Substring($o1)

# 4. Decided at spec review: Q23 superseded, Q27-Q32 added
Rep '- **Q23. Dates:** Delivery takes only the chosen date, as elsewhere in WAS. An overdue field call further along the route may wait for the next job.' '- **Q23. Dates:** _superseded by Q28_ - Delivery now takes a From - To range. An overdue field call further along the route may still wait for the next job.'
Rep '- **Q26. The Picking Job Removed Item Enquiry**' @'
- **Q27. Branch:** a Branch filter on the Create screen, defaulting to the default branch in configuration. Only field calls picked from that branch are included, using its stock, bins and trays.
- **Q28. Dates:** Dispatch defaults to today and includes every field call not yet complete whose dispatch date is today or earlier. Delivery takes a From - To date range, defaulting to tomorrow, whatever the day of the week and including bank holidays. This replaces Q23's single date.
- **Q29. A field call with a tray is locked.** It cannot be edited until its tray is released. The warning reads: "Field Call is in the picking process, the tray needs to be released before the field call can be cancelled." What the lock covers is Q33 and Q34.
- **Q30. Releasing the tray of a field call that is picked and waiting:** both choices are offered. **Move to another tray**: scan a new tray, and the items and the field call move to it, and the field call stays picked. **Put back**: each item goes back to a bin, and the field call returns to be picked again.
- **Q31. Completing or cancelling while the tray holds items:**
  - completing treats whatever is still recorded in the tray as gone with the field call, and frees the tray;
  - cancelling is allowed, but the tray stays assigned and shows on the removals list as "tray still holds items" until someone empties it with Release tray;
  - the same applies to both kinds of stock.

  How this fits the Q29 lock is Q33.
- **Q32. Field calls waiting for stock** stay on the removals list under Items not available, and count in the NCompass Today alert. Whoever picks needs to know the field call was due today, so it can be moved or cancelled and the customer told.
- **Q26. The Picking Job Removed Item Enquiry**
'@

[IO.File]::WriteAllText("$H\work\22110-ac-v7.md", $ac, (New-Object Text.UTF8Encoding($false)))
"v7 written: $($ac.Length) chars (was $((Get-Item "$H\work\22110-ac-current.html").Length))"
"images: " + ([regex]::Matches($ac, '!\[[^\]]*\]\(').Count)
