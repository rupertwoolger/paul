// Screenshots a WebView2 page through the DevTools protocol: node cdpshot.js <port> <urlPart> <out.png> [clickSelector]
const [port, urlPart, out, clickText] = process.argv.slice(2);
const fs = require("fs");
(async () => {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const t = targets.find(x => x.type === "page" && x.url.includes(urlPart));
  if (!t) { console.log("no target; pages:", targets.map(x => x.url).join(" | ")); process.exit(1); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? m.error); pending.delete(m.id); } };
  await new Promise(r => ws.onopen = r);
  if (clickText) {
    // Clicks the first element whose text is exactly clickText (e.g. a box label on the page), to select it.
    const res = await send("Runtime.evaluate", { expression: `(() => { const el = [...document.querySelectorAll('.box, button, span, div')].find(e => e.children.length === 0 && e.textContent.trim() === ${JSON.stringify(clickText)}); if (!el) return 'not found'; (el.closest('.box') || el).dispatchEvent(new MouseEvent('pointerdown', {bubbles: true})); (el.closest('.box') || el).dispatchEvent(new MouseEvent('mousedown', {bubbles: true})); (el.closest('.box') || el).click(); return 'clicked'; })()`, returnByValue: true });
    console.log("click:", JSON.stringify(res.result?.value ?? res));
    await new Promise(r => setTimeout(r, 1200));
  }
  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log("saved", out, t.url);
  ws.close();
})();
