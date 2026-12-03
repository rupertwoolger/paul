const fs=require('fs'),W=__dirname;
const page=JSON.parse(fs.readFileSync(W+'/page-708.json','utf8'));let c=page.content;const imgs=(c.match(/<img/g)||[]).length;
function swap(start,end,neu){const a=c.indexOf(start);if(a<0)throw new Error('start not found: '+start.slice(0,60));if(c.indexOf(start,a+1)>=0)throw new Error('start not unique: '+start.slice(0,60));const b=c.indexOf(end,a);if(b<0)throw new Error('end not found: '+end.slice(0,60));c=c.slice(0,a)+neu+c.slice(b+end.length);}
// 1. processing bullet
swap('the error details are logged into EDIRefreshQueue and the product is retired as described below.','the error details are logged into EDIRefreshQueue and the product is retired as described below.',
'the error details are logged into EDIRefreshQueue and the product is paused as described below.');
// 2. heading + intro + list + stray fragment
swap('<h4 id="bkmrk-retiring">','This stops one bad product holding up the queue.',
`<h4 id="bkmrk-retiring">Pausing a product after an error (which supplier responses stop it being refreshed, and for how long)</h4>
<p id="bkmrk-retiring-intro">When the supplier reports an error for a product, what happens next depends on the supplier's message, which is in the ErrorMsg column of EDIRefreshQueue. Nothing is stopped for ever: every paused product is tried once more after 7 days.</p>
<ul id="bkmrk-retiring-list">
<li class="null"><strong>Invalid model - stock and price both paused (ProcessFlag 13)</strong> when the message contains any of: <em>[MessageCode=310]</em>, <em>Invalid Model</em>, <em>Model code not found</em>, <em>Invalid product number</em>, <em>Item does not exist or is not listed.</em>, <em>is not listed</em>. The supplier does not recognise the product, so both its stock and its price checks are paused for 7 days, whichever check returned the error. When the stock check returns it, the product's price is not requested in that refresh either. (From 11.18. Before that, only the check that returned the error was paused, so the price could still be requested every cycle.)</li>
<li class="null"><strong>That check paused (ProcessFlag 13)</strong> when the message contains any of: <em>Out of stock.</em>, <em>Selling-off w.error</em>, <em>Pricelist not found</em>, <em>Out of catalogue and no stock available</em>, <em>Product is unavailable</em>. Only the check (stock or price) that returned the message is paused for 7 days.</li>
<li class="null"><strong>Retried next cycle (ProcessFlag 1)</strong> when the message contains <em>[NCNOMATCH1]</em> or <em>[NCNOMATCH2]</em> (the reply named a model or barcode NCompass could not match to the product requested), <em>[NCNOREPLY]</em> (the supplier returned nothing for the product) or <em>[MessageCode=999]</em> (Tradeplace's general error, for example "A problem has occurred finding the price"). After 10 failures that check is paused (ProcessFlag 12).</li>
<li class="null"><strong>Paused with an unknown error (ProcessFlag 14)</strong> for any other message.</li>
<li class="null">Rows with ProcessFlag 12, 13 or 14 are put back for one more try (ProcessFlag 1) 7 days after their last error. If that try fails the same way, the product is paused for another 7 days, so a product the supplier still rejects costs one call a week. ProcessFlag 15 rows are not errors and are not retried; the product is simply queued afresh when it is next due.</li>
</ul>`);
// 3. disappears bullet
swap('<li class="null">When a priced product disappears from Tradeplace, the supplier','retires the product (status 13),',
`<li class="null">When a priced product disappears from Tradeplace, the supplier's response pauses it for 7 days (status 13): <em>Model code not found</em> or <em>is not listed</em> pause both its stock and price checks, <em>Product is unavailable</em> pauses the check that returned it.`);
swap('<li class="null">Retired and abandoned products are tried again after 7 days,','<li class="null">Retired and abandoned products are tried again after 7 days,','<li class="null">Paused products (status 12, 13 or 14) are tried again after 7 days,');
const after=(c.match(/<img/g)||[]).length;if(after!==imgs)throw new Error('images '+imgs+'->'+after);
if(/claude/i.test(c))throw new Error('mentions Claude');
fs.writeFileSync(W+'/body-708.html',c);console.log(JSON.stringify({updatedAt:page.updatedAt,images:after,before:page.content.length,after:c.length}));
