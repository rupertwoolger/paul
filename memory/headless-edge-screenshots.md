---
name: headless-edge-screenshots
description: "On Rupert's PC, msedge --headless --screenshot exits 0 but writes no file under the tool sandbox; capture pages through --remote-debugging-port + DevTools Page.captureScreenshot"
metadata:
  node_type: memory
  type: reference
  originSessionId: bc43ac65-3f8a-4b9e-9e88-5e778cc46b72
  modified: 2026-10-31T14:18:59.496Z
---

On 31 Oct 2026, agent B2 (Test Tools 1.24 web runner) found that `msedge --headless=new --screenshot=<file> <url>` exits 0 but writes nothing on this PC. Turning off the sandbox for that call was refused.

The method that works:
- start `msedge --headless=new --remote-debugging-port=9333`;
- drive it over the DevTools protocol (`Page.captureScreenshot`) from a small node script.

Working scripts are at `~\.claude\ncompass-backlog\test-scripts\build-1.24\B2\shoot.mjs` and `check.mjs`. Reuse them for any page screenshot work: artifacts, WebUI checks, mock-ups.

Related: [[ncompass-guided-testing-test-scripts]].

16 Nov 2026 (card 24173): to put an artifact's mock-ups on a card, `~\.claude\ncompass-backlog\mockups\24173\shoot.mjs` captures each `<figure>` of a local artifact HTML (wrapped as page.html) to `out\fig-NN.png`. Then `upload-images.ps1` in the same folder uploads them, and `ac.template.md` with `{{IMG:fig-NN}}` is filled from `image-urls.json`. This is quicker than redrawing the mock-ups with the 22110 kit.

**24 Nov 2026:** a headless Edge left running by the 23400 mock-ups (2 Nov, port 9333) blocked the WebUI e2e runner (default CDP port 9333) for 22687. Always stop the headless Edge when the drawing is done; never use port 9333 for drawing.

- Stopping the headless Edge launcher leaves its child processes running and holding the profile folder: after a screenshot run, stop every msedge.exe whose command line names that profile folder (#25038, 30 Nov 2026).
