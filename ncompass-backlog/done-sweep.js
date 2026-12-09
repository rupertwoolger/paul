// Done sweep (13 Nov 2026, Rupert): a PBI/Bug whose child cards are all Done or Removed (at least one child),
// with at least one linked PR completed into a release branch and no linked PR still active into any branch,
// but which is not itself Done/Removed, is set to Done. Modelled on coding-version-sweep.js.
// Never set: "Procedure Guides Only" (reported DONE SKIP - a person decides), "Queries" (excluded entirely;
// listed as DONE SKIP under --dry-run only), and cards whose children are all Removed with none Done (DONE SKIP).
// Release branches as coding-version-sweep.js: releases/NNNN and releases/51.11.NN. Writes rev-pinned, reads
// back, comments on the card (plain text).
//
// Usage: node done-sweep.js [--dry-run] [--days N] [--tick] [--max N]
//   --days N  window in days (default: since last complete run minus 1 day; 60 when there is none)
//   --tick    from tick.ps1: skip silently unless a real run has initialised the state file AND the last
//             attempt is 6+ hours old (so the tick never makes the first, wide run on its own)
// Output: "DONE <card> <old state> -> Done (PR <id> into <branch>)", "DONE SKIP <card> <reason>",
//         "DONE ERR <card> <msg>", summary "DONE none" / "DONE n set"; every line prefixed "DRY " under --dry-run.
// State: done-sweep-state.json {lastAttemptAt, lastCompleteAt}. Detail: triage-tmp/donesweep/last-run.json
const fs = require("fs"), https = require("https"), path = require("path");
const H = path.join(process.env.USERPROFILE, ".claude", "ncompass-backlog");
const STATE = path.join(H, "done-sweep-state.json"), OUTDIR = path.join(H, "triage-tmp", "donesweep");
const ORG = "findesolutions.visualstudio.com", PROJ = "NCompass Advanced Retail";
const args = process.argv.slice(2), has = f => args.includes(f), val = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
// Testers' questions tasks (30 Nov 2026, Rupert - 21868 stuck): the Test Tools runner's "Questions - <title>"
// Task (tagged paul-questions) stays In Progress for good, so a finished card never had every child closed. An
// open questions task with no unanswered question (devops-link questions) now counts as closed: when the card is
// otherwise ready, the sweep sets that task to Done first (rev-pinned, with a comment), then the card. One with a
// question still waiting holds the card (DONE SKIP). If the waiting list cannot be read, no questions task is closed.
// Early close (9 Dec 2026, Rupert): a card waiting to be merged no longer keeps its questions task open until the
// merge. Once its Merge task has reached Ready to Start (or later) - testing has passed - with no Test or Failed
// Testing task still open and no question waiting, the questions task is set Done ("QCLOSE"). A later question
// reopens it (NCompass Test Tools moves a closed questions task back to In Progress). Every open questions task is
// checked, whatever the window, because moving a child task does not change the card's own ChangedDate.
const DRY = has("--dry-run"), TICK = has("--tick"), MAX = +val("--max", 40), GATE_MS = 6 * 3600e3;
const P = DRY ? "DRY " : "";
const pat = process.env.DEVOPS_LINK_PAT;
if (!pat) { console.log(P + "DONE ERR - DEVOPS_LINK_PAT not set"); process.exit(1); }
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
        if (rs.statusCode >= 400) { let m = s; try { m = JSON.parse(s).message || s; } catch (e) { } return rej(new Error("HTTP " + rs.statusCode + " " + String(m).slice(0, 300))); }
        try { res(s ? JSON.parse(s) : {}); } catch (e) { rej(new Error("bad JSON from " + p)); }
      });
    });
    r.on("error", rej); r.setTimeout(60000, () => r.destroy(new Error("timeout"))); if (data) r.write(data); r.end();
  });
}
const pool = async (items, n, fn) => { const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } })); return out; };

