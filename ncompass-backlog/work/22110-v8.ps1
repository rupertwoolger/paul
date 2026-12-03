$ErrorActionPreference = 'Stop'
$W = 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work'
$ac = [IO.File]::ReadAllText("$W\22110-ac-v7-answered.md")
function Rep([string]$old, [string]$new) {
  $n = ([regex]::Matches($script:ac, [regex]::Escape($old))).Count
  if ($n -ne 1) { throw "expected 1 match, got $n for: $($old.Substring(0, [Math]::Min(80, $old.Length)))" }
  $script:ac = $script:ac.Replace($old, $new)
}

# Preamble
$p0 = $ac.IndexOf('_Updated 8 Oct 2026 (afternoon)')
$p1 = $ac.IndexOf('**Purpose**')
if ($p0 -lt 0) { throw 'preamble not found' }
$ac = $ac.Substring(0, $p0) + @'
_Updated 8 Oct 2026 (late afternoon): Ben agreed the recommended answers to Q33 and Q34, so **no questions remain open**. Every decision is listed under &quot;Decided at spec review&quot;. Smaller clarifications are marked **(new)** or **(Fable)** under &quot;Decisions taken&quot;._

'@ + $ac.Substring($p1)

# Open questions block -> none
$o0 = $ac.IndexOf('**Open questions**')
$o1 = $ac.IndexOf('**Decided at spec review (7 and 8 Oct 2026)**')
if ($o0 -lt 0 -or $o1 -lt $o0) { throw 'open questions block not found' }
$ac = $ac.Substring(0, $o0) + "**Open questions** - none.`n`n" + $ac.Substring($o1)

# Q29 / Q31 cross-references now resolved
Rep 'What the lock covers is Q33 and Q34.' 'What the lock covers is settled by Q33 and Q34.'
Rep '  How this fits the Q29 lock is Q33.' '  Q33 settles how this fits the Q29 lock: a person cancelling is refused until the tray is released, and only the automatic routes in Q34 cancel with items still in the tray.'

# Q33 / Q34 decided, after Q32
Rep '- **Q26. The Picking Job Removed Item Enquiry**' @'
- **Q33. What the field call lock covers.**
  - It stops people **editing** the field call: adding or removing items, changing quantities, its dates, branch or carrier. Notes, contact details and the engineer can still be changed.
  - A person **cancelling** it on the desktop or NCM sees the warning "Field Call is in the picking process, the tray needs to be released before the field call can be cancelled", and must release the tray first.
  - **Completing** it is allowed (Q31): what is recorded in the tray goes with the field call, and the tray is freed.
- **Q34. Automatic routes are not refused.** These are order cancellation, a cancelled web order on import, the on-stop auto-cancel and an NCM cancellation applied by the sweep. Each goes ahead and follows Q31: the tray stays assigned with what is in it, and the field call shows on the removals list as "tray still holds items" until someone empties it with Release tray. The Today alert counts it.
- **Q26. The Picking Job Removed Item Enquiry**
'@

[IO.File]::WriteAllText("$W\22110-ac-v8.md", $ac, (New-Object Text.UTF8Encoding($false)))
"v8: $($ac.Length) chars; images " + ([regex]::Matches($ac, '!\[[^\]]*\]\(').Count) + "; open-questions none: " + $ac.Contains('**Open questions** - none.')
