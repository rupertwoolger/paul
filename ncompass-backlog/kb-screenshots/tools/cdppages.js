// Pages through the PDF Document Designer via the DevTools port, screenshotting each page and printing console
// messages: node cdppages.js <port> <urlPart> <outPrefix> [pages]
const [port, urlPart, outPrefix, pagesArg] = process.argv.slice(2);
const fs = require("fs");
(async () => {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const t = targets.find(x => x.type === "page" && x.url.includes(urlPart));
  if (!t) { console.log("no target"); process.exit(1); }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id = 0; const pending = new Map();
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? m.error); pending.delete(m.id); }
    else if (m.method === "Runtime.consoleAPICalled") console.log(`console.${m.params.type}:`, m.params.args.map(a => a.value ?? a.description ?? "").join(" ").slice(0, 400));
    else if (m.method === "Runtime.exceptionThrown") console.log("exception:", (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 400));
    else if (m.method === "Log.entryAdded") console.log(`log.${m.params.entry.level}:`, m.params.entry.text.slice(0, 400), m.params.entry.url ?? "");
  };
  await new Promise(r => ws.onopen = r);
  await send("Runtime.enable"); await send("Log.enable");
  const pages = parseInt(pagesArg || "3", 10);
  for (let p = 1; p <= pages; p++) {
    await new Promise(r => setTimeout(r, 2500));
    const info = await send("Runtime.evaluate", { expression: `(() => { const c = document.querySelector('canvas'); const s = [...document.querySelectorAll('span')].find(x => /^Page \\d+ of/.test(x.textContent.trim())); let ink = -1; try { const g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data; ink = 0; for (let i = 0; i < d.length; i += 64) if (d[i] < 200) ink++; } catch (e) { ink = 'n/a ' + e.message; } return { label: s && s.textContent.trim(), w: c && c.width, h: c && c.height, darkSamples: ink }; })()`, returnByValue: true });
    console.log(`page ${p}:`, JSON.stringify(info.result?.value));
    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${outPrefix}-p${p}.png`, Buffer.from(shot.data, "base64"));
    await send("Runtime.evaluate", { expression: `document.querySelector('button[aria-label="Next page"]')?.click()` });
  }
  ws.close();
})();