// Same release-branch rules as coding-version-sweep.js (11.17 never shipped - its work went out in 11.18).
const releaseOf = ref => { let m = /^refs\/heads\/releases\/(\d{2})(\d{2})$/.exec(ref || ""); if (m) { const v = `${+m[1]}.${m[2]}`; return v === "11.17" ? "11.18" : v; }
  m = /^refs\/heads\/releases\/51\.(\d{1,2})\.(\d{2})$/.exec(ref || ""); return m ? `${+m[1]}.${m[2]}` : null; };
const fmtDate = d => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
const NEVER_SET = { "Procedure Guides Only": "state Procedure Guides Only - a person decides", "Queries": "state Queries" };
const isClosed = k => k && (k["System.State"] === "Done" || k["System.State"] === "Removed");
const isQuestionsTask = k => k && k["System.WorkItemType"] === "Task" && /(^|;\s*)paul-questions(\s*;|$)/i.test(k["System.Tags"] || "") && /^Questions - /.test(k["System.Title"] || "");
// Open questions tasks that still have a question with no later answer; null when the list cannot be read
function waitingQuestionTasks() {
  try {
    const r = require("child_process").spawnSync("devops-link", ["questions", "--json"], { shell: true, encoding: "utf8", timeout: 120000, env: process.env });
    if (r.status !== 0) return null;
    const j = JSON.parse(r.stdout); const a = Array.isArray(j) ? j : (j.tasks || []);
    return new Set(a.filter(t => (t.questions || []).length).map(t => +t.taskId));
  } catch (e) { return null; }
}

const MERGE_TITLE = /^s*(d+s*[:-]s*)?Merge after testing/i;
const TEST_TITLE = /^s*(d+s*[:-]s*)?Test(ing)?s*-/i;
const FIX_TITLE = /^s*(Coding - Failed Testing|Fix - )/i;
const MERGE_ON = new Set(["Ready to Start", "In Progress", "Done"]);
async function earlyCloseQuestions(out, detail) {
  detail.questionsEarly = [];
  const q = await req("POST", `/${PROJ}/_apis/wit/wiql?api-version=7.1`, { query:
    `select [System.Id] from WorkItems where [System.TeamProject] = '${PROJ}' and [System.WorkItemType] = 'Task' and [System.Tags] contains 'paul-questions' and [System.State] not in ('Done','Removed')` });
  const ids = q.workItems.map(w => w.id); if (!ids.length) return;
  const tasks = (await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, { ids, $expand: "Relations", errorPolicy: "Omit" })).value.filter(Boolean).filter(t => isQuestionsTask(t.fields));
  if (!tasks.length) return;
  const waiting = waitingQuestionTasks();
  if (waiting === null) { out("QCLOSE SKIP - the unanswered-question list could not be read"); return; }
  for (const t of tasks) {
    const parentRel = (t.relations || []).find(r => r.rel === "System.LinkTypes.Hierarchy-Reverse");
    if (!parentRel) continue;
    const parentId = +String(parentRel.url).split("/").pop();
    try {
      const parent = await req("GET", `/_apis/wit/workitems/${parentId}?$expand=Relations&api-version=7.1`);
      const sibIds = (parent.relations || []).filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => +String(r.url).split("/").pop()).filter(i => i !== t.id);
      const sibs = sibIds.length ? (await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, { ids: sibIds, fields: ["System.Id", "System.State", "System.Title", "System.WorkItemType"], errorPolicy: "Omit" })).value.filter(Boolean).map(k => k.fields) : [];
      const open = k => !isClosed(k);
      const merge = sibs.filter(k => MERGE_TITLE.test(k["System.Title"] || ""));
      const why = !merge.some(k => MERGE_ON.has(k["System.State"])) ? "Merge task not yet Ready to Start"
        : sibs.some(k => open(k) && TEST_TITLE.test(k["System.Title"] || "")) ? "a Test task is still open"
        : sibs.some(k => open(k) && FIX_TITLE.test(k["System.Title"] || "")) ? "a Failed Testing task is open"
        : waiting.has(t.id) ? "a question is waiting for an answer" : null;
      if (why) continue; // the ordinary case; not worth a line every run
      const mergeState = merge.find(k => MERGE_ON.has(k["System.State"]))["System.State"];
      const line = `QCLOSE ${t.id} of ${parentId} ${t.fields["System.State"]} -> Done (Merge task ${mergeState}, no question waiting)`;
      detail.questionsEarly.push({ task: t.id, card: parentId, mergeState });
      if (DRY) { out(line); continue; }
      await req("PATCH", `/_apis/wit/workitems/${t.id}?api-version=7.1`,
        [{ op: "test", path: "/rev", value: t.rev }, { op: "replace", path: "/fields/System.State", value: "Done" }], "application/json-patch+json");
      const back = (await req("GET", `/_apis/wit/workitems/${t.id}?fields=System.State&api-version=7.1`)).fields["System.State"];
      if (back !== "Done") throw new Error(`read back '${back}'`);
      await req("POST", `/${PROJ}/_apis/wit/workItems/${t.id}/comments?api-version=7.1-preview.4`,
        { text: `Closed: testing of this card has passed (its Merge task is ${mergeState}) and every question here has an answer. Asking a new question in NCompass Test Tools reopens it.` });
      out(line);
    } catch (e) { out(`QCLOSE ERR ${t.id} ${e.message}`); detail.errors.push({ id: t.id, msg: "questions early close: " + e.message }); }
  }
}

