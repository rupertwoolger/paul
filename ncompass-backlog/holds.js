// Holds (30 Nov 2026, Rupert): a card waiting on other work is recorded against the blocking work item's id, not
// as free text on a status page. 24173 sat 14 days because its hold ("until Spec Review 24174 is done") was prose
// and nothing re-read it when 24174 closed on 16 Nov.
//
// holds.json: [{card, blockedBy: [blocker...], why, since, by}]. A blocker is one of:
//   "24174"             work item - cleared when its state is Done, Removed or Closed
//   "pr:4045"           pull request (any project/repo, looked up by id) - cleared when completed or abandoned
//   "merged:24721"      card merged - cleared when the card is Done/Removed/Closed, OR it has at least one PR into a
//   "merged:24721@4045"   release branch (releases/NNNN, releases/51.N.NN) and every such PR is completed (abandoned
//                         ones are ignored). PRs come from the card's links; "@4045,4046" adds known ones.
//
// Usage: node holds.js add <card> <blocker,blocker...> "<why>" [--by <name>]   (replaces an existing hold on <card>)
//        node holds.js remove <card>
//        node holds.js list
//        node holds.js tick        (from tick.ps1; read-only against DevOps)
// tick output: "UNHELD <card> <blockers> <why>" for each hold whose blockers are ALL cleared (the hold is kept -
// the loop removes it once it acts), "UNHELD ERR <msg>", and a summary "UNHELD none (n held)" when nothing cleared.
const fs = require("fs"), https = require("https"), path = require("path");
const H = path.join(process.env.USERPROFILE, ".claude", "ncompass-backlog"), FILE = path.join(H, "holds.json");
const ORG = "findesolutions.visualstudio.com";
const CLOSED = ["Done", "Removed", "Closed"];
const args = process.argv.slice(2), cmd = args[0];

const load = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { if (e.code === "ENOENT") return []; throw e; } };
const save = h => fs.writeFileSync(FILE, JSON.stringify(h, null, 2) + "\n");
const parseBlocker = s => {
  s = String(s).trim(); let m;
  if ((m = /^pr:(\d+)$/i.exec(s))) return { kind: "pr", id: +m[1], text: s };
  if ((m = /^merged:(\d+)(?:@([\d,]+))?$/i.exec(s))) return { kind: "merged", id: +m[1], prs: m[2] ? m[2].split(",").filter(Boolean).map(Number) : [], text: s };
  if ((m = /^(\d+)$/.exec(s))) return { kind: "wi", id: +m[1], text: s };
  throw new Error(`bad blocker '${s}' - use <workItemId>, pr:<id> or merged:<cardId>[@<prId>,...]`);
};

if (cmd === "add") {
  const card = +args[1], bl = (args[2] || "").split(/[,\s]+/).filter(Boolean), why = args[3] || "";
  const byI = args.indexOf("--by"), by = byI > 0 ? args[byI + 1] : "Cocoder";
  if (!card || !bl.length || !why) { console.error('usage: node holds.js add <card> <blocker,...> "<why>" [--by <name>]'); process.exit(2); }
  try { bl.forEach(parseBlocker); } catch (e) { console.error(e.message); process.exit(2); }
  const h = load().filter(x => x.card !== card);
  h.push({ card, blockedBy: bl, why, since: new Date().toISOString().slice(0, 10), by });
  save(h); console.log(`held ${card} by ${bl.join(",")}`);
} else if (cmd === "remove") {
  const card = +args[1], h = load(), n = h.filter(x => x.card !== card);
  if (n.length === h.length) { console.error(`no hold on ${card}`); process.exit(1); }
  save(n); console.log(`removed hold on ${card}`);
} else if (cmd === "list") {
  const h = load(); if (!h.length) console.log("no holds");
  for (const x of h) console.log(`${x.card}  blocked by ${x.blockedBy.join(",")}  since ${x.since} (${x.by})  ${x.why}`);
} else if (cmd === "tick") {
  tick().catch(e => console.log("UNHELD ERR " + e.message));
} else { console.error("usage: node holds.js add|remove|list|tick"); process.exit(2); }

