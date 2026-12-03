# Splices the 21742 schema steps into SchemaChanges.vb byte-wise (BOM + mixed line endings: never read/split/rejoin).
param([string]$File = "C:\Work\nc-schema\Libraries\NCompassLib\DatabaseMigration\SchemaChanges.vb")

$utf8 = New-Object System.Text.UTF8Encoding($false)
$bytes = [System.IO.File]::ReadAllBytes($File)

# Anchor: the end of ApplySchemaChanges_6300 immediately before the commented template.
$anchorText = "        End Select`r`n`r`n        Return -999`r`n    End Function`r`n`r`n    ' When needed copy this and change the numbers!"
$anchor = $utf8.GetBytes($anchorText)

function Find-Bytes([byte[]]$hay, [byte[]]$needle) {
    $hits = @()
    for ($i = 0; $i -le $hay.Length - $needle.Length; $i++) {
        if ($hay[$i] -ne $needle[0]) { continue }
        $ok = $true
        for ($j = 1; $j -lt $needle.Length; $j++) { if ($hay[$i + $j] -ne $needle[$j]) { $ok = $false; break } }
        if ($ok) { $hits += $i }
    }
    return $hits
}

$hits = Find-Bytes $bytes $anchor
if ($hits.Count -ne 1) { throw "Expected exactly one anchor, found $($hits.Count)" }
$pos = $hits[0]

$insertText = @"
            Case 6367
                ' #21742 - when a bin count last stamped this Bin+SKU line; NULL = never counted (a stock take never sets it)
                If AddColumn("StockBinContents", "LastCountedDateTime", ColumnType.JET_DateTime, True, String.Empty) Then
                    Return updateStepToApply + 1
                End If
            Case 6368
                ' #21742 - who posted the last bin count of this Bin+SKU line; NULL = never counted
                If AddColumn("StockBinContents", "LastCountedBySalespersonCode", ColumnType.JET_Long, True, String.Empty) Then
                    Return updateStepToApply + 1
                End If
            Case 6369
                ' #21742 - the bin quantity before the last count overwrote it; NULL = never counted
                If AddColumn("StockBinContents", "LastCountedQtyBefore", ColumnType.JET_Currency, True, String.Empty) Then
                    Return updateStepToApply + 1
                End If
            Case 6370
                ' #21742 - shared recount queue raised from Bin Overview / the warehouse app; ListedItemCode NULL = the whole bin; open = Completed and Cancelled both NULL
                If CreateTable("StockBinRecountRequest", "
CREATE TABLE StockBinRecountRequest (
Code bigint NOT NULL,
StockLocationCode bigint NOT NULL,
ListedItemCode bigint NULL,
RequestedBySalespersonCode bigint NULL,
RequestedDateTime datetime NOT NULL,
CompletedBySalespersonCode bigint NULL,
CompletedDateTime datetime NULL,
CancelledBySalespersonCode bigint NULL,
CancelledDateTime datetime NULL
)") Then
                    Return updateStepToApply + 1
                End If
            Case 6371
                ' #21742 - reason code stored against a stock adjustment (BINCOUNT for a bin count reconciliation); NULL = none
                If AddColumn("SC_Adjust", "Reason", ColumnType.JET_Text, True, String.Empty, 50) Then
                    Return updateStepToApply + 1
                End If
            Case 6372
                ' #21742 - who posted the stock adjustment; NULL = not recorded (legacy stock check / stock count callers)
                If AddColumn("SC_Adjust", "SalespersonCode", ColumnType.JET_Long, True, String.Empty) Then
                    Return updateStepToApply + 1
                End If
            Case 6373
                ' #21742 - Replenish At: a bin whose count is at or below this is low and needs refilling; NULL = no low-stock warning (bins only)
                If AddColumn("StockLocation", "ReplenishAt", ColumnType.JET_Currency, True, String.Empty) Then
                    Return updateStepToApply + 1
                End If

"@
$insertText = $insertText -replace "`r?`n", "`r`n"
$insert = $utf8.GetBytes($insertText)

$out = New-Object byte[] ($bytes.Length + $insert.Length)
[Array]::Copy($bytes, 0, $out, 0, $pos)
[Array]::Copy($insert, 0, $out, $pos, $insert.Length)
[Array]::Copy($bytes, $pos, $out, $pos + $insert.Length, $bytes.Length - $pos)
[System.IO.File]::WriteAllBytes($File, $out)
Write-Output "Inserted $($insert.Length) bytes at $pos; file now $($out.Length) bytes"
