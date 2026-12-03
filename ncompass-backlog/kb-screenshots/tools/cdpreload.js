// Reloads a WebView2 page (cache bypassed): node cdpreload.js <port> <urlPart>
const [port, urlPart] = process.argv.slice(2);
(async () => {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const t = targets.find(x => x.type === "page" && x.url.includes(urlPart));
  if (!t) { console.log("no target"); process.exit(1); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id === 1) { console.log("reloaded", t.url); ws.close(); } };
  ws.send(JSON.stringify({ id: 1, method: "Page.reload", params: { ignoreCache: true } }));
})();