function req(method, p, body) {
  const pat = process.env.DEVOPS_LINK_PAT; if (!pat) return Promise.reject(new Error("DEVOPS_LINK_PAT not set"));
  return new Promise((res, rej) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const headers = { Authorization: "Basic " + Buffer.from(":" + pat).toString("base64"), Accept: "application/json" };
    if (data) { headers["Content-Type"] = "application/json"; headers["Content-Length"] = data.length; }
    const r = https.request({ host: ORG, path: encodeURI(p), method, headers }, rs => {
      let s = ""; rs.setEncoding("utf8"); rs.on("data", d => s += d);
      rs.on("end", () => {
        if (rs.statusCode >= 400) { let m = s; try { m = JSON.parse(s).message || s; } catch (e) { } return rej(new Error("HTTP " + rs.statusCode + " " + String(m).slice(0, 200))); }
        try { res(s ? JSON.parse(s) : {}); } catch (e) { rej(new Error("bad JSON from " + p)); }
      });
    });
    r.on("error", rej); r.setTimeout(30000, () => r.destroy(new Error("timeout"))); if (data) r.write(data); r.end();
  });
}
const isRelease = ref => /^refs\/heads\/releases\/(\d{4}|51\.\d{1,2}\.\d{2})$/.test(ref || "");

async function tick() {
  const holds = load();
  if (!holds.length) { console.log("UNHELD none (0 held)"); return; }
  const parsed = holds.map(h => ({ h, bl: h.blockedBy.map(parseBlocker) }));
  const all = parsed.flatMap(p => p.bl);
  // one batch read for every work item and merged-card blocker (org level, so other projects resolve too)
  const wiIds = [...new Set(all.filter(b => b.kind !== "pr").map(b => b.id))], wi = {};
  for (let i = 0; i < wiIds.length; i += 200) {
    const b = await req("POST", "/_apis/wit/workitemsbatch?api-version=7.1", { ids: wiIds.slice(i, i + 200), $expand: "Relations", errorPolicy: "Omit" });
    for (const w of b.value) if (w) wi[w.id] = w;
  }
  // PRs: explicit pr: blockers, @-listed ones, and every PR linked from a merged: card that is not already closed
  const prIds = new Set(all.filter(b => b.kind === "pr").map(b => b.id));
  for (const b of all.filter(b => b.kind === "merged")) {
    b.prs.forEach(id => prIds.add(id));
    const w = wi[b.id]; if (!w || CLOSED.includes(w.fields["System.State"])) continue;
    for (const r of w.relations || []) { const m = r.rel === "ArtifactLink" && /PullRequestId\/.*%2F(\d+)$/i.exec(r.url); if (m) { b.prs.push(+m[1]); prIds.add(+m[1]); } }
  }
  const pr = {}, errs = [];
  await Promise.all([...prIds].map(async id => { // org-level get-by-id: no repo or project needed
    try { pr[id] = await req("GET", `/_apis/git/pullrequests/${id}?api-version=7.1`); } catch (e) { errs.push(`pr ${id}: ${e.message}`); }
  }));
  if (errs.length) console.log("UNHELD ERR " + errs.join("; "));
  const cleared = b => {
    if (b.kind === "pr") { const p = pr[b.id]; return p ? p.status === "completed" || p.status === "abandoned" : null; }
    const w = wi[b.id]; if (!w) return null;
    if (CLOSED.includes(w.fields["System.State"])) return true;
    if (b.kind === "wi") return false;
    const rel = [...new Set(b.prs)].map(id => pr[id]);
    if (rel.some(p => !p)) return null;
    const live = rel.filter(p => isRelease(p.targetRefName) && p.status !== "abandoned");
    return live.length > 0 && live.every(p => p.status === "completed");
  };
  let n = 0;
  for (const { h, bl } of parsed) {
    const st = bl.map(cleared);
    if (st.some(s => s === null)) { console.log(`UNHELD ERR ${h.card} could not read ${bl.filter((b, i) => st[i] === null).map(b => b.text).join(",")}`); continue; }
    if (st.every(Boolean)) { n++; console.log(`UNHELD ${h.card} ${h.blockedBy.join(",")} ${h.why}`); }
  }
  if (!n) console.log(`UNHELD none (${holds.length} held)`);
}
