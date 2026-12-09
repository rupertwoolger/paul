'use strict';
// support-api.js against a mock fixture in a throwaway state folder - nothing real is called.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ncsupport-test-'));
const fixture = path.join(tmp, 'fixture');
const state = path.join(tmp, 'state');
process.env.NCSUPPORT_STATE = state;
process.env.NCSUPPORT_MOCK = fixture;
const COP = 900;
fs.mkdirSync(path.join(fixture, 'jobs'), { recursive: true });
fs.mkdirSync(path.join(fixture, 'soap'), { recursive: true });
fs.writeFileSync(path.join(fixture, 'api-overrides.json'), JSON.stringify({ copilotSupportSalespersonCode: COP, reviewStatusCode: 40, returnStatusCode: 41 }));
fs.writeFileSync(path.join(fixture, 'salespersons.json'), JSON.stringify([{ Code: 101, Description: 'Sam' }, { Code: 104, Description: 'Dan' }]));
const H = (Code, StatusCode, SetBy, AssignedTo, t) => ({ Code, StatusCode, SetBySalespersonCode: SetBy, AssignedToSalespersonCode: AssignedTo, SetDateNum: 46349, SetTimeNum: t });
function writeJob(code, over) {
  const j = Object.assign({ Code: code, ServiceJobNo: 'SJ' + code, CurrentStatusCode: 12, CurrentlyAssignedToSalespersonCode: COP,
    StatusHistory: [H(code * 10 + 1, 12, 101, COP, 100)],
    ServiceJobEntries: [{ Code: code * 10, EngineerCode: 101, EngineerDescription: 'Sam', EntryText: 'question', EntryDateNum: 46349, EntryTimeNum: 50 }] }, over);
  fs.writeFileSync(path.join(fixture, 'jobs', code + '.json'), JSON.stringify(j));
}
writeJob(1);
writeJob(2, { CurrentStatusCode: 40, CurrentlyAssignedToSalespersonCode: 104, StatusHistory: [H(21, 40, 101, 104, 100)] });
writeJob(3, { CurrentStatusCode: 40, StatusHistory: [H(31, 40, 101, COP, 100)] });
writeJob(4, { CurrentStatusCode: 12, CurrentlyAssignedToSalespersonCode: 104 }); // not ours
fs.writeFileSync(path.join(fixture, 'post-results.json'), JSON.stringify({ 2: { ReturnCode: 7, ErrorMessage: 'Status change not allowed' } }));

