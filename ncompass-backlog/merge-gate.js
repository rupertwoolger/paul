#!/usr/bin/env node
// merge-gate.js - a branch carrying several cards merges only when every card on it has passed testing (Rupert, 9 Dec 2026).
//
// Cards share a merge when they are linked to active pull requests from the same branch (one PR linking several cards, or
// several PRs from one branch - e.g. feature/22563-dalzells-all-parts, PR 4062: 22682/22683/22685/22688 passed while
// 9672/22686/22687 were still in testing, and four Merge tasks sat at Ready to Start).
//
// For every such branch, each card is: passed (a Done Test task and no open Test, Failed Testing, Queries or Expand Test
// Script task), in testing, or untested (no Test task at all - a package/umbrella card; never waited for, named in lines).
//   Some cards still in testing -> for each PASSED card:
//     - a hold task on it, assigned to Copilot Coding, In Progress, tag merge-hold:
//       "Activate Merge when the branch's other cards have passed testing - <card title>", its description linking the
//       cards still in testing and the PRs; rewritten when that list changes;
//     - its Merge task at Ready to Start goes back to To Do, with a comment @mentioning its assignee. One already In
//       Progress is left alone (somebody is on it) but warned once, by comment and Teams.
//   No card in testing -> every held card's Merge task (To Do) moves to Ready to Start, its assignee is @mentioned (and
//     sent a Teams message), and its hold task is closed with a comment.
// An open hold task whose card no longer shares a branch with cards in testing (PR completed or re-linked) is released
// the same way. Hold tasks are the bot's own, In Progress: the inbox never lists them, and tick.ps1's bot-task queries
// leave the merge-hold tag out.
//
// Usage: node merge-gate.js [--dry-run] [--tick]
//   --tick  from tick.ps1: runs at most every 30 minutes (merge-gate-state.json lastRunAt).
// Lines: MERGEGATE HOLD|BACK|WARN|RELEASE|UPDATE|ERR ...; summary "MERGEGATE none" or "MERGEGATE <n> change(s)".
const fs = require("fs"), https = require("https"), path = require("path"), cp = require("child_process");
const H = path.join(process.env.USERPROFILE, ".claude", "ncompass-backlog");
const STATE = path.join(H, "merge-gate-state.json"), DETAIL = path.join(H, "triage-tmp", "mergegate");
const ORG = "findesolutions.visualstudio.com", PROJ = "NCompass Advanced Retail";
const args = process.argv.slice(2), DRY = args.includes("--dry-run"), TICK = args.includes("--tick"), P = DRY ? "DRY " : "";
const pat = process.env.DEVOPS_LINK_PAT;
if (!pat) { console.log(P + "MERGEGATE ERR - DEVOPS_LINK_PAT not set"); process.exit(1); }
const auth = "Basic " + Buffer.from(":" + pat).toString("base64");
let state = {}; try { state = JSON.parse(fs.readFileSync(STATE, "utf8")); } catch (e) { }
if (TICK && state.lastRunAt && Date.now() - Date.parse(state.lastRunAt) < 30 * 60e3) process.exit(0);
// Off until Rupert's go-ahead for the first real run (it moves people's Merge tasks): set "enabled": true in merge-gate-state.json.
if (!DRY && !state.enabled) { console.log("MERGEGATE OFF - run with --dry-run to see what it would do; enable in merge-gate-state.json"); process.exit(0); }
state.warned = state.warned || {};

