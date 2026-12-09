// Pickup/hand-back latency for tasks handed to Paul (9 Dec 2026 baseline, used by the one-week review). Usage: node latency.js <devops-link query output .json> <events out .json>; needs DEVOPS_LINK_PAT.
// Read-only: for tasks the bot has held in the last 14 days, measure how long a hand-to-Paul waited
// for pickup (-> In Progress by the bot) and for the hand-back (assigned away from the bot).
const fs = require('fs');
const ids = require(process.argv[2]).items.map(x => x.id);
const pat = process.env.DEVOPS_LINK_PAT;
const auth = 'Basic ' + Buffer.from(':' + pat).toString('base64');
const BOT = 'cocoding@findesolutions.com';
const since = Date.now() - 14 * 864e5;
async function updates(id) {
  const r = await fetch(`https://findesolutions.visualstudio.com/_apis/wit/workItems/${id}/updates?api-version=7.1`, { headers: { Authorization: auth } });
  if (!r.ok) return [];
  return (await r.json()).value;
}
const uniq = v => (v && (v.uniqueName || v)) || '';
(async () => {
  const events = [];
  let i = 0;
  async function worker() {
    while (i < ids.length) {
      const id = ids[i++];
      const ups = await updates(id);
      let state = null, assigned = null, title = '';
      const hist = [];
      for (const u of ups) {
        const f = u.fields || {};
        if (f['System.Title']) title = f['System.Title'].newValue || title;
        if (f['System.State']) state = f['System.State'].newValue;
        if (f['System.AssignedTo']) assigned = uniq(f['System.AssignedTo'].newValue).toLowerCase();
        const by = uniq(u.revisedBy).toLowerCase();
        const at = Date.parse((f['System.ChangedDate'] || {}).newValue || u.revisedDate);
        hist.push({ state, assigned, by, at, byName: (u.revisedBy || {}).displayName });
      }
      // A hand-to-Paul: a revision by a person (not the bot) leaving it Ready to Start on the bot,
      // where the previous revision was not already that.
      for (let k = 0; k < hist.length; k++) {
        const h = hist[k], p = hist[k - 1];
        const isHand = h.assigned === BOT && h.state === 'Ready to Start' && h.by !== BOT &&
          !(p && p.assigned === BOT && p.state === 'Ready to Start');
        if (!isHand || h.at < since) continue;
        let pick = null, back = null;
        for (let m = k + 1; m < hist.length; m++) {
          const x = hist[m];
          if (!pick && x.state !== 'Ready to Start') pick = x;
          if (x.assigned !== BOT || ['Done', 'Removed'].includes(x.state)) { back = x; break; }
        }
        events.push({ id, title, from: h.byName, at: new Date(h.at).toISOString(),
          pickupMin: pick ? Math.round((pick.at - h.at) / 6e4) : null,
          pickState: pick && pick.state, pickedByBot: pick ? pick.by === BOT : null,
          backMin: back ? Math.round((back.at - h.at) / 6e4) : null });
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, worker));
  fs.writeFileSync(process.argv[3], JSON.stringify(events, null, 1));
  const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
  const hr = d => new Date(d).getHours(), dow = d => new Date(d).getDay();
  const groups = { all: events, workingHours: events.filter(e => dow(e.at) >= 1 && dow(e.at) <= 5 && hr(e.at) >= 8 && hr(e.at) < 18) };
  for (const who of [...new Set(events.map(e => e.from))]) groups['from ' + who] = events.filter(e => e.from === who);
  for (const [k, ev] of Object.entries(groups)) {
    const p = ev.filter(e => e.pickupMin != null && e.pickedByBot).map(e => e.pickupMin);
    const b = ev.filter(e => e.backMin != null).map(e => e.backMin);
    console.log(`${k.padEnd(28)} n=${String(ev.length).padStart(3)}  pickup p50=${q(p, .5)} p75=${q(p, .75)} p90=${q(p, .9)} max=${q(p, 1)} min | hand-back p50=${q(b, .5)} p75=${q(b, .75)} p90=${q(b, .9)} min | not yet picked up=${ev.filter(e => e.pickupMin == null).length}`);
  }
})();
