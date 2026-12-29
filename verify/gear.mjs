/* Every model in Kedalion's own gear (assets/models/kd-gear.js, kd-security.js, kd-b1.js), each drawn on its own in the lab's viewer, as no page
   shows some of them yet (the LB-4100, the SA-2400) and the pages show the rest only one at a time: each draws, carries the device's
   name and model, has exactly the ports it is built with, lights only what it is told is live, has a cord or wires in exactly the ports
   it should, and its lights with a role are on or off as the device would show them. No page errors, nothing fetched from outside.
   Run from the repository: node verify/gear.mjs [--plant=NAME | --plants | --list]. --list prints what each model has, to write the
   expectations from. Needs Playwright and Chromium (CHROME, default /opt/pw-browsers/chromium). */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = await import("/opt/node22/lib/node_modules/playwright/index.mjs")); }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CHROME = process.env.CHROME || "/opt/pw-browsers/chromium";
const range = function (pre, a, b) { const s = []; for (let k = a; k <= b; k++) s.push(pre + k); return s; };

/* each case: the module, the maker, its options (as source), and what it must have. ports: every port, in any order; lit and plugged:
   exactly these; roles: these lights on (true) or off (false); model: the name it carries */
const CASES = [
  { m: "kd-security", f: "bulletCamera", o: "{}", model: "Outdoor bullet camera", ports: ["LAN"], lit: [], plugged: ["LAN"] },
  { m: "kd-security", f: "bulletCamera", o: "{ cable: false }", model: "Outdoor bullet camera", ports: ["LAN"], lit: [], plugged: [] },
  { m: "kd-security", f: "turretCamera", o: "{}", model: "Outdoor turret camera", ports: ["LAN"], lit: [], plugged: ["LAN"] },
  { m: "kd-security", f: "ptzCamera", o: "{}", model: "PTZ camera", ports: ["LAN"], lit: [], plugged: ["LAN"] },
  { m: "kd-security", f: "videoRecorder", o: '{ name: "B2-NVR-1" }', model: "Video recorder",
    ports: ["USB 3", "USB 2", "LAN 1", "LAN 2", "HDMI", "VGA", "AUDIO IN", "AUDIO OUT", "USB 3 1", "USB 3 2", "eSATA", "PSU 1 AC IN", "PSU 2 AC IN"].concat(range("PoE ", 1, 16)),
    lit: ["LAN 1"], plugged: ["LAN 1"], roles: { PWR: true, REC: true, ALM: false, "HDD 1": true, "HDD 9": true, "PSU 1": true, "PSU 2": true } },
  { m: "kd-security", f: "videoRecorder", o: '{ name: "B2-NVR-7", live: new Set() }', model: "Video recorder", lit: [], plugged: [] },
  { m: "kd-security", f: "videoStorage", o: "{}", model: "Video storage",
    ports: ["USB 1", "USB 2", "MGMT", "DATA 1", "DATA 2", "PSU 1 AC IN", "PSU 2 AC IN"], lit: [], plugged: [], roles: { PWR: true, ALM: false, "LAN 1": false, "LAN 2": false, "DISK 1": true, "DISK 24": true } },
  { m: "kd-security", f: "videoStorage", o: '{ live: new Set(["DATA 1", "DATA 2"]) }', model: "Video storage", lit: ["DATA 1", "DATA 2"], roles: { "LAN 1": true, "LAN 2": true } },
  { m: "kd-security", f: "doorController", o: '{ readers: ["B2-RDR-01", "B2-RDR-02", "B2-RDR-03"] }', model: "Door controller",
    ports: ["READER 1", "READER 2", "READER 3", "READER 4", "ETHERNET"], lit: ["ETHERNET"], plugged: ["READER 1", "READER 2", "READER 3", "ETHERNET"],
    roles: { PWR: true, NET: true, "RDR 1": true, "RDR 2": true, "RDR 3": true, "RDR 4": false, LOCK: false, ALM: false } },
  { m: "kd-security", f: "doorController", o: '{ readers: ["B2-RDR-29", "B2-RDR-30"], live: false }', model: "Door controller",
    lit: [], plugged: ["READER 1", "READER 2"], roles: { NET: false, "RDR 2": true, "RDR 3": false } },
  { m: "kd-security", f: "badgeReader", o: "{}", model: "Badge reader", ports: [], lit: [], plugged: [], roles: { status: true } },
  { m: "kd-security", f: "doorKit", o: '{ readers: ["B2-RDR-25", "B2-RDR-26"] }', model: "Door controller and badge reader",
    ports: ["READER 1", "READER 2", "READER 3", "READER 4", "ETHERNET"], lit: ["ETHERNET"], plugged: ["READER 1", "READER 2", "ETHERNET"], roles: { "RDR 2": true, "RDR 3": false, status: true } },
  { m: "kd-gear", f: "loadBalancer", o: "{}", model: "Load balancer", ports: ["MGMT", "CONSOLE", "USB", "AC IN"].concat(range("LAN/WAN ", 1, 8), range("SFP+ ", 9, 12)), lit: [], plugged: [], roles: { PWR: true, ALM: false } },
  { m: "kd-gear", f: "phoneSystem", o: "{}", model: "Phone system", ports: ["USB", "CONSOLE", "WAN", "LAN 1", "LAN 2", "OPT", "AC IN"].concat(range("FXO ", 1, 4), range("FXS ", 1, 4)), lit: [], plugged: [] },
  { m: "kd-gear", f: "wirelessController", o: "{}", model: "Wireless LAN controller", ports: ["CONSOLE", "USB", "AC IN"].concat(range("LAN ", 1, 8), range("SFP+ ", 9, 12)), lit: [], plugged: [] },
  { m: "kd-gear", f: "deskPhone", o: '{ ext: "2101", name: "KD-PH-2101", ip: "10.20.70.21", lan: true, pc: true }', model: "Desk phone", ports: ["LAN", "PC", "HANDSET", "DC 5V"], lit: ["LAN", "PC"], plugged: ["LAN", "PC"] },
  { m: "kd-gear", f: "lineController", o: "{ lit: true }", model: "Line controller", ports: ["ETH 1", "USB-C"], lit: ["ETH 1"], roles: { RUN: true, ERR: false } },
  { m: "kd-gear", f: "operatorPanel", o: "{ lit: true }", model: "Operator panel", ports: ["ETH"], lit: ["ETH"] },
  { m: "kd-gear", f: "oldAccessSwitch", o: "{ live: new Set() }", model: "Access switch", min: 50, lit: [] },
  { m: "kd-gear", f: "poeSwitch", o: "{ live: new Set() }", model: "Access switch", min: 52, lit: [] },
  { m: "kd-gear", f: "fibreSwitch", o: "{ live: new Set() }", model: "Distribution switch", min: 52, lit: [] },
  /* Building 1's, kept for Building 1 (kd-b1.js): nothing shows them yet */
  { m: "kd-b1", f: "satelliteKit", o: "{}", model: "Satellite kit", ports: ["CABLE"], lit: [], plugged: ["CABLE"] },
  { m: "kd-b1", f: "satelliteKit", o: '{ model: "OT-450", cable: false }', model: "Satellite kit", ports: ["CABLE"], lit: [], plugged: [] },
  { m: "kd-b1", f: "satelliteRouter", o: "{}", model: "Satellite router", ports: ["DISH", "LAN 1", "LAN 2", "LAN 3", "LAN 4", "USB", "AC IN"], lit: ["LAN 1"], plugged: ["DISH", "LAN 1"],
    roles: { PWR: true, SAT: true, INTERNET: true, LAN: true, ALM: false } },
  { m: "kd-b1", f: "satelliteRouter", o: "{ live: new Set() }", model: "Satellite router", lit: [], plugged: ["DISH"], roles: { SAT: false, INTERNET: false, LAN: false } },
  { m: "kd-b1", f: "droneLinkAntenna", o: "{}", model: "Drone link antenna", ports: ["ANT 1", "ANT 2"], lit: [], plugged: ["ANT 1", "ANT 2"] },
  { m: "kd-b1", f: "droneLinkAntenna", o: '{ model: "DLA-480", cable: false }', model: "Drone link antenna", ports: ["ANT 1", "ANT 2"], lit: [], plugged: [] },
  { m: "kd-b1", f: "groundControlStation", o: "{}", model: "Ground control station", ports: ["ETH 1", "ETH 2", "USB", "RF", "DC IN"], lit: ["ETH 1"], plugged: ["ETH 1", "RF"],
    roles: { PWR: true, LINK: true, REC: false } },
  { m: "kd-b1", f: "groundControlStation", o: '{ live: new Set(["ETH 1"]) }', model: "Ground control station", lit: ["ETH 1"], plugged: ["ETH 1"], roles: { LINK: false } },
  { m: "kd-b1", f: "cellRouter", o: "{}", model: "5G router", ports: ["CONSOLE", "WAN/LAN 1", "LAN 2", "LAN 3", "LAN 4", "9-36VDC"], lit: ["WAN/LAN 1"], plugged: ["WAN/LAN 1"],
    roles: { PWR: true, "SIM 1": true, "SIM 2": false, "signal 4": true, "signal 5": false } },
  { m: "kd-b1", f: "cellRouter", o: "{ bars: 1, live: new Set() }", model: "5G router", lit: [], plugged: [], roles: { "signal 1": true, "signal 2": false } },
  /* E4's, in this lab's viewer: a model with no views of its own takes the viewer's */
  { m: "rack-gear", f: "l3Switch", o: "{}", model: "Layer 3 switch", min: 24 }
];
/* each plant: [file, text found, text put in its place]: a slip the check must catch */
const PLANTS = {
  "storage-throws": ["assets/models/kd-security.js", "const W = 438, H = 176, D = 600, Y0 = 4, live = o.live || new Set();", "const W = 438, H = 176, D = 600, Y0 = 4, live = o.live.x;"],
  "storage-lit-idle": ["assets/models/kd-security.js", "const W = 438, H = 176, D = 600, Y0 = 4, live = o.live || new Set();", 'const W = 438, H = 176, D = 600, Y0 = 4, live = o.live || new Set(["DATA 1"]);'],
  "nvr-poe-short": ["assets/models/kd-security.js", "for (let k = 0; k < 16; k++)", "for (let k = 0; k < 15; k++)"],
  "door-light-wrong": ["assets/models/kd-security.js", "+k.slice(4) <= readers.length", "+k.slice(4) <= readers.length + 1"],
  "reader-unmarked": ["assets/models/kd-security.js", "mark.userData.plugged = true;", "mark.userData.plugged = false;"],
  "lb-gone": ["assets/models/kd-gear.js", "export function loadBalancer(o = {}) {", "export function loadBalancer(o = {}) { return new THREE.Group();"],
  "gcs-link-always": ["assets/models/kd-b1.js", '["LINK", has(live, "RF")]', '["LINK", true]'],
  "wx-bars-one-more": ["assets/models/kd-b1.js", "const l = led(COL.ledGreen, k < bars, 0.9);", "const l = led(COL.ledGreen, k <= bars, 0.9);"],
  "dish-unmarked": ["assets/models/kd-b1.js", 'nut.name = "plug:F"; nut.userData.plugged = true;', 'nut.name = "nut";'],
  "kit-no-port": ["assets/models/kd-b1.js", 'named(gl, "port:CABLE", { type: "gland" });', ""],
  /* a close-up worked out from the model's own parts, pointed at nothing: the ports view blank */
  "closeup-nan": ["assets/models/kd-b1.js", "return { dir: dir, at: [p.x, p.y, p.z], dist: dist };", "return { dir: dir, at: [p.x, p.y, NaN], dist: dist };"],
  /* the slip that blanked every E4 model on 29 December 2026: an array's own .at method taken for a point to look at */
  "views-at-method": ["js/kd/view3d.js", "q = Array.isArray(q0) ? { dir: q0 } : q0, d = new THREE.Vector3().fromArray(q.dir).normalize();", "q = Array.isArray(q0) ? Object.assign(q0, { dir: q0 }) : q0, d = new THREE.Vector3().fromArray(q.dir).normalize();"]
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json" };
const PAGE = function (c) {
  return '<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{ "imports": { "three": "./assets/three/three.module.min.js", "three/addons/": "./assets/three/addons/" } }</script></head>' +
    '<body style="margin:0;background:#222"><div id="m3d" style="width:900px"></div><script type="module">import * as M from "./js/kd/view3d.js"; import * as G from "./assets/models/' + c.m + '.js";' +
    'try { window.__v = M.mount(document.getElementById("m3d"), { label: "t", model: "t" }, new Set(), G.' + c.f + "(" + c.o + ")); } catch (e) { window.__err = e.message; }</script></body></html>";
};
function serve(plant, page) {
  return new Promise(function (res) {
    const srv = http.createServer(function (q, r) {
      const p = decodeURIComponent(q.url.split("?")[0]);
      if (p === "/_gear.html") { r.writeHead(200, { "content-type": TYPES[".html"] }); r.end(page.html); return; }
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      let body = fs.readFileSync(f);
      if (plant && path.relative(ROOT, f) === plant[0]) { const t = body.toString(); if (!t.includes(plant[1])) { console.log("PLANT DID NOT APPLY: " + plant[1]); process.exit(2); } body = Buffer.from(t.replace(plant[1], plant[2])); }
      r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(body);
    }).listen(0, "127.0.0.1", function () { res(srv); });
  });
}
const same = function (a, b) { return a.slice().sort().join("|") === b.slice().sort().join("|"); };
async function run(plantName, list) {
  const page = { html: "" }, srv = await serve(plantName ? PLANTS[plantName] : null, page), base = "http://127.0.0.1:" + srv.address().port + "/";
  const B = await chromium.launch({ executablePath: CHROME, args: ["--headless=new", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const fails = [];
  for (const c of CASES) {
    const tag = c.f + "(" + c.o + ")", p = await B.newPage({ viewport: { width: 900, height: 600 } }), errs = [];
    p.on("pageerror", function (e) { errs.push(e.message); });
    p.on("request", function (q) { if (!q.url().startsWith(base) && !q.url().startsWith("data:") && !q.url().startsWith("blob:")) errs.push("outside: " + q.url()); });
    p.on("response", function (r) { if (r.status() >= 400) errs.push(r.status() + " " + r.url()); });
    page.html = PAGE(c);
    await p.goto(base + "_gear.html", { waitUntil: "load" });
    await p.waitForFunction(function () { return window.__err || (window.__v && window.__v.frames() > 0); }, null, { timeout: 20000 }).catch(function () {});
    const g = await p.evaluate(function () { const v = window.__v; return window.__err ? { err: window.__err } : v ? { frames: v.frames(), model: v.model(), ports: v.ports(), lit: v.lit(), plugged: v.plugged(), roles: v.roles() } : null; });
    /* a drawn model fills its canvas with shades; an empty view is one flat colour (its picture a few kilobytes) */
    const cv = await p.$("#m3d canvas"), shot = cv ? await cv.screenshot() : null; if (g && !g.err) g.bytes = shot ? shot.length : 0;
    /* and its close-up of the ports, a view of its own on some models */
    if (g && !g.err && cv) { await p.evaluate(function () { window.__v.look("ports"); }); await p.waitForTimeout(150); const s2 = await cv.screenshot(); g.pbytes = s2.length; }
    await p.close();
    if (list) { console.log(tag, JSON.stringify(g)); continue; }
    const bad = function (what) { fails.push(tag + ": " + what); };
    if (!g || g.err) { bad("didn't draw" + (g && g.err ? " (" + g.err + ")" : "")); continue; }
    if (!(g.frames > 0)) bad("never drew a frame");
    if (!(g.bytes > 15000)) bad("its view is empty (" + g.bytes + " bytes)");
    if (!(g.pbytes > 15000)) bad("its close-up of the ports is empty (" + g.pbytes + " bytes)");
    if (g.model !== "device:" + c.model) bad("carries the name " + g.model + ", not device:" + c.model);
    if (new Set(g.ports).size !== g.ports.length) bad("has a port twice");
    if (c.ports && !same(g.ports, c.ports)) bad("ports " + g.ports.join(",") + " (want " + c.ports.join(",") + ")");
    if (c.min && g.ports.length < c.min) bad("only " + g.ports.length + " ports (want at least " + c.min + ")");
    if (c.lit && !same(g.lit, c.lit)) bad("lit " + (g.lit.join(",") || "none") + " (want " + (c.lit.join(",") || "none") + ")");
    if (c.plugged && !same(g.plugged, c.plugged)) bad("cabled " + (g.plugged.join(",") || "none") + " (want " + (c.plugged.join(",") || "none") + ")");
    Object.keys(c.roles || {}).forEach(function (k) { if (g.roles[k] !== c.roles[k]) bad("light " + k + " " + (g.roles[k] === undefined ? "missing" : g.roles[k] ? "on" : "off") + " (want " + (c.roles[k] ? "on" : "off") + ")"); });
    for (const e of new Set(errs)) bad("page: " + e);
  }
  await B.close(); srv.close();
  return fails;
}

const arg = process.argv.find(function (a) { return a.startsWith("--plant="); });
if (process.argv.includes("--list")) { await run(null, true); process.exit(0); }
if (process.argv.includes("--plants")) {
  let missed = 0;
  for (const name of Object.keys(PLANTS)) { const f = await run(name); console.log((f.length ? "caught " : "MISSED ") + name + (f.length ? ": " + f[0] : "")); if (!f.length) missed++; }
  console.log(missed ? "PLANTS MISSED " + missed : "every plant caught"); process.exit(missed ? 1 : 0);
}
const fails = await run(arg ? arg.slice(8) : null);
if (fails.length) { console.log("FAIL " + fails.length); fails.forEach(function (f) { console.log("  " + f); }); process.exit(1); }
console.log("gear: " + CASES.length + " models drawn on their own, every port, light and cord as built: pass");
