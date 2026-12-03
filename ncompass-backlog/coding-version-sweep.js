// Coding Version sweep (13 Nov 2026, Rupert): a PBI/Bug that has been merged into a release branch but has
// no valid Coding Version gets the LOWEST release it was merged into (the release it first shipped in;
// forward merges carry it up). Valid = "11.NN" (stray spaces or a trailing ".0" tolerated); anything else -
// empty, "Next Release After Tested OK", "Next release when tested", "11.19.1" - is a candidate.
// Counts only completed PRs into releases/NNNN (NCompass/NCM/WAS, 1120 -> 11.20) or releases/51.11.NN
// (Sync Tool -> 11.NN). Writes rev-pinned, reads back, comments on the card (plain text).
//
// Usage: node coding-version-sweep.js [--dry-run] [--days N] [--tick] [--max N]
//   --days N  window in days (default: since last complete run minus 1 day; 60 when there is none)
//   --tick    from tick.ps1: skip silently unless a real run has initialised the state file AND the last
//             attempt is 6+ hours old (so the tick never makes the first, wide run on its own)
// Output: "CVSET <card> <old> -> <new> (PR <id> into <branch>)", "CVSET ERR <card> <msg>",
//         summary "CVSET none" / "CVSET n set"; every line prefixed "DRY " under --dry-run.
// State: coding-version-sweep-state.json {lastAttemptAt, lastCompleteAt}. Detail: triage-tmp/cvsweep/last-run.json
const fs = require("fs"), https = require("https"), path = require("path");
const H = path.join(process.env.USERPROFILE, ".claude", "ncompass-backlog");
const STATE = path.join(H, "coding-version-sweep-state.json"), OUTDIR = path.join(H, "triage-tmp", "cvsweep");
const ORG = "findesolutions.visualstudio.com", PROJ = "NCompass Advanced Retail";
const args = process.argv.slice(2), has = f => args.includes(f), val = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const DRY = has("--dry-run"), TICK = has("--tick"), MAX = +val("--max", 40), GATE_MS = 6 * 3600e3;
const P = DRY ? "DRY " : "";
const pat = process.env.DEVOPS_LINK_PAT;
if (!pat) { console.log(P + "CVSET ERR - DEVOPS_LINK_PAT not set"); process.exit(1); }
const auth = "Basic " + Buffer.from(":" + pat).toString("base64");

let state = null; try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch (e) { }
if (TICK && (!state || !state.lastAttemptAt || Date.now() - Date.parse(state.lastAttemptAt) < GATE_MS)) process.exit(0);

function req(method, p, body, ctype) {
  return new Promise((res, rej) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const headers = { Authorization: auth, Accept: "application/json" };
    if (data) { headers["Content-Type"] = ctype || "application/json"; headers["Content-Length"] = data.length; }
    const r = https.request({ host: ORG, path: encodeURI(p), method, headers }, rs => {
      let s = ""; rs.setEncoding("utf8"); rs.on("data", d => s += d);
      rs.on("end", () => {
        if (rs.statusCode >= 400) { let m = s; try { m = JSON.parse(s).message || s; } catch (e) { } return rej(new Error("HTTP " + rs.statusCode + " " + String(m).slice(0, 200))); }
        try { res(s ? JSON.parse(s) : {}); } catch (e) { rej(new Error("bad JSON from " + p)); }
      });
    });
    r.on("error", rej); r.setTimeout(60000, () => r.destroy(new Error("timeout"))); if (data) r.write(data); r.end();
  });
}
const pool = async (items, n, fn) => { const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } })); return out; };

// Valid: "11.NN" (stray spaces / ".0" allowed) and the Sync Tool's own "51.11.NN" form - never overwritten.
const isValid = v => /^(51\.)?11\.\d{2}(\.0)?\.?$/.test(String(v || "").replace(/\s+/g, ""));
// Deliberate human markers meaning "not a release card" - reported, never overwritten (Rupert's call).
const isMarker = v => /^(n\/a|do not start|not ncompass)$/i.test(String(v || "").trim());
// NCompass 11.17 was never released (Rupert, 20 Oct 2026): its work shipped in 11.18. Sync Tool 51.11.17 did ship.
const releaseOf = ref => { let m = /^refs\/heads\/releases\/(\d{2})(\d{2})$/.exec(ref || ""); if (m) { const v = `${+m[1]}.${m[2]}`; return v === "11.17" ? "11.18" : v; }
  m = /^refs\/heads\/releases\/51\.(\d{1,2})\.(\d{2})$/.exec(ref || ""); return m ? `${+m[1]}.${m[2]}` : null; };
