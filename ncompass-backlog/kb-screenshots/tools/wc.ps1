<#
  wc.ps1 list <hwnd>                         child windows: hwnd|class|visible|x,y,w,h (relative to the window)|text
  wc.ps1 click <hwnd>                        BM_CLICK (button, radio, tick box)
  wc.ps1 clicktext <root> <text> [class]     BM_CLICK on the visible child with that text
  wc.ps1 combo <hwnd> <item>                 selects a combo item and raises SelectedIndexChanged
  wc.ps1 type <hwnd> <text>                  posts the characters (newline = Enter)
  wc.ps1 key <hwnd> <vk>                     posts a key press
  wc.ps1 clickat <hwnd> <screenX> <screenY>  posts a left click to that window at a screen point
  wc.ps1 rect <hwnd>                         screen rectangle x,y,w,h
#>
param([Parameter(Mandatory, Position = 0)] [string] $Command, [Parameter(Position = 1, ValueFromRemainingArguments)] [string[]] $Rest)
$ErrorActionPreference = 'Stop'
if (-not ('WC' -as [type])) { Add-Type -Path "$PSScriptRoot\winctl.cs" }
switch ($Command) {
  'list' { [WC]::List([int64]$Rest[0]) }
  'click' { [WC]::Click([int64]$Rest[0]) }
  'clicktext' { $h = [WC]::ByText([int64]$Rest[0], $Rest[1], $(if ($Rest.Count -gt 2) { $Rest[2] } else { '' })); if ($h -eq [IntPtr]::Zero) { throw "no '$($Rest[1])'" }; [WC]::Click([int64]$h) }
  'combo' { [WC]::Combo([int64]$Rest[0], $Rest[1]) }
  'type' { [WC]::Type([int64]$Rest[0], ($Rest[1] -replace '\\n', "`n")) }
  'key' { [WC]::Key([int64]$Rest[0], [int]$Rest[1]) }
  'clickat' { [WC]::ClickAt([int64]$Rest[0], [int]$Rest[1], [int]$Rest[2]) }
  'rect' { [WC]::Rect([int64]$Rest[0]) }
  'focus' { [WC]::Focus([int64]$Rest[0]) }
  'settext' { [WC]::SetText([int64]$Rest[0], $Rest[1]) }
  'lbselect' { [WC]::ListSelect([int64]$Rest[0], $Rest[1]) }
  'postclick' { [WC]::PostClick([int64]$Rest[0]) }
  'postclicktext' { $h = [WC]::ByText([int64]$Rest[0], $Rest[1], $(if ($Rest.Count -gt 2) { $Rest[2] } else { '' })); if ($h -eq [IntPtr]::Zero) { throw "no '$($Rest[1])'" }; [WC]::PostClick([int64]$h) }
  default { throw "Unknown $Command" }
}
