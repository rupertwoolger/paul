// 27 Nov 2026: the testers' questions lane (/backlog-run questions, its own session) stopped on 25 Nov and nine
// questions sat unanswered for two days because nothing in the tick noticed. Prints QUERY-LANE when the lane's
// watcher is not running and questions are waiting; silent otherwise.
const fs = require('fs');
const H = process.env.USERPROFILE + '/.claude/ncompass-backlog/';
let waiting = [];
try { waiting = JSON.parse(fs.readFileSync(H + 'tick/questions.json', 'utf8')); } catch (e) { console.log('QUERY-LANE could not read the waiting tester questions (tick/questions.json)'); process.exit(0); }
const qs = [];
for (const t of waiting || []) for (const q of t.questions || []) qs.push({ card: t.parentId, n: q.n, by: q.askedBy, at: q.askedAt });
let alive = false;
try { const pid = Number(fs.readFileSync(H + 'paul-questions-watch.pid', 'utf8')); process.kill(pid, 0); alive = true; } catch (e) { alive = e && e.code === 'EPERM'; }
if (!alive && qs.length) {
  const oldest = qs.map(q => q.at).sort()[0];
  console.log(`QUERY-LANE DOWN: the testers' questions lane is not running and ${qs.length} question(s) wait (oldest ${oldest}; cards ${[...new Set(qs.map(q => q.card))].join(',')}). Tell Rupert: open a second session and type /backlog-run questions`);
}