const verNum = v => { const [a, b] = v.split(".").map(Number); return a * 1000 + b; };
const show = v => v == null || v === "" ? "(empty)" : /\s/.test(v) ? JSON.stringify(v) : v;
const fmtDate = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

(async () => {
  const startedAt = new Date().toISOString();
  let days = val("--days", null), since;
  if (days != null) since = new Date(Date.now() - (+days) * 86400e3);
  else if (state && state.lastCompleteAt) since = new Date(Date.parse(state.lastCompleteAt) - 86400e3);
  else { days = 60; since = new Date(Date.now() - 60 * 86400e3); }
  const sinceDay = since.toISOString().slice(0, 10);
  const lines = [], detail = { startedAt, dryRun: DRY, since: sinceDay, scanned: 0, candidates: [], values: {}, set: [], errors: [], skipped: [] };
  const out = l => { lines.push(P + l); console.log(P + l); };
  let fatal = false, capped = false;
  try {
    const q = await req("POST", `/${PROJ}/_apis/wit/wiql?api-version=7.1`, { query:
      `select [System.Id] from WorkItems where [System.TeamProject] = '${PROJ}' and [System.WorkItemType] in ('Product Backlog Item','Bug') and [System.State] <> 'Removed' and [System.ChangedDate] >= '${sinceDay}'` });
    const ids = q.workItems.map(w => w.id); detail.scanned = ids.length;
    const cands = [];
    for (let i = 0; i < ids.length; i += 200) {
      const b = await req("POST", `/${PROJ}/_apis/wit/workitemsbatch?api-version=7.1`, { ids: ids.slice(i, i + 200), fields: ["System.Id", "Custom.CodingVersion", "System.WorkItemType", "System.State", "System.Title"] });
      for (const w of b.value) { const v = w.fields["Custom.CodingVersion"]; if (!isValid(v)) { cands.push(w.id); const k = v == null || v === "" ? "(empty)" : v; detail.values[k] = (detail.values[k] || 0) + 1; } }
    }
    const work = [];
    for (let i = 0; i < cands.length; i += 200) {
      const b = await req("POST", `/${PROJ}/_apis/wit/workitemsbatch?api-version=7.1`, { ids: cands.slice(i, i + 200), $expand: "Relations" });
      work.push(...b.value);
    }
    const prCache = {};
    const getPr = async url => { // vstfs:///Git/PullRequestId/<projectId>%2F<repoId>%2F<prId>
      const m = /PullRequestId\/([^%]+)%2F([^%]+)%2F(\d+)$/i.exec(url); if (!m) return null;
      if (!prCache[url]) prCache[url] = req("GET", `/${m[1]}/_apis/git/repositories/${m[2]}/pullrequests/${m[3]}?api-version=7.1`);
      return prCache[url];
    };
    const evals = await pool(work, 8, async w => {
      const prLinks = (w.relations || []).filter(r => r.rel === "ArtifactLink" && /PullRequestId/i.test(r.url)).map(r => r.url);
      const hits = [], errs = [];
      for (const u of prLinks) {
        try { const pr = await getPr(u); if (!pr) continue;
          if (pr.status === "active" && releaseOf(pr.targetRefName)) { hits.inFlight = pr.pullRequestId; continue; }
          if (pr.status !== "completed") continue;
          const v = releaseOf(pr.targetRefName); if (v) hits.push({ ver: v, pr: pr.pullRequestId, branch: pr.targetRefName.replace(/^refs\/heads\//, ""), closed: pr.closedDate, repo: pr.repository && pr.repository.name });
        } catch (e) { errs.push(u.split("%2F").pop() + ": " + e.message); }
      }
      const inFlight = hits.inFlight;
      hits.sort((a, b) => verNum(a.ver) - verNum(b.ver) || Date.parse(a.closed) - Date.parse(b.closed));
      // Rupert, 16 Nov 2026: a card whose Merge task is still open is not shipped (e.g. the 23259 bundle cards, whose
      // completed PRs into releases/1120 were reverted) - writing 11.20 sent testers to plain 11.20 builds without the work.
      let openMerge = null;
      if (hits.length) {
        const kids = (w.relations || []).filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => +r.url.split("/").pop());
        if (kids.length) {
          try {
            const kb = await req("POST", `/${PROJ}/_apis/wit/workitemsbatch?api-version=7.1`, { ids: kids.slice(0, 200), fields: ["System.Id", "System.Title", "System.State"] });
            const m = kb.value.find(k => /^Merge\b/i.test(k.fields["System.Title"] || "") && !["Done", "Removed"].includes(k.fields["System.State"]));
            if (m) openMerge = m.id;
          } catch (e) { errs.push("children: " + e.message); }
        }
      }
      return { w, prLinks: prLinks.length, hits, errs, inFlight, openMerge };
    });
    let n = 0;
    for (const { w, prLinks, hits, errs, inFlight, openMerge } of evals) {
      const id = w.id, old = w.fields["Custom.CodingVersion"];
      const rec = { id, type: w.fields["System.WorkItemType"], state: w.fields["System.State"], title: w.fields["System.Title"], old: old || "", prLinks, releases: hits };
      detail.candidates.push(rec);
      if (errs.length) { out(`CVSET ERR ${id} PR read failed (${errs.join("; ")})`); detail.errors.push({ id, msg: errs }); continue; }
      if (!hits.length) { rec.action = prLinks ? "no completed PR into a release branch" : "no PR links"; continue; }
      if (inFlight) { rec.action = `PR ${inFlight} into a release still open - version chosen when it merges`; continue; }
      if (openMerge) { rec.action = `Merge task ${openMerge} still open - not shipped yet`; continue; }
      if (isMarker(old)) { rec.action = "marker kept"; out(`CVSET KEEP ${id} ${show(old)} (merged into ${hits[0].branch} - left for a person)`); continue; }
      const h = hits[0], also = [...new Set(hits.map(x => x.ver))].filter(v => v !== h.ver);
      const line = `CVSET ${id} ${show(old)} -> ${h.ver} (PR ${h.pr} into ${h.branch})` + (also.length ? ` also ${also.join(",")}` : "");
      if (n >= MAX && !DRY) { capped = true; rec.action = "capped"; continue; }
      n++; rec.action = "set " + h.ver;
      if (DRY) { out(line); detail.set.push({ id, old: old || "", ver: h.ver, pr: h.pr, branch: h.branch, also }); continue; }
      try {
        const body = [{ op: "test", path: "/rev", value: w.rev }, { op: "replace", path: "/fields/Custom.CodingVersion", value: h.ver }];
        if (old == null || old === "") body[1].op = "add";
        await req("PATCH", `/${PROJ}/_apis/wit/workitems/${id}?api-version=7.1`, body, "application/json-patch+json");
        const back = (await req("GET", `/${PROJ}/_apis/wit/workitems/${id}?fields=Custom.CodingVersion&api-version=7.1`)).fields["Custom.CodingVersion"];
        if (back !== h.ver) throw new Error(`read back '${back}'`);
        await req("POST", `/${PROJ}/_apis/wit/workItems/${id}/comments?api-version=7.1-preview.4`,
          { text: `Coding Version set to ${h.ver}: pull request ${h.pr} was merged into ${h.branch} on ${fmtDate(h.closed)}.` });
        out(line); detail.set.push({ id, old: old || "", ver: h.ver, pr: h.pr, branch: h.branch, also });
      } catch (e) { n--; out(`CVSET ERR ${id} ${e.message}`); detail.errors.push({ id, msg: e.message }); }
    }
    if (capped) out(`CVSET cap ${MAX} reached - ${detail.candidates.filter(c => c.action === "capped").length} more next run`);
  } catch (e) { fatal = true; out(`CVSET ERR - ${e.message}`); }
  const setN = detail.set.length;
  out(setN ? `CVSET ${setN} set` + (DRY && setN > MAX ? ` (over the cap of ${MAX}: a real run sets ${MAX}, the rest on later runs)` : "") : "CVSET none");
  if (DRY) out("CVVALUES " + Object.entries(detail.values).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${JSON.stringify(k)}=${c}`).join(" "));
  try { fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(path.join(OUTDIR, DRY ? "last-dry-run.json" : "last-run.json"), JSON.stringify(detail, null, 2)); } catch (e) { }
  if (!DRY) { // window anchor moves only on a clean, uncapped run, so errored/capped cards are retried
    const s = state || {}; s.lastAttemptAt = startedAt; if (!fatal && !capped && !detail.errors.length) s.lastCompleteAt = startedAt;
    fs.writeFileSync(STATE, JSON.stringify(s, null, 2));
  }
})();
