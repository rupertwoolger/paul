/**
 * One-off migration: claude-* tags -> cocoder-* on live Azure DevOps cards.
 *
 * DRY RUN by default; pass --apply to write. Requires devops-link on PATH and DEVOPS_LINK_PAT.
 *
 * ORDER MATTERS - do not --apply until the user has updated the saved queries that filter on
 * claude-* (the "Claude Coding Queue" view fc78c8ae-... goes empty the moment cards re-tag, and
 * the gate query must be confirmed to filter on CopilotAuto only). After --apply, this script
 * also rewrites backlog.json and config.json tag vocabulary, then the skill prose is renamed and
 * the installer re-run. Finally re-run with no flag: every count should be 0 claude-* remaining.
 */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const STATE = __dirname;

const TAG_MAP = {
  "claude-ready-opus": "cocoder-ready-opus",
  "claude-ready-fable": "cocoder-ready-fable",
  "claude-questions": "cocoder-questions",
  "claude-other-dev": "cocoder-other-dev",
  "claude-in-progress": "cocoder-in-progress",
  "claude-review": "cocoder-review",
  "claude-skip": "cocoder-skip",
  "claude-priority": "cocoder-priority"
};

function run(cmd) {
  return execSync(cmd, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function idsWithTag(tag) {
  // WIQL CONTAINS matches whole tags, and closed cards keep their tags - migrate those too so
  // no claude-* survives anywhere.
  const wiql = `SELECT [System.Id] FROM WorkItems WHERE [System.Tags] CONTAINS '${tag}'`;
  const out = JSON.parse(run(`devops-link query --wiql "${wiql}"`));
  return out.items.map((item) => item.id);
}

let total = 0;
let failures = [];
for (const [oldTag, newTag] of Object.entries(TAG_MAP)) {
  const ids = idsWithTag(oldTag);
  console.log(`${oldTag}: ${ids.length} card(s)${ids.length ? " -> " + ids.join(", ") : ""}`);
  total += ids.length;
  for (const id of ids) {
    const flag = APPLY ? "" : " --dry-run";
    try {
      run(`devops-link tag ${id} --add ${newTag} --remove ${oldTag}${flag}`);
      console.log(`  ${APPLY ? "retagged" : "would retag"} ${id}`);
    } catch (error) {
      // Revision-guarded: a concurrent edit fails one card, never corrupts it. Re-run for these.
      failures.push({ id, oldTag, error: String(error.stderr || error.message).slice(0, 200) });
      console.log(`  FAILED ${id} - re-run the script for it`);
    }
  }
}

console.log(`\n${APPLY ? "Retagged" : "Would retag"} ${total} card(s); ${failures.length} failure(s).`);

if (APPLY && failures.length === 0) {
  // Local state follows the server, never leads it.
  const backlogPath = path.join(STATE, "backlog.json");
  let backlog = fs.readFileSync(backlogPath, "utf8");
  for (const [oldTag, newTag] of Object.entries(TAG_MAP)) {
    backlog = backlog.split(oldTag).join(newTag);
  }
  fs.writeFileSync(backlogPath, backlog);
  console.log("backlog.json vocabulary rewritten.");

  const configPath = path.join(STATE, "config.json");
  let config = fs.readFileSync(configPath, "utf8");
  for (const [oldTag, newTag] of Object.entries(TAG_MAP)) {
    config = config.split(oldTag).join(newTag);
  }
  fs.writeFileSync(configPath, config);
  console.log("config.json tag vocabulary rewritten.");
  console.log("\nNext: rename the skill prose (claude-* -> cocoder-*), re-run the installer,");
  console.log("then re-run this script with no flag - every count should be 0.");
}
if (failures.length) {
  console.log(JSON.stringify(failures, null, 2));
  process.exitCode = 1;
}
