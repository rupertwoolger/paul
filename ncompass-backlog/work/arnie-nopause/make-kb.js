// Builds kb-<id>.md files: exact old passage (from the fetched page) and its replacement.
const fs = require("fs");
const dir = __dirname;
const edits = {
  1076: [
    [0, l => l.replace("start, stop, pause or run jobs on them", "start, stop or run jobs on them")],
    [6, l => l.replace("pause and resume ServerGui processing, run any of its manual jobs", "run any of ServerGui's manual jobs")],
    [18, l => l.replace("the buttons for pause, resume, jobs, shutdown and launching.", "the buttons for jobs, shutdown and launching.")],
    [24, l => l.replace("When somebody presses <em>Pause</em> in the UI, the message", "When somebody runs a job from the UI, the request")],
    [39, l => l.replace("including remote pause/resume, job requests and a graceful remote shutdown", "including remote job requests and a graceful remote shutdown")],
  ],
  1077: [
    [20, l => l.replace("<code>StateRequestHandler.Pause</code> answers <code>state/pause</code>", "<code>JobRequestHandler.Run</code> answers <code>job/run</code>")],
    [30, l => l.replace('"endpoint": "state/pause", "data": { ... } }', '"endpoint": "job/run", "data": { ... } }')],
    [41, l => l.replace("<code>state/pause</code>", "<code>job/run</code>")],
    [44, l => l.replace("<code>StateRequestHandler.Pause</code>", "<code>JobRequestHandler.Run</code>")],
  ],
  1078: [
    [82, l => l.replace("<code>state/eventLog</code>, <code>state/pause</code>, <code>state/resume</code>)", "<code>state/eventLog</code>)")],
    [85, l => l.replace("consumes the bridge's events instead of implementing the callback itself; pause/resume go through the bridge so a remote pause and the local button behave identically.", "consumes the bridge's events instead of implementing the callback itself. There is no pause, locally or remotely: card 22159 removed the window's Pause/Resume button and ARNIE's remote pause went with it, because a paused ServerGui that nobody resumes stops syncing.")],
  ],
  1079: [
    [20, () => ""],
    [21, () => ""],
  ],
  1081: [
    [31, l => l.replace('confirmation), <strong>Pause</strong> / <strong>Resume</strong> (the same as the button in the ServerGui window; a paused ServerGui logs "System paused" in the replication events, as it always has), and', "confirmation) and")
               .replace("A job request returns immediately; watch the event log for its progress.</p>", "A job request returns immediately; watch the event log for its progress. There is no Pause: ServerGui cannot be paused from ARNIE or from its own window, because a paused ServerGui that nobody resumes stops syncing.</p>")],
    [58, l => l.replace("<td>Pause/Stop/jobs return", "<td>Stop/jobs return")],
    [69, l => l.replace("ServerGui can now be paused, resumed, stopped and started by Finde", "ServerGui can now be stopped and started by Finde")],
  ],
};
for (const [id, list] of Object.entries(edits)) {
  const page = JSON.parse(fs.readFileSync(`${dir}/page-${id}.json`, "utf8").replace(/^﻿/, ""));
  const lines = page.content.split(/\n/);
  let out = `# KB page ${id} - ${page.name}\n\nFormat: **${page.format}** (BookStack, book ${page.bookId}). Fetched ${page.updatedAt} revision.\n`;
  out += `Reason: remote Pause/Resume removed from ARNIE (PBI 20578) following the decision on card 22159.\n`;
  if (id === "1077") out += `\nAlso check the diagram image \`w7YWFpbxyPZiTZup-arnie-command-flow.png\` above the routing list: if it labels the command \`state/pause\`, it needs redrawing with \`job/run\` (not checked).\n`;
  if (id === "1079") out += `\nBoth rows are deleted outright: replace each old line with nothing.\n`;
  let n = 0;
  for (const [i, fn] of list) {
    const oldText = lines[i];
    const newText = fn(oldText);
    if (newText === oldText) throw new Error(`no change on ${id} line ${i}`);
    n++;
    out += `\n## Passage ${n}\n\nOld:\n\n\`\`\`html\n${oldText}\n\`\`\`\n\nNew:\n\n\`\`\`html\n${newText === "" ? "(delete this line)" : newText}\n\`\`\`\n`;
  }
  fs.writeFileSync(`${dir}/kb-${id}.md`, out);
  console.log(`kb-${id}.md: ${n} passage(s)`);
}
