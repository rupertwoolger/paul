// Watches (20 Oct 2026): a person asked the loop to wait for another work item before acting.
// backlog.json watches: [{task, waitFor, until:"Done", then:"<what to do>", added}]. Prints
// "WATCH READY <task> (<waitFor> is <state>): <then>" when the condition is met, else "WATCH waiting ...".
const fs = require("fs"), https = require("https");
const H = process.env.USERPROFILE + "/.claude/ncompass-backlog/";
const b = JSON.parse(fs.readFileSync(H + "backlog.json", "utf8"));
const ws = b.watches || [];
if (!ws.length) { console.log("WATCH none"); process.exit(0); }
const auth = "Basic " + Buffer.from(":" + process.env.DEVOPS_LINK_PAT).toString("base64");
const get = id => new Promise((res, rej) => https.get({ host: "findesolutions.visualstudio.com",
  path: "/_apis/wit/workitems/" + id + "?fields=System.State&api-version=7.1", headers: { Authorization: auth } },
  r => { let s = ""; r.on("data", d => s += d); r.on("end", () => { try { res(JSON.parse(s).fields["System.State"]); } catch (e) { rej(e); } }); }).on("error", rej));
// A watch may wait on several items (waitFor: [ids], 26 Oct 2026, card 23191): it is READY when every one
// has reached an allowed state. "until" is "A|B" or free text; Done is always allowed, Removed when named.
const allowed = w => { const u = w.until || "Done"; const a = u.split("|").map(x => x.trim()).filter(x => /^[A-Za-z ]+$/.test(x));
  if (!a.includes("Done")) a.push("Done"); if (/Removed/.test(u) && !a.includes("Removed")) a.push("Removed"); return a; };
(async () => {
  for (const w of ws) {
    const label = w.task || w.card;
    try {
      // A watch may also wait for a time (notBefore: ISO date-time, 6 Nov 2026, task 15884); waitFor is then optional.
      const ids = w.waitFor === undefined ? [] : [].concat(w.waitFor);
      const sts = [];
      for (const id of ids) sts.push(id + " is " + await get(id));
      if (w.notBefore) sts.push("not before " + w.notBefore);
      const ok = allowed(w);
      const timeMet = !w.notBefore || Date.now() >= Date.parse(w.notBefore);
      const met = timeMet && sts.filter(x => x.includes(" is ")).every(x => ok.includes(x.split(" is ")[1]));
      console.log((met ? "WATCH READY " : "WATCH waiting ") + label + " (" + sts.join(", ") + "): " + w.then);
    } catch (e) { console.log("WATCH error " + label + " " + e.message); }
  }
})();
