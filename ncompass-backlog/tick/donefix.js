// Replaces `done-check --fix` (Rupert, 20 Oct 2026): reopen cards that were marked Done while a PR or
// child task is still open, EXCEPT cards in backlog.json doneCheckIgnore (ones Rupert has said he will
// sort himself, e.g. 16194 on 19 Oct). Reads tick/donecheck.json written by `done-check --brief`.
const fs = require("fs"), { execSync } = require("child_process");
const H = process.env.USERPROFILE + "/.claude/ncompass-backlog/";
const d = JSON.parse(fs.readFileSync(H + "tick/donecheck.json", "utf8"));
const b = JSON.parse(fs.readFileSync(H + "backlog.json", "utf8"));
const ignore = new Set((b.doneCheckIgnore || []).map(Number));
for (const c of d.cards || []) {
  const id = Number(c.id);
  if (ignore.has(id)) { console.log("DONEFIX skip " + id + " (doneCheckIgnore)"); continue; }
  try {
    execSync('devops-link state ' + id + ' --state "In Progress" --reopen', { stdio: ["ignore", "pipe", "pipe"] });
    console.log("DONEFIX reopened " + id + " " + (c.reasons || []).join("; "));
  } catch (e) { console.log("DONEFIX failed " + id + " exit " + e.status); }
}