const api = require('../support-api');
const cfg = Object.assign(api.loadConfig(), { replyShowAsPopup: true });
const writes = () => fs.existsSync(path.join(state, 'mock-writes.jsonl')) ? fs.readFileSync(path.join(state, 'mock-writes.jsonl'), 'utf8').trim().split('\n').map(JSON.parse) : [];
const calls = () => fs.readFileSync(path.join(state, 'mock-calls.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);

test('list: union of the assigned-to query and the review-status query, de-duplicated, with the right filters', async () => {
  const jobs = await api.listJobs(cfg);
  assert.deepStrictEqual(jobs.map(j => [j.code, j.mode]).sort(), [[1, 'assigned'], [2, 'review'], [3, 'both']]);
  const q = calls().filter(c => c.method === 'Get_ServiceJobs').slice(-2).map(c => c.params);
  assert.strictEqual(q[0].AssignedToSalespersonCode, COP); assert.strictEqual(q[1].StatusCode, 40);
  for (const p of q) { assert.strictEqual(p.IncludeCompleted, false); assert.strictEqual(p.LoadEntries, false); }
});
test('reply: one reply per assignment - the second is refused and nothing more is written', async () => {
  const r1 = await api.postReply(cfg, 1, 'answer');
  assert.ok(r1.ok, JSON.stringify(r1));
  const r2 = await api.postReply(cfg, 1, 'answer again');
  assert.strictEqual(r2.ok, false);
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 1);
  assert.strictEqual(w.length, 1);
  assert.strictEqual(w[0].entry.AssignToSalespersonCode, 101);
  assert.strictEqual(w[0].entry.NewServiceJobStatusCode, -999);
  assert.strictEqual(w[0].entry.IncludeOnJobReport, false);
  assert.strictEqual(w[0].entry.HasCharge, false);
  assert.strictEqual(w[0].entry.TimeSpent, 0);
});
test('reply: assigning it back to Copilot Support opens a new round that can be answered', async () => {
  writeJob(1, { StatusHistory: [H(11, 12, 101, COP, 100), H(12, 12, COP, 101, 200), H(13, 12, 104, COP, 300)] });
  const r = await api.postReply(cfg, 1, 'second round answer');
  assert.ok(r.ok, JSON.stringify(r));
  assert.strictEqual(r.reassignedTo, 104);
});
test('reply: --to must be one of the job\'s candidates', async () => {
  writeJob(5);
  const r = await api.postReply(cfg, 5, 'x', { to: 555 });
  assert.strictEqual(r.ok, false);
  assert.strictEqual(writes().filter(x => x.entry && x.entry.ServiceJobCode === 5).length, 0);
});
test('reply: both-match reassigns and sets the return status in one entry', async () => {
  const r = await api.postReply(cfg, 3, 'answer');
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 3).pop();
  assert.ok(r.ok);
  assert.strictEqual(w.entry.AssignToSalespersonCode, 101);
  assert.strictEqual(w.entry.NewServiceJobStatusCode, 41);
});
test('reply: a refused status change is not counted as replied and is recorded so it is not retried', async () => {
  const r = await api.postReply(cfg, 2, 'answer');
  assert.strictEqual(r.ok, false); assert.strictEqual(r.refused, true);
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 2).pop();
  assert.strictEqual(w.entry.AssignToSalespersonCode, -999); // review mode: Assigned To left alone
  assert.strictEqual(w.entry.NewServiceJobStatusCode, 41);
  assert.ok(!api.alreadyReplied(r.key));
  assert.ok(api.readJson(path.join(state, 'failed-rounds.json'))[r.key]);
});
test('attachments: at most maxAttachmentsPerQuery different files per round', async () => {
  const dir = path.join(fixture, 'attachments', '1');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 1; i <= 3; i++) fs.writeFileSync(path.join(dir, `n${i}.txt`), 'note ' + i);
  const c2 = Object.assign({}, cfg, { maxAttachmentsPerQuery: 2 });
  await api.fetchAttachment(c2, 1, 'n1.txt');
  await api.fetchAttachment(c2, 1, 'n2.txt');
  await api.fetchAttachment(c2, 1, 'n1.txt'); // re-reading one already fetched is fine
  await assert.rejects(api.fetchAttachment(c2, 1, 'n3.txt'), /limit/);
});
test('soap: a canned Get_ServiceJobs response parses into jobs, entries and history lists', async () => {
  fs.writeFileSync(path.join(fixture, 'soap', 'Get_ServiceJobs.xml'), `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><soap:Body>
<Get_ServiceJobsResponse xmlns="http://www.findesolutions.com/webservices/"><Get_ServiceJobsResult><ReturnCode>0</ReturnCode><ErrorMessage />
<ServiceJobs><NMServiceJob><Code>77</Code><ServiceJobNo>SJ77</ServiceJobNo><Customer><NameField>A &amp; B Ltd</NameField></Customer>
<ServiceJobEntries><NMServiceJobEntry><Code>5</Code><EngineerCode>101</EngineerCode><EntryText>&lt;p&gt;hi&lt;/p&gt;</EntryText></NMServiceJobEntry></ServiceJobEntries>
<CurrentStatusCode>12</CurrentStatusCode><CurrentlyAssignedToSalespersonCode>900</CurrentlyAssignedToSalespersonCode><ParentJob xsi:nil="true" />
<StatusHistory><NMServiceJobStatusHistory><Code>9</Code><SetBySalespersonCode>101</SetBySalespersonCode><AssignedToSalespersonCode>900</AssignedToSalespersonCode></NMServiceJobStatusHistory></StatusHistory>
</NMServiceJob></ServiceJobs></Get_ServiceJobsResult></Get_ServiceJobsResponse></soap:Body></soap:Envelope>`);
  try {
    const j = await api.fetchJob(cfg, 77);
    assert.strictEqual(j.customerName, 'A & B Ltd');
    assert.strictEqual(j.entries.length, 1); assert.strictEqual(j.entries[0].text, '<p>hi</p>');
    assert.strictEqual(j.history[0].setByCode, 101);
    assert.strictEqual(j.assignedToCode, 900);
  } finally { fs.unlinkSync(path.join(fixture, 'soap', 'Get_ServiceJobs.xml')); }
});
test('kb: links are always the permanent /link/<id> form, never the slug URL', () => {
  const lines = api.formatKbHits({ data: [{ type: 'page', id: 1368, name: 'P', book: { name: 'B' }, url: 'https://kb.findesolutions.com/books/x/page/y', preview_html: { content: '<strong>a</strong>' } }, { type: 'book', id: 3, name: 'not a page' }] });
  assert.strictEqual(lines.length, 1);
  assert.ok(lines[0].endsWith('https://kb.findesolutions.com/link/1368'));
  assert.ok(!lines[0].includes('/books/'));
});

// Get_ServiceJobs puts an xsi:nil NMServiceJobEntry first in ServiceJobEntries (seen on the dev site, 26 Nov 2026)
test('a nil placeholder entry in the service job reply is ignored', () => {
  const api = require('../support-api.js');
  const job = api.normaliseJob({ Code: '5', ServiceJobEntries: { NMServiceJobEntry: [null, { Code: '7', EntryText: 'hi', EngineerCode: '1' }] }.NMServiceJobEntry });
  assert.strictEqual(job.entries.length, 1);
  assert.strictEqual(job.entries[0].code, 7);
});

