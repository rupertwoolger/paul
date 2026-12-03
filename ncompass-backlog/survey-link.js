// Phase-2 link writer. Reads the adjudication verdicts and writes Related links under the
// survey's guard rails. Runs the whole set inside ONE process, so it costs one permission
// decision. Default is dry-run; pass --live to write.
const fs = require("fs"), path = require("path");
const { spawnSync } = require("child_process");

const LIVE = process.argv.includes("--live");
const DIR = "C:/Users/RupertWoolger/.claude/ncompass-backlog/survey";
const rd = (f) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")); } catch { return null; } };

const plan = [];   // {kind, hub, targets, mesh, why, signals}
const refused = [];

// ---- surface clusters -> hub and spoke ---------------------------------------------------
const CLUSTER_FILES = ["adjudication-clusters-A.json", "adjudication-clusters-B.json"];
for (let n = 1; n <= 19; n++) CLUSTER_FILES.push("adjudication-clusters-job" + n + ".json");

for (const f of CLUSTER_FILES) {
  // The two vintages of file were written under DIFFERENT semantics for deliverTogether, so
  // each must be read under its own. Mixing them would either drop 30-odd good links or wave
  // through clusters an adjudicator meant to stop.
  const isJobFile = /-job\d+\.json$/.test(f);
  const doc = rd(f);
  if (!doc) { console.log("missing", f); continue; }
  const list = Array.isArray(doc) ? doc : (doc.clusters || []);
  for (const c of list) {
    const spokes = (c.spokes || []).filter((id) => id !== c.hub);
    const size = spokes.length + 1;
    if (!c.safeToLink) { refused.push([c.key, "adjudicator set safeToLink false: " + (c.note || "")]); continue; }
    // A/B vintage: two adjudicators returned deliverTogether:false for different reasons. Cluster
    // E is one programme too large for a single branch but explicitly "link and sequence" - a
    // Related link is right there. Cluster I is false because 20123 is PARKED and unbilled, so it
    // is not work to do together at all. Only the sequencing case is overridden.
    //
    // job vintage: the agents were told explicitly that safeToLink is the link gate and that
    // deliverTogether:false + safeToLink:true means "related, but too large for one branch or
    // partly parked - link it for SEQUENCING". Under those instructions deliverTogether carries
    // no refusal meaning, and applying the A/B rule here would discard links the adjudicator
    // deliberately approved. It stays on the record as advice to whoever schedules the work.
    const SEQUENCE_OK = new Set(["E"]);
    if (!isJobFile && c.deliverTogether === false && !SEQUENCE_OK.has(c.key)) { refused.push([c.key, "not deliverable together: " + (c.note || "")]); continue; }
    if (!c.hub || spokes.length === 0) { refused.push([c.key, "no hub or no spokes after drops"]); continue; }
    // Cluster cap 6 - bigger is a vocabulary artefact or a project; report, do not link.
    if (size > 6) { refused.push([c.key, "cluster of " + size + " exceeds the cap of 6"]); continue; }
    // A cluster cannot share a branch, so every member must route to the same repo.
    const routes = Object.values(c.routes || {});
    const other = Object.entries(c.routes || {}).filter(([, v]) => /other-repo/.test(String(v)));
    if (other.length) { refused.push([c.key, "cross-repo members: " + other.map((o) => o[0]).join(",")]); continue; }
    if ((c.signals || []).length < 2) { refused.push([c.key, "only " + (c.signals || []).length + " signal(s); two are required"]); continue; }
    plan.push({ kind: "cluster " + c.key, hub: c.hub, targets: spokes, mesh: false,
                why: c.note || "", signals: c.signals || [], routes: routes.length });
  }
}

// ---- adjudicated duplicates -> mesh, but only true duplicates ----------------------------
for (const dupFile of ["adjudication-dupes.json", "adjudication-dupes-run2.json", "adjudication-dupes-run3.json"]) {
  const dup = rd(dupFile);
  if (!dup) { console.log("missing", dupFile); continue; }
  const list = Array.isArray(dup) ? dup : (dup.pairs || []);
  for (const p of list) {
    const ids = (p.ids || []).slice();
    const tag = ids.join("+");
    if (!p.safeToLink) { refused.push([tag, "safeToLink false: " + (p.why || "")]); continue; }
    // The skill permits mesh on duplicate OR intentional-split groups, but the user declined a
    // link on 14752/14753 precisely because a deliberate split should stay visually separate.
    // That correction wins: intentional splits are never linked here.
    if (p.verdict === "intentional-split") { refused.push([tag, "intentional split - user precedent 14752/14753"]); continue; }
    if (p.verdict === "already-fixed") { refused.push([tag, "already-fixed; belongs in recon, not a link"]); continue; }
    if (!["duplicate", "related-distinct"].includes(p.verdict)) { refused.push([tag, "verdict " + p.verdict]); continue; }
    if (ids.length > 3) { refused.push([tag, "group of " + ids.length + " exceeds mesh cap of 3"]); continue; }
    const other = Object.entries(p.routes || {}).filter(([, v]) => /other-repo/.test(String(v)));
    if (other.length) { refused.push([tag, "cross-repo: " + other.map((o) => o[0]).join(",")]); continue; }
    if ((p.signals || []).length < 2) { refused.push([tag, "only " + (p.signals || []).length + " signal(s)"]); continue; }
    // Mesh only for true duplicates; related-distinct gets a plain hub-and-spoke.
    plan.push({ kind: "dupe " + tag, hub: ids[0], targets: ids.slice(1),
                mesh: p.verdict === "duplicate", why: p.why || "", signals: p.signals || [] });
  }
}

console.log("link plan: " + plan.length + " write(s) | refused: " + refused.length);
for (const p of plan) console.log("  " + p.kind.padEnd(18) + " hub " + p.hub + " -> " + p.targets.join(",") + (p.mesh ? "  [MESH]" : "  [hub-and-spoke]"));
if (refused.length) { console.log("\nREFUSED (reported, not linked):"); for (const [k, why] of refused) console.log("  " + String(k).padEnd(18) + why); }

if (!LIVE) { console.log("\nDRY RUN - no links written. Re-run with --live."); process.exit(0); }

const run = (args) => {
  const p = spawnSync("devops-link", args, { encoding: "utf8", shell: true, env: process.env });
  return { code: p.status, out: (p.stdout || "").trim(), err: (p.stderr || "").trim() };
};

const results = [];
for (const p of plan) {
  const args = ["link", String(p.hub), "--related", p.targets.join(",")];
  if (p.mesh) args.push("--mesh");
  const r = run(args);
  let linked = [], already = [];
  try { const j = JSON.parse(r.out); linked = j.linked || []; already = j.alreadyLinked || []; } catch {}
  results.push({ kind: p.kind, hub: p.hub, targets: p.targets, mesh: p.mesh, exit: r.code,
                 linked, alreadyLinked: already, signals: p.signals,
                 err: r.code === 0 ? undefined : (r.err || r.out).slice(0, 300) });
  console.log("  " + (r.code === 0 ? "ok  " : "FAIL") + " " + p.kind + " linked=" + linked.length + " already=" + already.length);
}
fs.writeFileSync(path.join(DIR, "link-results.json"), JSON.stringify({ results, refused }, null, 1));
const ok = results.filter((r) => r.exit === 0).length;
console.log("\nDONE " + ok + "/" + results.length + " link writes succeeded -> survey/link-results.json");
