// Builds the HTML description for one sibling card of 20083.
// Usage: node mkdesc.js <sliceKey>  (reads slices.json + findings/<key>.json, writes desc/<key>.html)
const fs=require('fs'),path=require('path');
const dir=__dirname;
const spec=JSON.parse(fs.readFileSync(path.join(dir,'slices.json'),'utf8'));
const key=process.argv[2];
const slice=spec.slices.find(s=>s.key===key);
if(!slice) throw new Error('no slice '+key);
const f=JSON.parse(fs.readFileSync(path.join(dir,'findings',key+'.json'),'utf8'));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const ul=a=>'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
const rows=o=>'<ul>'+Object.entries(o).filter(([,v])=>v&&v!=='none').map(([k,v])=>'<li><b>'+esc(k)+':</b> '+esc(v)+'</li>').join('')+'</ul>';
let h='';
h+='<p><i>Split from <a href="https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/'+spec.parent+'">#'+spec.parent+' NCompass Anywhere - Internal Improvements Projects</a>, which asked to be broken into separate cards delivered together. This card carries one slice of that list verbatim; #'+spec.parent+' remains the umbrella.</i></p>';
h+='<h3>Requirement (verbatim from #'+spec.parent+')</h3>'+ul(slice.bullets);
h+='<h3>Scope</h3><p>'+esc(f.scope)+'</p>';
h+='<h3>Where the work lands</h3>';
h+='<p><b>This is an NCompass Anywhere (WebUI) card, so it has two transports.</b> The same Angular pages run inside NCompass over WebView2 messages and externally over the NCompass.API REST api. A change to a data path must land on both or it is silently absent in one host - an unhandled message type falls through to Case Else, and a missing controller action is a 404. Per the parent card: Projects uses the REST api, not the StockSales SOAP api.</p>';
h+=rows(f.files);
if(f.schema) h+='<h3>Database</h3><p>'+esc(f.schema)+'</p>';
if(f.serverData) h+='<h3>What already exists server-side</h3><p>'+esc(f.serverData)+'</p>';
if(f.reusable) h+='<h3>Reusable logic</h3><p>'+esc(f.reusable)+'</p>';
if(f.questions&&f.questions.length) h+='<h3>Open questions - please answer before coding starts</h3>'+ul(f.questions);
if(f.risk) h+='<h3>Risk</h3><p>'+esc(f.risk)+'</p>';
h+='<h3>Touch parity</h3><p>Per the parent card: this must work on narrow phone screens where touch is the primary input. Horizontal scrolling is acceptable, but any hover state needs a touch alternative - currently done by giving a task a highlighted state in which the clickable options appear, activated on hover on desktop or tap on mobile.</p>';
h+='<p><i>Card raised automatically when splitting #'+spec.parent+'. Billing defaulted to "No charge" on creation - that was not a decision anyone made, so please confirm it before treating this as commercially agreed. Estimates were produced by a code review of releases/'+spec.codingVersion.replace('.','')+' and are a starting point, not a quote.</i></p>';
fs.mkdirSync(path.join(dir,'desc'),{recursive:true});
fs.writeFileSync(path.join(dir,'desc',key+'.html'),h);
console.log(key,'->',h.length,'chars');