const HOLD_TAG = "merge-hold";
const HOLD_PREFIX = "Activate Merge when the branch's other cards have passed testing - ";
const MERGE_TITLE = /^\s*(\d+\s*[:-]\s*)?Merge after testing/i;
const TEST_TITLE = /^\s*(\d+\s*[:-]\s*)?Test(ing)?\s*-/i;
const BLOCK_TITLE = /^\s*(Coding - Failed Testing|Fix - |Queries|Expand Test Script)/i;
const isClosed = s => s === "Done" || s === "Removed";
const cardUrl = id => `https://${ORG}/${encodeURIComponent(PROJ)}/_workitems/edit/${id}`;
const esc = s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
function devops(argv) {
  const r = cp.spawnSync("cmd.exe", ["/d", "/c", "devops-link", ...argv], { cwd: "C:\\Work\\nc-agent", encoding: "utf8", timeout: 300000, maxBuffer: 64 * 1024 * 1024, env: process.env });
  if (r.status !== 0) throw new Error(`devops-link ${argv[0]} exit ${r.status}: ${(r.stdout || r.stderr || "").slice(0, 300)}`);
  return JSON.parse(r.stdout);
}
async function batch(ids, fields) {
  const out = [];
  for (let i = 0; i < ids.length; i += 200) {
    const b = await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, Object.assign({ ids: ids.slice(i, i + 200), errorPolicy: "Omit" }, fields ? { fields } : { $expand: "Relations" }));
    out.push(...b.value.filter(Boolean));
  }
  return out;
}
const setState = async (wi, to) => {
  await req("PATCH", `/_apis/wit/workitems/${wi.id}?api-version=7.1`,
    [{ op: "test", path: "/rev", value: wi.rev }, { op: "replace", path: "/fields/System.State", value: to }], "application/json-patch+json");
  const back = (await req("GET", `/_apis/wit/workitems/${wi.id}?fields=System.State&api-version=7.1`)).fields["System.State"];
  if (back !== to) throw new Error(`${wi.id} read back '${back}'`);
};
const comment = (id, html) => req("POST", `/${PROJ}/_apis/wit/workItems/${id}/comments?api-version=7.1-preview.4`, { text: html });
const mention = a => a && a.id ? `<a href="#" data-vss-mention="version:2.0,${a.id}">@${esc(a.displayName)}</a>` : "";
const teams = (who, title, text, url, linkText) => {
  if (!who || !who.uniqueName || DRY) return;
  try { cp.spawnSync(process.execPath, [path.join(H, "teams-notify.js"), "--to", who.uniqueName, "--title", title, "--text", text, "--url", url, "--link-text", linkText], { encoding: "utf8", timeout: 60000 }); } catch (e) { }
};
const cardLink = c => `[${c.id} ${c.title.replace(/[[\]]/g, "")}](${cardUrl(c.id)})`;
const cardLinkHtml = c => `<a href="${cardUrl(c.id)}">${c.id} ${esc(c.title)}</a>`;