// ---------------------------------------------------------------- queue mode (Rupert, 2 Dec 2026)
const qcfg = (over = {}) => Object.assign({}, cfg, { queue: Object.assign({ statusCodes: [55], excludeTagCodes: [7], minConfidenceForUpdate: 'medium',
  buckets: { 'web-team': { statusCode: null, assignToCode: 121 }, ready: { statusCode: 56, assignToCode: null } } }, over) });
writeJob(60, { CurrentStatusCode: 55, CurrentlyAssignedToSalespersonCode: 104 });
writeJob(61, { CurrentStatusCode: 55, CurrentlyAssignedToSalespersonCode: 104, Tags: [{ TagCode: 7, Description: 'NoPaula' }] });
test('queue: lists open jobs at the queue statuses, leaving out tagged jobs and jobs already assigned to Paula', async () => {
  writeJob(62, { CurrentStatusCode: 55, CurrentlyAssignedToSalespersonCode: COP }); // assigned to Paula: answered as an assigned job
  const r = await api.listQueueJobs(qcfg());
  assert.deepStrictEqual(r.jobs.map(j => [j.code, j.mode, j.roundKey]), [[60, 'queue', '60:Q']]);
  assert.strictEqual(r.tagsAvailable, true);
  const q = calls().filter(c => c.method === 'Get_ServiceJobs').pop().params;
  assert.strictEqual(q.StatusCode, 55); assert.strictEqual(q.LoadTags, true);
  assert.deepStrictEqual(q.TagCodes.items, [7]); assert.strictEqual(q.TagFilterMode, 3);
});
test('queue: off when no statuses are listed', async () => {
  const r = await api.listQueueJobs(qcfg({ statusCodes: [] }));
  assert.deepStrictEqual(r.jobs, []);
});
test('queue: every entry Paula posts is hidden on the job; the job update rides on the reply, the draft is its own entry', async () => {
  const r = await api.postQueueReply(qcfg(), 60, 'reply for the engineer', { assignToCode: 121, draft: 'Hello,\n\nPlease send the web address.', bucket: 'web-team', confidence: 'high' });
  assert.ok(r.ok, JSON.stringify(r));
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 60);
  assert.strictEqual(w.length, 2);
  for (const x of w) assert.strictEqual(x.entry.IncludeOnJobReport, false);
  assert.strictEqual(w[0].entry.AssignToSalespersonCode, 121);
  assert.strictEqual(w[1].entry.AssignToSalespersonCode, -999); assert.strictEqual(w[1].entry.NewServiceJobStatusCode, -999);
  assert.ok(w[1].entry.Description.startsWith('Hello,'));
  const again = await api.postQueueReply(qcfg(), 60, 'again', {});
  assert.strictEqual(again.ok, false);
});
test('queue: nothing is posted on a job that has left the queue', async () => {
  const r = await api.postQueueReply(qcfg(), 61, 'reply', {});
  assert.strictEqual(r.ok, false);
  assert.strictEqual(writes().filter(x => x.entry && x.entry.ServiceJobCode === 61).length, 0);
});
test('queue: a bucket can send a job elsewhere when it is already with a given person, set the entry category and tag the job', async () => {
  writeJob(63, { CurrentStatusCode: 55, CurrentlyAssignedToSalespersonCode: 100000581 });
  const r = await api.postQueueReply(qcfg(), 63, 'needs someone with more experience', { statusCode: 127, assignToCode: 100000581, ifAssignedTo: { 100000581: 100000580 }, categoryCode: 12, tagCodes: [44], bucket: 'experienced', confidence: 'medium' });
  assert.ok(r.ok, JSON.stringify(r));
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 63);
  assert.strictEqual(w[0].entry.AssignToSalespersonCode, 100000580);
  assert.strictEqual(w[0].entry.CategoryCode, -999);                 // the entry's own work category is never touched
  const tag = writes().filter(x => x.method === 'Post_RecordTags' && Number(x.recordCode) === 63).pop();
  assert.ok(tag, 'tag write'); assert.strictEqual(tag.recordType, 'ServiceJob'); assert.deepStrictEqual(tag.add.map(Number), [44]);
});
test('queue recheck: a job sent back to Paula never stays with her - no bucket assignee means back to the sender', async () => {
  writeJob(64, { CurrentStatusCode: 47, CurrentlyAssignedToSalespersonCode: COP });
  const r = await api.postQueueReply(qcfg(), 64, 'looked again', { recheck: true, roundKey: '64:A:H9', sender: 104, statusCode: 127, assignToCode: null, bucket: 'deeper-code', confidence: 'medium' });
  assert.ok(r.ok, JSON.stringify(r));
  const w = writes().filter(x => x.entry && x.entry.ServiceJobCode === 64);
  assert.strictEqual(w[0].entry.AssignToSalespersonCode, 104);
  assert.strictEqual(r.key, '64:A:H9');
});
test('makeEntry: no option can make an entry show on the job report', () => {
  const e1 = api.makeEntry({ copilotSupportSalespersonCode: COP }, 1, 'x', { statusCode: 5, assignTo: 6, popup: true, IncludeOnJobReport: true });
  assert.strictEqual(e1.IncludeOnJobReport, false);
});