(async () => {
  const startedAt = new Date().toISOString();
  let days = val("--days", null), since;
  if (days != null) since = new Date(Date.now() - (+days) * 86400e3);
  else if (state && state.lastCompleteAt) since = new Date(Date.parse(state.lastCompleteAt) - 86400e3);
  else { days = 60; since = new Date(Date.now() - 60 * 86400e3); }
  const sinceDay = since.toISOString().slice(0, 10);
  const lines = [], detail = { startedAt, dryRun: DRY, since: sinceDay, scanned: 0, withChildren: 0, childrenClosed: 0, candidates: [], set: [], skipped: [], errors: [] };
  const out = l => { lines.push(P + l); console.log(P + l); };
  let fatal = false, capped = false;
  try {
    const q = await req("POST", `/${PROJ}/_apis/wit/wiql?api-version=7.1`, { query:
      `select [System.Id] from WorkItems where [System.TeamProject] = '${PROJ}' and [System.WorkItemType] in ('Product Backlog Item','Bug') and [System.State] not in ('Done','Removed') and [System.ChangedDate] >= '${sinceDay}'` });
    const ids = q.workItems.map(w => w.id); detail.scanned = ids.length;
    const cards = [];
    for (let i = 0; i < ids.length; i += 200) {
      const b = await req("POST", `/${PROJ}/_apis/wit/workitemsbatch?api-version=7.1`, { ids: ids.slice(i, i + 200), $expand: "Relations" });
      cards.push(...b.value);
    }
    const kidId = r => +String(r.url).split("/").pop();
    const withKids = cards.filter(w => (w.relations || []).some(r => r.rel === "System.LinkTypes.Hierarchy-Forward"));
    detail.withChildren = withKids.length;
    const kidIds = [...new Set(withKids.flatMap(w => w.relations.filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(kidId)))];
    const kids = {};
    for (let i = 0; i < kidIds.length; i += 200) { // org level, so children in other projects resolve too
      const b = await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, { ids: kidIds.slice(i, i + 200), fields: ["System.Id", "System.State", "System.Title", "System.WorkItemType", "System.Tags"], errorPolicy: "Omit" });
      for (const k of b.value) if (k) kids[k.id] = Object.assign({ __rev: k.rev }, k.fields);
    }
    const closed = withKids.filter(w => w.relations.filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").every(r => { const k = kids[kidId(r)]; return isClosed(k) || isQuestionsTask(k); }));
    const waiting = closed.some(w => w.relations.some(r => r.rel === "System.LinkTypes.Hierarchy-Forward" && !isClosed(kids[kidId(r)]))) ? waitingQuestionTasks() : new Set();
    detail.childrenClosed = closed.length;
    const prCache = {};
    const getPr = async url => { // vstfs:///Git/PullRequestId/<projectId>%2F<repoId>%2F<prId>
      const m = /PullRequestId\/([^%]+)%2F([^%]+)%2F(\d+)$/i.exec(url); if (!m) return null;
      if (!prCache[url]) prCache[url] = req("GET", `/${m[1]}/_apis/git/repositories/${m[2]}/pullrequests/${m[3]}?api-version=7.1`);
      return prCache[url];
    };
    const evals = await pool(closed, 8, async w => {
      const prLinks = (w.relations || []).filter(r => r.rel === "ArtifactLink" && /PullRequestId/i.test(r.url)).map(r => r.url);
      const merged = [], active = [], errs = [];
      for (const u of prLinks) {
        try { const pr = await getPr(u); if (!pr) continue;
          if (pr.status === "active") { active.push({ pr: pr.pullRequestId, branch: pr.targetRefName.replace(/^refs\/heads\//, "") }); continue; }
          if (pr.status === "completed" && releaseOf(pr.targetRefName)) merged.push({ pr: pr.pullRequestId, branch: pr.targetRefName.replace(/^refs\/heads\//, ""), closed: pr.closedDate, repo: pr.repository && pr.repository.name });
        } catch (e) { errs.push(u.split("%2F").pop() + ": " + e.message); }
      }
      merged.sort((a, b) => Date.parse(b.closed) - Date.parse(a.closed)); // most recent merge is the one named
      return { w, prLinks: prLinks.length, merged, active, errs };
    });
    let n = 0;
    for (const { w, prLinks, merged, active, errs } of evals) {
      const id = w.id, st = w.fields["System.State"];
      const children = w.relations.filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => { const k = kids[kidId(r)]; return { id: kidId(r), type: k["System.WorkItemType"], state: k["System.State"], title: k["System.Title"], rev: k.__rev, questions: !isClosed(k) && isQuestionsTask(k) }; });
      const openQuestions = children.filter(c => c.questions);
      const rec = { id, type: w.fields["System.WorkItemType"], state: st, title: w.fields["System.Title"], prLinks, merged, active, children };
      detail.candidates.push(rec);
      if (errs.length) { out(`DONE ERR ${id} PR read failed (${errs.join("; ")})`); detail.errors.push({ id, msg: errs }); rec.action = "error"; continue; }
      if (!merged.length) { rec.action = prLinks ? "no completed PR into a release branch" : "no PR links"; continue; }
      if (active.length) { rec.action = "active PR " + active.map(a => `${a.pr} into ${a.branch}`).join(", "); continue; }
      const skip = r => { rec.action = "skip: " + r; detail.skipped.push({ id, state: st, reason: r }); out(`DONE SKIP ${id} ${r}`); };
      if (st === "Queries") { rec.action = "skip: state Queries"; if (DRY) skip(NEVER_SET.Queries); continue; }
      if (NEVER_SET[st]) { skip(NEVER_SET[st]); continue; }
      if (!children.some(c => c.state === "Done")) { skip("all children removed"); continue; }
      if (openQuestions.length && waiting === null) { skip(`questions task ${openQuestions.map(c => c.id).join(", ")} open and the unanswered-question list could not be read`); continue; }
      const held = openQuestions.filter(c => waiting.has(c.id));
      if (held.length) { skip(`questions task ${held.map(c => c.id).join(", ")} has a question waiting for an answer`); continue; }
      const h = merged[0];
      const line = `DONE ${id} ${st} -> Done (PR ${h.pr} into ${h.branch})`;
      if (n >= MAX && !DRY) { capped = true; rec.action = "capped"; continue; }
      n++; rec.action = "set Done";
      const setRec = { id, old: st, pr: h.pr, branch: h.branch, closed: h.closed, removedChildren: children.filter(c => c.state === "Removed").map(c => `${c.id} ${c.title}`), questionsClosed: openQuestions.map(c => c.id) };
      if (DRY) { for (const c of openQuestions) out(`DONE QTASK ${c.id} of ${id} ${c.state} -> Done (no question waiting)`); out(line); detail.set.push(setRec); continue; }
      try {
        for (const c of openQuestions) { // testing is over and nothing is waiting: close the testers' questions task first
          await req("PATCH", `/_apis/wit/workitems/${c.id}?api-version=7.1`,
            [{ op: "test", path: "/rev", value: c.rev }, { op: "replace", path: "/fields/System.State", value: "Done" }], "application/json-patch+json");
          const qBack = (await req("GET", `/_apis/wit/workitems/${c.id}?fields=System.State&api-version=7.1`)).fields["System.State"];
          if (qBack !== "Done") throw new Error(`questions task ${c.id} read back '${qBack}'`);
          await req("POST", `/${PROJ}/_apis/wit/workItems/${c.id}/comments?api-version=7.1-preview.4`,
            { text: `Closed: testing of this card has finished, pull request ${h.pr} is merged into ${h.branch}, and every question here has an answer.` });
          out(`DONE QTASK ${c.id} of ${id} ${c.state} -> Done (no question waiting)`);
        }
        await req("PATCH", `/${PROJ}/_apis/wit/workitems/${id}?api-version=7.1`,
          [{ op: "test", path: "/rev", value: w.rev }, { op: "replace", path: "/fields/System.State", value: "Done" }], "application/json-patch+json");
        const back = (await req("GET", `/${PROJ}/_apis/wit/workitems/${id}?fields=System.State&api-version=7.1`)).fields["System.State"];
        if (back !== "Done") throw new Error(`read back '${back}'`);
        await req("POST", `/${PROJ}/_apis/wit/workItems/${id}/comments?api-version=7.1-preview.4`,
          { text: `Set to Done: every child task is Done or Removed${openQuestions.length ? ` (the testers' questions task ${openQuestions.map(c => c.id).join(", ")} was closed, with no question waiting)` : ""} and pull request ${h.pr} was merged into ${h.branch} on ${fmtDate(h.closed)}.` });
        out(line); detail.set.push(setRec);
      } catch (e) { n--; out(`DONE ERR ${id} ${e.message}`); detail.errors.push({ id, msg: e.message }); }
    }
    await earlyCloseQuestions(out, detail);
    if (capped) out(`DONE cap ${MAX} reached - ${detail.candidates.filter(c => c.action === "capped").length} more next run`);
  } catch (e) { fatal = true; out(`DONE ERR - ${e.message}`); }
  const setN = detail.set.length;
  out(setN ? `DONE ${setN} set` + (DRY && setN > MAX ? ` (over the cap of ${MAX}: a real run sets ${MAX}, the rest on later runs)` : "") : "DONE none");
  try { fs.mkdirSync(OUTDIR, { recursive: true }); fs.writeFileSync(path.join(OUTDIR, DRY ? "last-dry-run.json" : "last-run.json"), JSON.stringify(detail, null, 2)); } catch (e) { }
  if (!DRY) { // window anchor moves only on a clean, uncapped run, so errored/capped cards are retried
    const s = state || {}; s.lastAttemptAt = startedAt; if (!fatal && !capped && !detail.errors.length) s.lastCompleteAt = startedAt;
    fs.writeFileSync(STATE, JSON.stringify(s, null, 2));
  }
})();
