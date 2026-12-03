// Evaluates an expression in a WebView2 page: node cdpeval.js <port> <urlPart> "<expression>"
const [port, urlPart, expr] = process.argv.slice(2);
(async () => {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const t = targets.find(x => x.type === "page" && x.url.includes(urlPart));
  if (!t) { console.log("no target:", targets.map(x => `${x.type} ${x.url}`).join(" | ")); process.exit(1); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) { console.log(JSON.stringify(m.result?.result?.value ?? m)); ws.close(); } };
  ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: expr, returnByValue: true, awaitPromise: true } }));
})();
