const fs=require('fs');
for(const id of [19740,19760,13344,20034,20035,14731,19983,19994,16936,18677]){
  const c=JSON.parse(fs.readFileSync('card-'+id+'.json','utf8'));
  const r=c.route||{}, b=c.billing||{}, t=c.tasks||{};
  console.log([id, (c.workItemType||'').slice(0,3),
    'route='+r.verdict+'/'+r.confidence+'/'+r.basis,
    'bill='+b.decision+'('+(b.value===undefined?'unset':b.value)+')',
    'workable='+JSON.stringify(c.workable),
    'CV='+(c.codingVersion??''),
    'est='+JSON.stringify(c.estimates||{}),
    'img='+JSON.stringify(c.imageFields||[]),
    'md='+((c.markdown||'').length),
    'tasks='+t.taskCount, 'rel='+JSON.stringify(c.relatedIds||[])
  ].join(' | '));
}
