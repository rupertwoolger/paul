// Puts Backlog Priority first in the ORDER BY of twelve shared queries (Rupert, 1 Dec 2026). Changes only the ORDER BY.
//   - four flat tester task queries with no ORDER BY: "order by [Microsoft.VSTS.Common.BacklogPriority], [System.Id]"
//     is appended (the task rows sort by the tasks' own values);
//   - eight developer parent-to-task link queries (Active work / Work to start next for JF, RHW, NC, IW, mode MustContain):
//     [Microsoft.VSTS.Common.BacklogPriority] goes in front of the existing keys. In a link query WIQL sorts the top
//     rows - the Source, the parent cards - and the unprefixed form is what those queries already use (a [Source]. or
//     [Target]. prefix sorted the same; checked read-only 1 Dec 2026), so the cards sort by their own Backlog Priority,
//     which release-runway-order.js keeps (card 25144).
// Each query's live WIQL must equal the copy saved in release-runway-order-wiql\<id>.wiql.txt (refused otherwise) and must not already
// sort on Backlog Priority. Every write is read back. --dry-run prints before/after and writes nothing.
// Run by the seed (release-runway-finish.ps1 -Phase seed; card 25144). David's own test query (2041393c..., personal and
// unreadable by the bot, TF401243) is not here: he sorts it himself from the card's instructions.
// Usage: node release-runway-order-queries.js [--dry-run]     (needs DEVOPS_LINK_PAT: the bot)
const fs = require('fs');
const DRY = process.argv.includes('--dry-run');
const pat = process.env.DEVOPS_LINK_PAT;
if (!pat) { console.log('DEVOPS_LINK_PAT is not set'); process.exit(1); }
const H = { Authorization: 'Basic ' + Buffer.from(':' + pat).toString('base64'), 'Content-Type': 'application/json' };
const WIT = 'https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit';
const BP = '[Microsoft.VSTS.Common.BacklogPriority]';
const FLAT = ['79d995e7-6e0b-4b99-87fc-01fe573e1512', '90c719f8-c33b-47b7-9e98-e9c98f3708ee', '66d8c565-44e2-41f1-9101-b5409fe29b82', 'bfefe2db-6081-4612-bed3-8adc5cba2135'];
const LINK = ['cd9d1b7b-af07-4962-8e5b-f594363f767c', 'fc07791a-affb-4088-b523-db2039e386b5', 'a6f0dc23-d344-4966-8eb7-8a88887f8bd1', '4af3fdf3-68d0-4fa2-802d-6a3d001a84d0',
  '5f361c7e-d711-480b-b537-ef4191a08bd4', '491c2219-86bf-4b5f-99c7-941e13974c2b', 'bec314bb-7cb4-480c-aa1f-003443672af0', 'd120d91a-3758-47a4-a784-303a08dde6fa'];
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const orderOf = w => (/\border by\b([\s\S]*)$/i.exec(norm(w)) || [])[1] || 'NONE';
function rewrite(wiql, link) {
  if (!link) return /\border by\b/i.test(wiql) ? null : wiql.replace(/\s+$/, '') + ` order by ${BP}, [System.Id]`;
  const m = /\border by\s+/i.exec(wiql);
  return m && /WorkItemLinks/i.test(wiql) ? wiql.slice(0, m.index + m[0].length) + BP + ', ' + wiql.slice(m.index + m[0].length) : null;
}
(async () => {
  for (const id of FLAT.concat(LINK)) {
    const link = LINK.includes(id);
    const saved = fs.readFileSync(`${__dirname}/release-runway-order-wiql/${id}.wiql.txt`, 'utf8').split('\n').slice(1).join('\n');
    const live = await (await fetch(`${WIT}/queries/${id}?$expand=wiql&api-version=7.0`, { headers: H })).json();
    if (norm(live.wiql) !== norm(saved)) { console.log(`${live.path} (${id}): REFUSED - the live WIQL differs from the saved copy`); continue; }
    if (/BacklogPriority/i.test(orderOf(live.wiql))) { console.log(`${live.path} (${id}): already sorts on Backlog Priority - left alone`); continue; }
    const wiql = rewrite(live.wiql, link);
    if (!wiql) { console.log(`${live.path} (${id}): REFUSED - not the expected shape`); continue; }
    if (norm(wiql.replace(/\border by[\s\S]*$/i, '')) !== norm(saved.replace(/\border by[\s\S]*$/i, ''))) { console.log(`${id}: REFUSED - the rewrite touched more than the ORDER BY`); continue; }
    if (DRY) {
      // the new WIQL must run (a read: an ad-hoc query, nothing saved)
      const t = await fetch(`${WIT}/wiql?$top=5&api-version=7.0`, { method: 'POST', headers: H, body: JSON.stringify({ query: wiql }) });
      console.log(`${live.path} (${id}) - new WIQL runs: ${t.ok ? 'yes' : 'NO ' + t.status}\n  before: ${orderOf(live.wiql)}\n  after:  ${orderOf(wiql)}`); continue;
    }
    const r = await fetch(`${WIT}/queries/${id}?api-version=7.0`, { method: 'PATCH', headers: H, body: JSON.stringify({ wiql }) });
    if (!r.ok) { console.log(`${live.path} (${id}): WRITE FAILED ${r.status} ${(await r.text()).slice(0, 300)}`); console.log('STOPPING'); return; }
    const back = await (await fetch(`${WIT}/queries/${id}?$expand=wiql&api-version=7.0`, { headers: H })).json();
    const rest = norm(back.wiql.replace(/\border by[\s\S]*$/i, '')) === norm(saved.replace(/\border by[\s\S]*$/i, ''));
    console.log(`${back.path} (${id}): order by now ${orderOf(back.wiql)} | rest unchanged: ${rest}`);
  }
})();