(async () => {
  const lines = [], detail = { at: new Date().toISOString(), dryRun: DRY, branches: [], actions: [], errors: [] };
  const out = l => { lines.push(P + l); console.log(P + l); };
  let changes = 0;
  try {
    const prs = devops(["pr", "list"]).pullRequests || [];
    // One group = every PR that merges with another: the same repository and branch, or a card linked to both (a card's
    // Merge task covers all its PRs - 22682 and 22688 are on NCompass PR 4062 and Sync Tool PR 4063 alike).
    const parent = prs.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const join = (i, j) => { parent[find(i)] = find(j); };
    const firstBy = new Map();
    prs.forEach((pr, i) => {
      for (const key of [`b:${pr.repository}|${pr.sourceBranch}`, ...(pr.workItemIds || []).map(id => `c:${id}`)]) {
        if (firstBy.has(key)) join(i, firstBy.get(key)); else firstBy.set(key, i);
      }
    });
    const byRoot = new Map();
    prs.forEach((pr, i) => {
      const r = find(i);
      if (!byRoot.has(r)) byRoot.set(r, { prs: [], cards: new Set() });
      const g = byRoot.get(r); g.prs.push(pr); for (const id of pr.workItemIds || []) g.cards.add(id);
    });
    const groups = [...byRoot.values()].filter(g => g.cards.size > 1)
      .map(g => Object.assign(g, { branch: [...new Set(g.prs.map(p => p.sourceBranch))].join(" + ") }));
    const openHolds = (await req("POST", `/${PROJ}/_apis/wit/wiql?api-version=7.1`, { query:
      `select [System.Id] from WorkItems where [System.TeamProject] = '${PROJ}' and [System.WorkItemType] = 'Task' and [System.Tags] contains '${HOLD_TAG}' and [System.State] not in ('Done','Removed')` })).workItems.map(w => w.id);
    const holdTasks = openHolds.length ? await batch(openHolds) : [];
    const holdParent = t => { const r = (t.relations || []).find(x => x.rel === "System.LinkTypes.Hierarchy-Reverse"); return r ? +String(r.url).split("/").pop() : null; };
    const allCardIds = [...new Set([...groups.flatMap(g => [...g.cards]), ...holdTasks.map(holdParent).filter(Boolean)])];
    const cardRows = allCardIds.length ? await batch(allCardIds) : [];
    const kidIds = [...new Set(cardRows.flatMap(c => (c.relations || []).filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => +String(r.url).split("/").pop())))];
    const kids = new Map((kidIds.length ? await batch(kidIds, ["System.Id", "System.State", "System.Title", "System.WorkItemType", "System.AssignedTo", "System.Tags"]) : []).map(k => [k.id, k]));
    const cards = new Map();
    for (const c of cardRows) {
      if (!["Product Backlog Item", "Bug"].includes(c.fields["System.WorkItemType"])) continue;
      const children = (c.relations || []).filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => kids.get(+String(r.url).split("/").pop())).filter(Boolean)
        .map(k => ({ id: k.id, rev: k.rev, state: k.fields["System.State"], title: k.fields["System.Title"] || "", assignedTo: k.fields["System.AssignedTo"], tags: k.fields["System.Tags"] || "" }));
      const tests = children.filter(k => TEST_TITLE.test(k.title) && k.state !== "Removed");
      const blockers = children.filter(k => !isClosed(k.state) && (TEST_TITLE.test(k.title) || BLOCK_TITLE.test(k.title)));
      const status = c.fields["System.State"] === "Removed" ? "removed" : !tests.length ? "untested" : tests.some(k => k.state === "Done") && !blockers.length ? "passed" : "testing";
      const merges = children.filter(k => MERGE_TITLE.test(k.title)).sort((a, b) => isClosed(a.state) - isClosed(b.state) || a.id - b.id);
      const hold = children.find(k => !isClosed(k.state) && /(^|;\s*)merge-hold(\s*;|$)/i.test(k.tags));
      cards.set(c.id, { id: c.id, rev: c.rev, title: c.fields["System.Title"], area: c.fields["System.AreaPath"], iteration: c.fields["System.IterationPath"], status, merge: merges[0], hold, blockers });
    }

    const handled = new Set();
    const release = async (card, why) => {
      handled.add(card.id);
      const m = card.merge;
      out(`MERGEGATE RELEASE ${card.id}: ${why}${m ? `; Merge task ${m.id} ${m.state}${m.state === "To Do" ? " -> Ready to Start" : " (left as it is)"}` : "; no Merge task"}; hold task ${card.hold.id} -> Done`);
      detail.actions.push({ release: card.id, why }); changes++;
      if (DRY) return;
      if (m && m.state === "To Do") {
        await setState(m, "Ready to Start");
        await comment(m.id, `<p>${mention(m.assignedTo)} Card ${card.id} is ready to merge: ${esc(why)}.</p>`);
        teams(m.assignedTo, `Ready to merge: ${card.id} ${card.title}`, why, cardUrl(m.id), `Open task ${m.id}`);
      }
      await setState(card.hold, "Done");
      await comment(card.hold.id, `<p>Closed: ${esc(why)}.${m && m.state === "To Do" ? ` Merge task ${m.id} is now Ready to Start.` : ""}</p>`);
    };

    for (const g of groups) {
      const members = [...g.cards].map(id => cards.get(id)).filter(Boolean).filter(c => c.status !== "removed");
      if (members.length < 2) continue;
      const waiting = members.filter(c => c.status === "testing");
      const prText = g.prs.map(p => `PR ${p.pullRequestId} into ${p.targetBranch}${p.repository !== PROJ ? ` (${p.repository})` : ""}`).join(", ");
      detail.branches.push({ branch: g.branch, prs: g.prs.map(p => p.pullRequestId), cards: members.map(c => `${c.id}:${c.status}`) });
      for (const c of members.filter(c => c.status === "untested")) out(`MERGEGATE NOTE ${c.id} on ${g.branch} has no Test task - not waited for`);
      for (const card of members.filter(c => c.status === "passed")) {
        try {
          if (!waiting.length) { if (card.hold) await release(card, `every card on ${g.branch} (${prText}) has passed testing`); continue; }
          handled.add(card.id);
          const waitMd = waiting.map(w => `- ${cardLink(w)}`).join("\n");
          const desc = `Card ${card.id} has passed testing, but its code merges with other cards' on branch \`${g.branch}\` (${prText}). ` +
            `Its Merge task stays in To Do until these cards have passed testing too:\n\n${waitMd}\n\n` +
            `Copilot Coding checks every 30 minutes. When the last one passes, it moves this card's Merge task to Ready to Start, tells its assignee, and closes this task. Nothing for you to do here.`;
          if (!card.hold) {
            out(`MERGEGATE HOLD ${card.id} on ${g.branch}: waiting for ${waiting.map(w => w.id).join(", ")}`);
            detail.actions.push({ hold: card.id, waiting: waiting.map(w => w.id) }); changes++;
            if (!DRY) {
              const made = devops(["create", "--type", "Task", "--title", (HOLD_PREFIX + card.title).slice(0, 255), "--parent", String(card.id)]);
              const f = path.join(DETAIL, `hold-${card.id}.md`); fs.mkdirSync(DETAIL, { recursive: true }); fs.writeFileSync(f, desc);
              devops(["update", String(made.id), "--field", "description", "--file", f, "--format", "markdown", "--mode", "overwrite"]);
              devops(["assign", String(made.id), "--to", "cocoding@findesolutions.com"]);
              devops(["tag", String(made.id), "--add", HOLD_TAG]);
              devops(["state", String(made.id), "--state", "In Progress"]);
              card.hold = { id: made.id };
            }
          } else {
            const key = waiting.map(w => w.id).join(",");
            if (state.holdWaiting && state.holdWaiting[card.hold.id] !== key) {
              out(`MERGEGATE UPDATE ${card.id} hold ${card.hold.id}: now waiting for ${key}`); changes++;
              if (!DRY) { const f = path.join(DETAIL, `hold-${card.id}.md`); fs.mkdirSync(DETAIL, { recursive: true }); fs.writeFileSync(f, desc);
                devops(["update", String(card.hold.id), "--field", "description", "--file", f, "--format", "markdown", "--mode", "overwrite"]); }
            }
          }
          if (!DRY && card.hold) { state.holdWaiting = state.holdWaiting || {}; state.holdWaiting[card.hold.id] = waiting.map(w => w.id).join(","); }
          const m = card.merge;
          const why = `<p>${mention(m && m.assignedTo)} Please do not merge yet. Card ${card.id} has passed testing, but branch <code>${esc(g.branch)}</code> (${esc(prText)}) also carries these cards, which are still in testing:</p><ul>${waiting.map(w => `<li>${cardLinkHtml(w)}</li>`).join("")}</ul>` +
            `<p>Copilot Coding moves this task back to Ready to Start when they have all passed (hold task ${card.hold ? card.hold.id : "on this card"}).</p>`;
          if (m && m.state === "Ready to Start") {
            out(`MERGEGATE BACK ${card.id}: Merge task ${m.id} Ready to Start -> To Do (waiting for ${waiting.map(w => w.id).join(", ")})`);
            detail.actions.push({ back: m.id, card: card.id }); changes++;
            if (!DRY) { await setState(m, "To Do"); await comment(m.id, why);
              teams(m.assignedTo, `Do not merge yet: ${card.id} ${card.title}`, `Its branch also carries ${waiting.map(w => w.id).join(", ")}, still in testing. The Merge task is back in To Do.`, cardUrl(m.id), `Open task ${m.id}`); }
          } else if (m && m.state === "In Progress" && !state.warned[m.id]) {
            out(`MERGEGATE WARN ${card.id}: Merge task ${m.id} is In Progress (left as it is) - waiting for ${waiting.map(w => w.id).join(", ")}`);
            detail.actions.push({ warn: m.id, card: card.id }); changes++;
            if (!DRY) { await comment(m.id, why); state.warned[m.id] = new Date().toISOString();
              teams(m.assignedTo, `Do not merge yet: ${card.id} ${card.title}`, `Its branch also carries ${waiting.map(w => w.id).join(", ")}, still in testing.`, cardUrl(m.id), `Open task ${m.id}`); }
          }
        } catch (e) { out(`MERGEGATE ERR ${card.id} ${e.message}`); detail.errors.push({ id: card.id, msg: e.message }); }
      }
    }
    // Hold tasks whose card no longer shares a branch with cards in testing.
    for (const t of holdTasks) {
      const id = holdParent(t), card = cards.get(id);
      if (!card || handled.has(id) || !card.hold) continue;
      try {
        if (card.status === "passed") await release(card, "no other card sharing its branch is still in testing");
        else out(`MERGEGATE NOTE ${id} has hold task ${t.id} but is itself ${card.status} - left for a person`);
      } catch (e) { out(`MERGEGATE ERR ${id} ${e.message}`); detail.errors.push({ id, msg: e.message }); }
    }
  } catch (e) { out(`MERGEGATE ERR - ${e.message}`); detail.errors.push({ msg: e.message }); }
  out(changes ? `MERGEGATE ${changes} change(s)` : "MERGEGATE none");
  try { fs.mkdirSync(DETAIL, { recursive: true }); fs.writeFileSync(path.join(DETAIL, DRY ? "last-dry-run.json" : "last-run.json"), JSON.stringify(detail, null, 2)); } catch (e) { }
  if (!DRY) { state.lastRunAt = detail.at; fs.writeFileSync(STATE, JSON.stringify(state, null, 2)); }
})();
