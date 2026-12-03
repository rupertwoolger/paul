<#
  Marks up a screenshot for the KB: red outlines, numbered badges and arrows, numbered to match the page's steps.
  annotate.ps1 -Src <in.png> -Dst <out.png> -Spec <spec.json> [-CropX -CropY -CropW -CropH]

  spec.json is a list of marks, coordinates in the image's pixels:
    [ {"box": [x, y, w, h], "badge": [x, y, "1"]},
      {"arrow": [fromX, fromY, toX, toY]},
      {"badge": [x, y, "2"]} ]
  Keep a badge just outside its box, clear of what it marks. Number them in the order the page's steps use them.
#>
param([Parameter(Mandatory)] [string]$Src, [Parameter(Mandatory)] [string]$Dst, [string]$Spec = '',
      [int]$CropX = 0, [int]$CropY = 0, [int]$CropW = 0, [int]$CropH = 0)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$red = [Drawing.Color]::FromArgb(255, 220, 30, 30)
$img = [Drawing.Image]::FromFile($Src)
$w = if ($CropW -gt 0) { $CropW } else { $img.Width - $CropX }
$h = if ($CropH -gt 0) { $CropH } else { $img.Height - $CropY }
$bmp = New-Object Drawing.Bitmap($w, $h)
$g = [Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAlias'
$g.DrawImage($img, (New-Object Drawing.Rectangle(0, 0, $w, $h)), (New-Object Drawing.Rectangle($CropX, $CropY, $w, $h)), [Drawing.GraphicsUnit]::Pixel)
$marks = if ($Spec) { Get-Content $Spec -Raw | ConvertFrom-Json } else { @() }
foreach ($m in $marks) {
  if ($m.box) { $g.DrawRectangle((New-Object Drawing.Pen($red, 3)), [int]$m.box[0], [int]$m.box[1], [int]$m.box[2], [int]$m.box[3]) }
  if ($m.arrow) {
    $p = New-Object Drawing.Pen($red, 4); $p.CustomEndCap = New-Object Drawing.Drawing2D.AdjustableArrowCap(4, 4)
    $g.DrawLine($p, [int]$m.arrow[0], [int]$m.arrow[1], [int]$m.arrow[2], [int]$m.arrow[3])
  }
  if ($m.badge) {
    $x = [int]$m.badge[0]; $y = [int]$m.badge[1]
    $g.FillEllipse((New-Object Drawing.SolidBrush($red)), $x - 13, $y - 13, 26, 26)
    $g.DrawEllipse((New-Object Drawing.Pen([Drawing.Color]::White, 2)), $x - 13, $y - 13, 26, 26)
    $sf = New-Object Drawing.StringFormat; $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
    $g.DrawString([string]$m.badge[2], (New-Object Drawing.Font('Segoe UI', 11, [Drawing.FontStyle]::Bold)), [Drawing.Brushes]::White, (New-Object Drawing.RectangleF(($x - 13), ($y - 12), 26, 26)), $sf)
  }
}
$bmp.Save($Dst, [Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $img.Dispose()
"saved $Dst ($w x $h)"
