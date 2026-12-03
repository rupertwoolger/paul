// Answered check (30 Nov 2026, Rupert): a card parked on cocoder-questions whose questions have all been answered
// must come back to the loop. Seven cards sat on the tag with no open Queries task left, because nothing looked.
// Read-only against DevOps; runs every tick (three batched REST calls).
//
// For every PBI/Bug tagged cocoder-questions and not Done/Removed, read its child Tasks whose title starts with
// Queries/Query/Question(s)/Spec Review/Sign-off (the testers' "Questions - " task tagged paul-questions is excluded:
// it stays In Progress for good and belongs to the questions lane). When none of them is open (not Done/Removed):
//   "ANSWERED <card> <closed question task ids | no question task>"   create a Resume task in the inbox
//   "ANSWERED-QSTATE <card> <...>"   the card is in state Queries - a person moves those; shown, never acted on
// A card with an open "Resume - " task assigned to Copilot Coding is skipped: it is already in the inbox.
// --verbose also prints 'ANSWERED-RESUMED <card> <resume task>' for those. Also "ANSWERED ERR <msg>", and "ANSWERED none (n parked)" when nothing qualifies.
const https = require("https");
const ORG = "findesolutions.visualstudio.com", PROJ = "NCompass Advanced Retail", BOT = "cocoding@findesolutions.com";
const pat = process.env.DEVOPS_LINK_PAT, VERBOSE = process.argv.includes("--verbose");
const QTASK = /^\s*(Queries|Query|Questions?|Spec Review|Sign[- ]?off)\b/i;
const isOpen = k => !["Done", "Removed"].includes(k["System.State"]);
const hasTag = (k, t) => new RegExp(`(^|;\\s*)${t}(\\s*;|$)`, "i").test(k["System.Tags"] || "");

function req(method, p, body) {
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

(async () => {
  if (!pat) throw new Error("DEVOPS_LINK_PAT not set");
  const q = await req("POST", `/${PROJ}/_apis/wit/wiql?api-version=7.1`, { query:
    `select [System.Id] from WorkItems where [System.TeamProject] = '${PROJ}' and [System.WorkItemType] in ('Product Backlog Item','Bug') and [System.Tags] contains 'cocoder-questions' and [System.State] not in ('Done','Removed') order by [System.Id]` });
  const ids = q.workItems.map(w => w.id), cards = [];
  for (let i = 0; i < ids.length; i += 200)
    cards.push(...(await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, { ids: ids.slice(i, i + 200), $expand: "Relations" })).value);
  const kidsOf = w => (w.relations || []).filter(r => r.rel === "System.LinkTypes.Hierarchy-Forward").map(r => +String(r.url).split("/").pop());
  const kidIds = [...new Set(cards.flatMap(kidsOf))], kids = {};
  for (let i = 0; i < kidIds.length; i += 200) {
    const b = await req("POST", `/_apis/wit/workitemsbatch?api-version=7.1`, { ids: kidIds.slice(i, i + 200), fields: ["System.Title", "System.State", "System.WorkItemType", "System.Tags", "System.AssignedTo"], errorPolicy: "Omit" });
    for (const k of b.value) if (k) kids[k.id] = k.fields;
  }
  let n = 0;
  for (const w of cards) {
    const ks = kidsOf(w).map(id => ({ id, f: kids[id] })).filter(k => k.f && k.f["System.WorkItemType"] === "Task");
    const resume = ks.find(k => /^\s*Resume - /i.test(k.f["System.Title"]) && isOpen(k.f) && ((k.f["System.AssignedTo"] || {}).uniqueName || "").toLowerCase() === BOT);
    if (resume) { if (VERBOSE) console.log(`ANSWERED-RESUMED ${w.id} ${resume.id}`); continue; }
    const qs = ks.filter(k => QTASK.test(k.f["System.Title"]) && !hasTag(k.f, "paul-questions"));
    if (qs.some(k => isOpen(k.f))) continue;
    const what = qs.length ? qs.map(k => k.id).join(",") : "no question task";
    n++; console.log(`${w.fields["System.State"] === "Queries" ? "ANSWERED-QSTATE" : "ANSWERED"} ${w.id} ${what}`);
  }
  if (!n) console.log(`ANSWERED none (${cards.length} parked)`);
})().catch(e => console.log("ANSWERED ERR " + e.message));
