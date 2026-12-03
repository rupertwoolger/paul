'use strict';
// Static refusal rules for `sql-check`. Only a single read-only SELECT (optionally led by WITH) passes;
// the database validation (sp_describe_first_result_set) runs only after these rules pass.

const BANNED = ['INSERT', 'UPDATE', 'DELETE', 'MERGE', 'EXEC', 'EXECUTE', 'DROP', 'ALTER', 'CREATE', 'TRUNCATE',
  'GRANT', 'REVOKE', 'DENY', 'BACKUP', 'RESTORE', 'DBCC', 'SHUTDOWN', 'KILL', 'USE', 'GO', 'INTO', 'WAITFOR',
  'BULK', 'OPENROWSET', 'OPENDATASOURCE', 'OPENQUERY', 'OPENXML', 'DECLARE', 'SET', 'BEGIN', 'COMMIT', 'ROLLBACK',
  'RECONFIGURE', 'SETUSER', 'READTEXT', 'WRITETEXT', 'UPDATETEXT'];
// Not available on SQL Server 2012 (the customer floor): 2016+ / 2017+ / 2022+ syntax.
const NOT_ON_2012 = [
  [/\bSTRING_SPLIT\s*\(/i, 'STRING_SPLIT (2016)'], [/\bSTRING_AGG\s*\(/i, 'STRING_AGG (2017)'], [/\bTRIM\s*\(/i, 'TRIM (2017)'],
  [/\bCONCAT_WS\s*\(/i, 'CONCAT_WS (2017)'], [/\bTRANSLATE\s*\(/i, 'TRANSLATE (2017)'], [/\bOPENJSON\b/i, 'OPENJSON (2016)'],
  [/\b(JSON_VALUE|JSON_QUERY|JSON_MODIFY|JSON_OBJECT|JSON_ARRAY|ISJSON)\s*\(/i, 'JSON functions (2016)'],
  [/\bAT\s+TIME\s+ZONE\b/i, 'AT TIME ZONE (2016)'], [/\bSTRING_ESCAPE\s*\(/i, 'STRING_ESCAPE (2016)'],
  [/\b(GREATEST|LEAST)\s*\(/i, 'GREATEST/LEAST (2022)'], [/\b(DATETRUNC|DATE_BUCKET|GENERATE_SERIES)\s*\(/i, 'DATETRUNC/DATE_BUCKET/GENERATE_SERIES (2022)'],
  [/\bAPPROX_COUNT_DISTINCT\s*\(/i, 'APPROX_COUNT_DISTINCT (2019)'], [/\bDATEDIFF_BIG\s*\(/i, 'DATEDIFF_BIG (2016)'],
];

// Blank out comments, string literals and quoted identifiers so keywords inside them do not count
// (and keywords hidden in comments cannot slip a second statement past the checks).
function maskSql(sql) {
  let out = '';
  let i = 0;
  const s = String(sql);
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (c === '-' && n === '-') { const j = s.indexOf('\n', i); const end = j < 0 ? s.length : j; out += ' '.repeat(end - i); i = end; }
    else if (c === '/' && n === '*') {
      let depth = 1, j = i + 2;
      while (j < s.length && depth > 0) { if (s[j] === '/' && s[j + 1] === '*') { depth++; j += 2; } else if (s[j] === '*' && s[j + 1] === '/') { depth--; j += 2; } else j++; }
      if (depth > 0) return { error: 'unterminated /* comment' };
      out += ' '.repeat(j - i); i = j;
    } else if (c === "'" || ((c === 'N' || c === 'n') && n === "'" && !/[A-Za-z0-9_]/.test(s[i - 1] || ''))) {
      let j = c === "'" ? i + 1 : i + 2;
      for (;;) {
        if (j >= s.length) return { error: 'unterminated string literal' };
        if (s[j] === "'" && s[j + 1] === "'") { j += 2; continue; }
        if (s[j] === "'") { j++; break; }
        j++;
      }
      out += "''" + ' '.repeat(Math.max(0, j - i - 2)); i = j;
    } else if (c === '[' || c === '"') {
      const close = c === '[' ? ']' : '"';
      let j = i + 1;
      for (;;) {
        if (j >= s.length) return { error: 'unterminated quoted identifier' };
        if (s[j] === close && s[j + 1] === close) { j += 2; continue; }
        if (s[j] === close) { j++; break; }
        j++;
      }
      out += 'q' + ' '.repeat(j - i - 1); i = j;
    } else { out += c; i++; }
  }
  return { masked: out };
}

// -> { ok: true, sql } or { ok: false, reason }
function checkSqlText(sql) {
  const text = String(sql || '').replace(/^﻿/, '');
  if (!text.trim()) return { ok: false, reason: 'empty query' };
  const m = maskSql(text);
  if (m.error) return { ok: false, reason: m.error };
  let masked = m.masked.trim();
  // One optional trailing semicolon; any other ; means a batch.
  masked = masked.replace(/;\s*$/, '');
  if (masked.includes(';')) return { ok: false, reason: 'more than one statement (;-separated batch)' };
  const first = /^\s*([A-Za-z]+)/.exec(masked);
  if (!first || !/^(SELECT|WITH)$/i.test(first[1])) return { ok: false, reason: 'must start with SELECT or WITH' };
  const words = masked.toUpperCase().match(/[A-Z_][A-Z0-9_@#$]*/g) || [];
  for (const w of words) {
    if (BANNED.includes(w)) return { ok: false, reason: `${w} is not allowed - read-only SELECT only` + (w === 'INTO' ? ' (no SELECT INTO)' : '') };
    if (/^(SP|XP)_/.test(w)) return { ok: false, reason: `${w}: procedure calls are not allowed` };
  }
  for (const [re, what] of NOT_ON_2012) if (re.test(masked)) return { ok: false, reason: `${what} does not run on SQL Server 2012` };
  // A second top-level SELECT not joined by UNION/EXCEPT/INTERSECT is a second statement.
  let depth = 0;
  const tokens = masked.match(/\(|\)|[A-Za-z_][A-Za-z0-9_]*/g) || [];
  let prev = [], topSelects = 0;
  for (const t of tokens) {
    if (t === '(') depth++;
    else if (t === ')') depth--;
    else {
      const u = t.toUpperCase();
      if (u === 'SELECT' && depth === 0) {
        topSelects++;
        const p1 = prev[prev.length - 1], p2 = prev[prev.length - 2];
        const joined = ['UNION', 'EXCEPT', 'INTERSECT'].includes(p1) || (p1 === 'ALL' && p2 === 'UNION');
        // CTE bodies sit inside parentheses, so a WITH query's main SELECT is its first top-level one.
        if (topSelects > 1 && !joined) return { ok: false, reason: 'more than one statement (two top-level SELECTs)' };
      }
      if (depth === 0) prev.push(u);
    }
    if (depth < 0) return { ok: false, reason: 'unbalanced parentheses' };
  }
  if (depth !== 0) return { ok: false, reason: 'unbalanced parentheses' };
  if (topSelects === 0) return { ok: false, reason: 'no top-level SELECT (a WITH must end in a SELECT)' };
  return { ok: true, sql: text.trim().replace(/;\s*$/, '') };
}

module.exports = { checkSqlText, maskSql };
