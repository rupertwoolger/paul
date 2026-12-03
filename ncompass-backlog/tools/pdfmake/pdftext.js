const pdfjs=require('pdfjs-dist/legacy/build/pdf.js');
(async()=>{const d=await pdfjs.getDocument({data:new Uint8Array(require('fs').readFileSync(process.argv[2]))}).promise;console.log('pages',d.numPages);
for(const p of [1,d.numPages]){const pg=await d.getPage(p);const t=await pg.getTextContent();console.log('--- page',p);console.log(t.items.map(i=>i.str).join(' ').slice(0,1400))}})();
