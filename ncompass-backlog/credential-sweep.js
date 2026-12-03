// Whole-backlog credential-pattern sweep. No agent, no model tokens - a query plus regexes.
//
// SAFETY: this script must never record a secret. It reports the card id, the pattern that
// matched, and the KEY NAME preceding the value. The value itself is replaced by its length.
// Writing the secret into a findings file would just move the exposure somewhere new.
const fs = require("fs");
const { spawnSync } = require("child_process");

const OUT = "credential-sweep-findings.json";
const run = (args) => {
  const p = spawnSync("devops-link", args, { encoding: "utf8", shell: true, env: process.env, maxBuffer: 64 * 1024 * 1024 });
  return { code: p.status, out: (p.stdout || "").trim() };
};

// Placeholder noise seen on real cards - these are documentation samples, not secrets.
const PLACEHOLDER = /^(x{3,}|\*{3,}|<[^>]*>|\[[^\]]*\]|password|pass|pwd|user|username|test|demo|example|todo|tbc|n\/?a|none|null|yourpassword|changeme|\.{3,}|-+)$/i;

const PATTERNS = [
  ["password",        /\b(pass(?:word)?|pwd)\b\s*[:=]\s*("|')?([^\s"'<>,;)]{3,})/gi, 3],
  ["connection-string",/\b(Data Source|Server|Initial Catalog)\s*=\s*[^;]{2,};[^]{0,200}?\bP(?:ass)?w(?:or)?d\s*=\s*([^;\s]{3,})/gi, 2],
  ["api-key",         /\b(api[_ -]?key|apikey|access[_ -]?key|client[_ -]?secret|secret[_ -]?key)\b\s*[:=]\s*("|')?([^\s"'<>,;)]{6,})/gi, 3],
  ["auth-token",      /\b(auth[_ -]?token|bearer|authtoken|access[_ -]?token)\b\s*[:=]?\s*("|')?([A-Za-z0-9._\-+\/=]{16,})/gi, 3],
  ["basic-auth",      /\bAuthorization\s*:\s*(Basic|Bearer)\s+([A-Za-z0-9._\-+\/=]{10,})/gi, 2],
  ["soap-credential", /<(?:\w+:)?(Password|Pwd|Secret|Token)>([^<]{3,})<\//gi, 2],
  ["pan-16",          /\b(?:\d[ -]?){15}\d\b/g, 0],
  ["cvv-with-card",   /\b(security\s*code|cvv|cv2|card\s*code)\b\s*[:=]?\s*(\d{3,4})\b/gi, 2],
];

const ids = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
console.log("sweeping " + ids.length + " cards");
const findings = [];
let done = 0, errors = 0;

for (const id of ids) {
  const r = run(["get", String(id)]);
  done++;
  if (r.code !== 0) { errors++; continue; }
  let text = r.out;
  try { const j = JSON.parse(text); text = j.markdown || text; } catch (_) {}
  const hits = [];
  for (const [name, re, valGroup] of PATTERNS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const value = valGroup ? (m[valGroup] || "") : m[0];
      if (!value || PLACEHOLDER.test(value.trim())) continue;
      if (name === "pan-16") { const d = value.replace(/\D/g, ""); if (!luhn(d)) continue; }
      // key name only, value length only - never the value
      const keyName = valGroup ? String(m[1] || name) : name;
      hits.push({ pattern: name, key: keyName.slice(0, 40), valueLength: value.trim().length });
      if (hits.length > 12) break;
    }
  }
  if (hits.length) {
    const seen = new Set(), uniq = [];
    for (const h of hits) { const k = h.pattern + "|" + h.key; if (!seen.has(k)) { seen.add(k); uniq.push(h); } }
    findings.push({ id, hits: uniq });
    console.log("  HIT " + id + "  " + uniq.map((h) => h.pattern).join(",")); 
  }
  if (done % 100 === 0) console.log("  ..." + done + "/" + ids.length + "  findings " + findings.length + "  errors " + errors);
}

function luhn(d) {
  let s = 0, alt = false;
  for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; }
  return d.length >= 13 && s % 10 === 0;
}

fs.writeFileSync(OUT, JSON.stringify({ swept: done, errors, findings }, null, 1));
console.log("DONE swept " + done + " errors " + errors + " cards with hits " + findings.length + " -> " + OUT);
