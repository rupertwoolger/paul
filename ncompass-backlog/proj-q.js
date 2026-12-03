const fs=require('fs');
const q=JSON.parse(fs.readFileSync('query-latest.json','utf8'));
const rows=q.items||q.workItems||q.results||q;
const cfg=JSON.parse(fs.readFileSync('config.json','utf8'));
const T=cfg.tags; const prefix='cocoder-';
console.log('rowcount:',rows.length);
for(const r of rows){
  const tags=(r.tags||[]);
  const f=r.fields||{};
  console.log([r.id, r.workItemType||r.type, (r.title||'').slice(0,58),
    '| tags:'+(tags.filter(t=>t.startsWith(prefix)).join(',')||'NONE'),
    '| st:'+(r.state||''),
    '| CV:'+(f['Custom.CodingVersion']??''),
    '| rev:'+(f['Custom.EstimatedCodeReviewMins']??'-'),
    'tst:'+(f['Custom.EstimatedTestMins']??'-'),
    'tok:'+(f['Custom.EstimatedTokenLoadinThousands']??'-'),
    '| chg:'+(r.changedDate||'')].join(' '));
}
