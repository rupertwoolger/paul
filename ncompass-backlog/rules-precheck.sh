#!/usr/bin/env bash
# Mechanical pre-check of the lines a branch ADDS, before the rules checker runs (Rupert, 18 Nov 2026).
# Usage: rules-precheck.sh <worktree> <target ref, e.g. origin/releases/1120> [head ref, default HEAD]
# Prints file:line: rule: text for each hit and exits 1 if there are any; 0 when clean; 2 on bad usage.
# Every hit must be fixed, or justified in the report (e.g. XNamespace + "Name" is XML name building).
set -u
wt="${1:-}"; target="${2:-}"; head="${3:-HEAD}"
if [ -z "$wt" ] || [ -z "$target" ]; then echo "usage: rules-precheck.sh <worktree> <target ref>"; exit 2; fi
cd "$wt" || exit 2
git diff -U0 "$target"..."$head" -- '*.vb' | awk -v tgt="$target" -v hd="$head" '
  /^\+\+\+ / { f = substr($0, 7); next }
  /^@@/ { prevxml = 0; match($0, /\+[0-9]+/); ln = substr($0, RSTART + 1, RLENGTH - 1) - 1; next }
  /^\+/ {
    ln++; l = substr($0, 2)
    if (l ~ /^[ \t]*Partial .*Class / && prevxml)    { print f ":" ln ": XML comment above a partial class (BC42314) - use plain comments: " l; hits++ }
    prevxml = (l ~ /^[ \t]*'"'"''"'"''"'"'/)
    if (l ~ /^[ \t]*'"'"'/) next                      # comment line
    if (f ~ /\.Designer\.vb$/) next                   # designer code is generated
    if (l ~ /"[ \t]*(&|\+)[^=]|(&|\+)[ \t]*"|&=[ \t]*["A-Za-z]|"[^"]*"[ \t]*&[ \t]*$|^[ \t]*&[ \t]*"/) { print f ":" ln ": concatenation - use $\"...\" interpolation: " l; hits++ }
    if (l ~ /(^|[^"])""([^"]|$)/)                     { print f ":" ln ": empty string literal - use String.Empty: " l; hits++ }
    if (l ~ /Exit (Sub|Property)/)                    { print f ":" ln ": Exit Sub/Property - use Return: " l; hits++ }
    if (l ~ /Replace\(.*"'"'"'".*"'"'"''"'"'"/)       { print f ":" ln ": hand-rolled quote escape - use CleanString: " l; hits++ }
    if (l ~ /New SqlParameter\(/)                     { print f ":" ln ": hand-built SqlParameter - use SqlFields: " l; hits++ }
    if (l ~ /IsValidEmail\(/)                       { print f ":" ln ": modGlobal.IsValidEmail is a fake - use EmailAddressText: " l; hits++ }
    if (l ~ /ZQA_StockLocation_CurrentLocationCodes/ && l !~ /[Ww][Hh][Ee][Rr][Ee].*(SpecificItemCode|PalletCode)[ \t]*=/ && l !~ /EnsureQuery\(/) { print f ":" ln ": ZQA_StockLocation_CurrentLocationCodes not filtered to one item/pallet - never join it into a list; read StockLocationHistory with ROW_NUMBER() (#24432): " l; hits++ }  }
  END { while (("git diff --name-only --diff-filter=A " tgt "..." hd " -- Libraries/NCompassLib/" | getline nf) > 0) if (nf ~ /^Libraries\/NCompassLib\/[^\/]+\.vb$/) { print nf ": new file in the NCompassLib root - put it in a folder"; hits++ }
        if (hits > 0) { print hits " hit(s)"; exit 1 } else { print "PRECHECK CLEAN"; exit 0 } }'
