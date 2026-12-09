// usage: node descdiff.js <get.json> <desc-dry.json>
const fs = require('fs');
const j = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^﻿/, ''));
const md = j.markdown;
const tag = '<<<CARD-DATA field="Description"';
const s = md.indexOf(tag);
const e = md.indexOf('<<<END-CARD-DATA>>>', s);
const cur = md.slice(md.indexOf('\n', s) + 1, e).trim();
const merged = JSON.parse(fs.readFileSync(process.argv[3], 'utf8').replace(/^﻿/, '')).merged.trim();
let i = 0;
while (i < cur.length && cur[i] === merged[i]) i++;
console.log('cur', cur.length, 'merged', merged.length, 'first diff at', i);
console.log('CUR :', JSON.stringify(cur.slice(Math.max(0, i - 40), i + 160)));
console.log('MINE:', JSON.stringify(merged.slice(Math.max(0, i - 40), i + 160)));
