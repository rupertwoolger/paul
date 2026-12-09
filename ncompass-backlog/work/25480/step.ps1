# Card 25480 - one interactive step on our running NCompass (pid in nc-pid.txt). Windows PowerShell 5.1.
param([string]$Do, [string]$A = '', [string]$B = '', [int]$X = 0, [int]$Y = 0)
. 'C:\Users\RupertWoolger\.claude\ncompass-backlog\work\25480\ui25480.ps1' *> $null
$p = 75616
$main = MainWin $p
function Hw($e) { [IntPtr]$e.Current.NativeWindowHandle }
switch ($Do) {
  'shotmain' { Shot $main $A }
  'shotform' { $f = WaitForm $p $A 5; Shot $f $B }
  'menu' { "menu=$(Menu $p ($A -split '\|'))" }
  'listsel' { $f = WaitForm $p $A 5; $c = ById $f $A; "idx=$([Shot25480]::SelectString((Hw $c), $B, $true))" }
  'combosel' { $f = WaitForm $p $A 5; $c = ById $f $A; "idx=$([Shot25480]::SelectString((Hw $c), $B, $false))" }
  'click' { $f = WaitForm $p $A 5; $c = ById $f $B; [Shot25480]::ClickAt((Hw $c), $X, $Y); 'clicked' }
  'press' { $f = WaitForm $p $A 5; $c = ById $f $B; PressAsync $c; "pressed $([bool]$c)" }
  'settext' { $f = WaitForm $p $A 5; $c = ById $f $B; SetText $c $X; 'set' }
  'dialogs' { foreach ($d in @(Dialogs $p)) { "[$($d.Current.Name)] $(DlgText $d)" } }
  'dlgpress' { foreach ($d in @(Dialogs $p)) { "pressed=$(PressName $d $A)" } }
  'rect' { $f = WaitForm $p $A 5; $c = ById $f $B; $r = $c.Current.BoundingRectangle; $fr = $f.Current.BoundingRectangle; "ctl=$($r.X),$($r.Y),$($r.Width),$($r.Height) form=$($fr.X),$($fr.Y)" }
}
