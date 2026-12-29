/* The lab driven in a browser, as a student uses it: every pane loads clean; a device's command line answers and refuses a change;
   the history keys; the suggestion buttons; the 3D model draws and turns; the register's filters, its "more" and a finding's own page;
   the diagram reached and opened by keyboard, the heading focused after; the nav and trail; Back; Easier reading kept across panes.
   Run from the repository: node verify/drive.mjs [--plant=NAME | --plants]. Each plant changes one served file the way a slip would,
   and the drive must fail on it. Needs Playwright and Chromium (CHROME, default /opt/pw-browsers/chromium). */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch (e) { ({ chromium } = await import("/opt/node22/lib/node_modules/playwright/index.mjs")); }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const arg = process.argv.find(function (a) { return a.startsWith("--plant="); });
/* each plant: [file, text found, text put in its place] */
const PLANTS = {
  "readonly-off": ["js/kd/b2net.js", "if (CHANGES.test(line)) return { out: READ_ONLY.slice(), prompt: host() };", "if (false) return 0;"],
  "linux-readonly-off": ["js/kd/b2net.js", "if (LX_CHANGES.test(line)) return { out: READ_ONLY_LX.slice(), prompt: prompt() };", "if (false) return 0;"],
  "filters-ignored": ["js/panes/vulns.js", 'f.addEventListener("change", function () { go(read()); });', ""],
  "diagram-not-links": ["js/panes/b2.js", "g += '<a href=\"#/device/' + id + '\" class=\"dev", "g += '<a data-href=\"#/device/' + id + '\" class=\"dev"],
  "no-3d": ["js/kd/view3d.js", "export function mount(holder, x, up, made) {", "export function mount(holder, x, up, made) { return null;"],
  "heading-not-focused": ["js/app.js", 'if (t && lastKey !== null) t.focus({ preventScroll: true });', 'if (false) 0;'],
  "history-keys-off": ["js/panes/device.js", 'if (e.key === "ArrowUp" && hp > 0)', 'if (false)'],
  "suggestions-dead": ["js/panes/device.js", 'b.addEventListener("click", function () { run(b.dataset.cmd);', 'b.addEventListener("dblclick", function () { run(b.dataset.cmd);'],
  "link-against-stop": ["js/app.js", '<a href="#/building/1">Go to Building 1</a></p>', '<a href="#/building/1">Go to Building 1</a>.</p>'],
  "nav-not-marked": ["js/app.js", 'if (a.dataset.nav === which) a.setAttribute("aria-current", "page");', 'if (false) 0;'],
  /* slice 2: the closets */
  "closet-boxes-dead": ["js/panes/b2.js", "'<a href=\"' + q[3] + '\" class=\"dev\"", "'<a data-href=\"' + q[3] + '\" class=\"dev\""],
  "idf-route-missing": ["js/app.js", 'else if (p[0] === "idf" && p[1])', "else if (false)"],
  "plugged-table-gone": ["js/panes/device.js", "const plugged = rec ? section(", "const plugged = false ? section("],
  /* the models from the owner's photographs of 29 December 2026 */
  "attached-unlit": ["js/panes/device.js", "const live = new Set(Array.from(up).concat(Object.keys(x.attached || {})));", "const live = new Set(up);"],
  "kd-model-missing": ["js/kd/view3d.js", "if (make) return make(", "if (false) return make("],
  "wrong-port-lit": ["assets/models/kd-gear.js", 'const name = "Gi0/" + pp[0], lit = has(live, name)', 'const name = "Gi0/" + pp[0], lit = has(live, "Gi0/" + (pp[0] + 1))'],
  "line-model-gone": ["js/app.js", "IDF.mount(app, sim(), p[1]);", ""],
  "asset-unlinked": ["js/panes/vulns.js", "const w = f.building === 2 ? whereIs(f.asset) : null;", "const w = null;"],
  /* the models from the owner's second photographs (29 December 2026) */
  "pair-model-gone": ["js/panes/device.js", 'const h2 = root.querySelector("#m3d2");', "const h2 = null;"],
  "pair-wrong-port": ["js/panes/device.js", 'px: { live: new Set(["LAN 1"])', 'px: { live: new Set(["LAN 2"])'],
  "pair-buttons-dead": ["js/panes/device.js", "controls(h2, v);", ""],
  "phone-pc-unlit": ["js/panes/idf.js", "lan: true, pc: true }", "lan: true, pc: false }"],
  /* the closet's cameras, recorder and doors (the owner's third photographs) */
  "sec-gone": ["js/panes/idf.js", "    security(c, sws, doors);", "    \"\";"],
  "sec-swap-dead": ["js/panes/idf.js", "if (!g || v3.current === g.kind) return;", "return;"],
  "nvr-wrong-lan": ["js/panes/idf.js", 'return { name: g.p.name, live: new Set(["LAN 1"]) };', 'return { name: g.p.name, live: new Set(["LAN 2"]) };'],
  "door-readers-short": ["js/panes/idf.js", "readers: g.p.readers };", "readers: g.p.readers.slice(1) };"],
  "cam-unplugged": ["assets/models/kd-security.js", "  if (o.cable !== false) patch(g, C.jack, [[42, 120, 130]", "  if (false) patch(g, C.jack, [[42, 120, 130]"],
  /* slice 3: Building 1's MDF */
  "b1-route-missing": ["js/app.js", 'else if (p[0] === "building" && p[1] === "1")', "else if (false)"],
  "b1-diagram-dead": ["js/panes/b1.js", "g += '<a href=\"#/device/' + id + '\" class=\"dev", "g += '<a data-href=\"#/device/' + id + '\" class=\"dev"],
  "b1-crumb-says-b2": ["js/app.js", 'crumbs([CHAIR, ["Building " + DEV.buildingOf(s.d[p[1]]), "#/building/" + DEV.buildingOf(s.d[p[1]])]]', 'crumbs([CHAIR, ["Building 2", "#/building/2"]]'],
  "b1-nav-unmarked": ["hq.html", 'data-nav="b1"', 'data-nav="b1x"'],
  "b1-rules-gone": ["js/panes/b1.js", 'rules(sim, "fwpps") +', '"" +'],
  "sat-kit-no-model": ["js/kd/view3d.js", 'if (x.kind === "dish") return', "if (false) return"],
  "sat-router-dark": ["js/kd/view3d.js", "KB1.satelliteRouter({ live: up })", "KB1.satelliteRouter({ live: new Set() })"],
  "b2-cables-leak": ["js/panes/b2.js", '&& (R[c.a.dev] === "mdf" || R[c.b.dev] === "mdf")', ""],
  "b1-device-says-b2": ["js/panes/device.js", "export function buildingOf(x) { return (x && x.building) || 2; }", "export function buildingOf(x) { return 2; }"],
  "b1idf-route-missing": ["js/app.js", 'p[0] === "building" && p[1] === "1" && p[2] === "idf" && p[3]', 'false'],
  "b1idf-closet-box-dead": ["js/panes/b1.js", "'<a href=\"#closets-' + q[0] + '\" class=\"dev\"", "'<a data-href=\"#closets-' + q[0] + '\" class=\"dev\""],
  "b1idf-where-says-b2": ["js/panes/idf.js", '(c.building === 1 ? "#/building/1/idf/" : "#/idf/")', '"#/idf/"'],
  "b1idf-flight-swap-dead": ["js/panes/b1idf.js", 'v4.swap(M.flightModel(k,', 'void (M.flightModel(k,'],
  "b1idf-gcs-rf-uncabled": ["js/kd/view3d.js", 'if (kind === "gcs") return KB1.groundControlStation(o || {});', 'if (kind === "gcs") return KB1.groundControlStation({ live: new Set(["ETH 1"]) });'],
  "b1idf-bays-gone": ["js/panes/b1idf.js", ": c.rec.bays ? bays(c) :", ": c.rec.bays ? \"\" :"],
  "b1-finding-unlinked": ["js/panes/vulns.js", "f.building === 1 ? whereIs1(f.asset) : null", "null"],
  "name-into-status": ["js/net/swcli.js", 'pad(p.desc, 18) + " " + pad(p.shutdown ? "disabled"', 'pad(p.desc, 19) + pad(p.shutdown ? "disabled"'],
  /* the diagrams' labels with Easier reading on */
  "b1-boxes-narrow": ["js/panes/b1.js", 'satedge: [368, 252, 264, "Satellite edge router"]', 'satedge: [380, 252, 240, "Satellite edge router"]'],
  "b2-closet-box-narrow": ["js/panes/b2.js", 'y="760" width="340" height="64"', 'y="760" width="330" height="64"']
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".ico": "image/x-icon" };
function serve(plant) {
  return new Promise(function (res) {
    const srv = http.createServer(function (q, r) {
      const p = decodeURIComponent(q.url.split("?")[0].split("#")[0]), f = path.join(ROOT, p === "/" ? "index.html" : p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      let body = fs.readFileSync(f);
      if (plant && path.relative(ROOT, f) === plant[0]) { const t = body.toString(); if (!t.includes(plant[1])) { console.log("PLANT DID NOT APPLY: " + plant[1]); process.exit(2); } body = Buffer.from(t.replace(plant[1], plant[2])); }
      r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); r.end(body);
    });
    srv.listen(0, "127.0.0.1", function () { res(srv); });
  });
}

async function drive(plantName) {
  const srv = await serve(plantName ? PLANTS[plantName] : null), base = "http://127.0.0.1:" + srv.address().port + "/";
  const B = await chromium.launch({ executablePath: process.env.CHROME || "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
  const fails = [], ok = function (cond, what) { if (!cond) fails.push(what); };
  const p = await B.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on("pageerror", function (e) { errs.push(e.message); }); p.on("requestfailed", function (r) { errs.push("failed " + r.url()); });
  p.on("response", function (r) { if (r.status() >= 400) errs.push(r.status() + " " + r.url()); });
  /* a change of hash keeps the document, so the last pane's model handles are cleared first: a check never reads a stale model */
  const go = async function (h) { await p.evaluate(function () { window.__m3d = null; window.__m3d2 = null; window.__m3d3 = null; window.__m3d4 = null; }).catch(function () {}); await p.goto(base + "hq.html" + h, { waitUntil: "load" }); await p.waitForTimeout(250); };
  const termText = function () { return p.$eval("#term", function (t) { return t.textContent; }); };
  const typeCmd = async function (c) { await p.fill("#term-line", c); await p.press("#term-line", "Enter"); await p.waitForTimeout(60); };
  /* a laid-out switch's model: it has the switch's own ports (fam1 to famN and the extra ones), and its lit ports are exactly the ones
     with a live link: the cables up given, and every port the page lists under What's plugged in */
  const modelLit = async function (name, fam, n, extra, cablesUp) {
    await p.waitForFunction(function () { return window.__m3d && window.__m3d.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
    const m = await p.evaluate(function () { return window.__m3d && window.__m3d.lit ? { ports: window.__m3d.ports(), lit: window.__m3d.lit(), frames: window.__m3d.frames() } : null; });
    if (!m || !(m.frames > 0)) { ok(false, name + ": the model never drew"); return; }
    const want = Array.from({ length: n }, function (_, i) { return fam + (i + 1); }).concat(extra), missing = want.filter(function (q) { return m.ports.indexOf(q) < 0; });
    ok(!missing.length, name + ": the model lacks the switch's ports " + missing.slice(0, 6).join(", "));
    const plugged = await p.$$eval("#plugged tbody tr", function (rs) { return rs.map(function (r) { return r.cells[0].textContent.trim(); }); }).catch(function () { return []; });
    const exp = Array.from(new Set(cablesUp.concat(plugged))).sort().join(","), got = m.lit.slice().sort().join(",");
    ok(exp === got, name + ": the model's lit ports aren't its live ones (lit " + m.lit.length + ", live " + exp.split(",").length + ")");
  };
  try {
    /* every pane loads, with its heading, title, one footer, no errors */
    const PANES = [["#/", "The CIO’s chair"], ["#/building/2", "Building 2"], ["#/device/core1", "Core switch 1"], ["#/device/dcinfra", "Infrastructure server"], ["#/device/fwedge", "Edge firewall"],
      ["#/device/edge", "Edge router"], ["#/device/ontxw", "Fibre terminal"], ["#/soc", "Security operations"], ["#/vulns", "Vulnerability register"], ["#/vulns/KD-V-00001", "KD-V-00001"],
      ["#/idf/01", "IDF-01"], ["#/idf/07", "IDF-07"], ["#/device/dist", "Distribution switch"], ["#/device/i07s1", "IDF-07 switch 1"], ["#/device/i07s2", "IDF-07 switch 2"], ["#/vulns/KD-V-01820", "KD-V-01820"],
      ["#/building/1/idf/03", "IDF-03"], ["#/building/1/idf/09", "IDF-09"], ["#/device/b1i03s1", "Building 1 IDF-03 switch 1"], ["#/vulns/KD-V-00030", "KD-V-00030"],
      ["#/building/1", "Building 1"], ["#/device/b1core1", "Building 1 core switch 1"], ["#/device/b1dist", "Building 1 distribution switch"], ["#/device/fwhas", "Harrowgate's firewall"], ["#/device/ppsw2", "Prairie Point's switch 2"],
      ["#/device/fwsat", "Satellite line firewall"], ["#/device/satedge", "Satellite line edge router"], ["#/device/corvus", "Corvus Orbital's satellite router"], ["#/device/satkit", "Corvus Orbital's satellite kit"], ["#/building/3", "Building 3"]];
    for (const [h, title] of PANES) {
      await go(h); const t = await p.evaluate(function () { const h1 = document.querySelector("#pane-title"); return { h1: h1 && h1.textContent.trim(), title: document.title, foot: document.querySelectorAll("#cwp-footer").length }; });
      ok(t.h1 && t.h1.toLowerCase().includes(title.toLowerCase()), h + ": heading " + JSON.stringify(t.h1)); ok(t.title.includes(t.h1 || "?"), h + ": title " + t.title); ok(t.foot === 1, h + ": " + t.foot + " footers");
    }
    /* no link in running text is set against punctuation: its focus ring (3px, hugging the link) would touch it. Every pane, and the
       not-found ones */
    for (const h of PANES.map(function (x) { return x[0]; }).concat(["#/building/1", "#/device/nothing", "#/vulns/KD-V-99999", "#/nowhere", "#/idf/13", "#/building/1/idf/13", "#/building/1/idf/08"])) {
      await go(h); const tight = await p.evaluate(function () { const out = [];
        for (const a of document.querySelectorAll("#app a, header a, footer a")) { if (!a.closest("p,li,td,dd,figcaption")) continue;
          const nx = a.nextSibling, pv = a.previousSibling;
          if (nx && nx.nodeType === 3 && /^[.,;:!?)\]]/.test(nx.textContent)) out.push(a.textContent.trim() + " + " + JSON.stringify(nx.textContent.slice(0, 2)));
          if (pv && pv.nodeType === 3 && /[(\[]$/.test(pv.textContent)) out.push(JSON.stringify(pv.textContent.slice(-2)) + " + " + a.textContent.trim()); }
        return out; });
      ok(!tight.length, h + ": a link set against punctuation: " + tight.join("; "));
    }
    for (const n of [["#/", "cio"], ["#/building/1", "b1"], ["#/building/2", "b2"], ["#/device/fwhas", "b1"], ["#/device/core1", "b2"], ["#/soc", "soc"], ["#/vulns", "vulns"]]) {
      await go(n[0]); ok(await p.evaluate(function (w) { const a = document.querySelector('[data-nav="' + w + '"]'); return !!a && a.getAttribute("aria-current") === "page"; }, n[1]), n[0] + ": its nav item isn't marked current");
    }

    /* a switch's command line: answers, refuses a change, remembers, suggestions run */
    await go("#/device/core1");
    await typeCmd("show standby brief"); ok(/Vl10\s/.test(await termText()), "core1: show standby brief didn't answer");
    await typeCmd("configure terminal"); const t1 = await termText(); ok(/Read-only session/.test(t1), "core1: configure terminal wasn't refused");
    ok(!/\(config\)#/.test(await p.$eval("#term-prompt", function (e) { return e.textContent; })), "core1: the prompt went into configuration mode");
    await p.focus("#term-line"); await p.keyboard.press("ArrowUp"); await p.keyboard.press("ArrowUp");
    ok(await p.inputValue("#term-line") === "show standby brief", "core1: the up arrow doesn't bring back earlier commands");
    await p.fill("#term-line", "");
    const before = (await termText()).length; await p.click("button.cmd >> nth=3"); await p.waitForTimeout(80); ok((await termText()).length > before + 40, "core1: a suggestion button didn't run");
    ok(await p.$eval("#cfg pre", function (e) { return /hostname KD-B2-CORE1/.test(e.textContent); }), "core1: the running configuration isn't shown");

    /* the 3D model draws, and turns when asked */
    await p.waitForFunction(function () { return window.__m3d && window.__m3d.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
    const f0 = await p.evaluate(function () { return window.__m3d ? window.__m3d.frames() : -1; });
    ok(f0 > 0, "core1: the 3D model never drew");
    if (f0 > 0) {
      await p.click(".m3d-ctl button[data-t]"); await p.waitForTimeout(400);
      ok(await p.evaluate(function () { return window.__m3d.frames(); }) > f0, "core1: Turn didn't draw the model again");
      const shot = await (await p.$("#m3d canvas")).screenshot(); ok(shot.length > 20000, "core1: the model's canvas looks empty (" + shot.length + " bytes)");
    }
    ok(await p.$eval("#m3d-list", function (e) { return /Gi0\/21/.test(e.textContent); }), "core1: the live links list doesn't name the port-channel's ports");

    /* the server: answers, refuses a change */
    await go("#/device/dcinfra");
    await typeCmd("chronyc sources"); ok(/\^\*/.test(await termText()), "dcinfra: chronyc sources didn't answer");
    await typeCmd("sudo systemctl stop chrony"); ok(/Read-only session/.test(await termText()), "dcinfra: stopping a service wasn't refused");
    await typeCmd("systemctl status chrony"); ok(/active \(running\)/.test(await termText()), "dcinfra: the time service isn't running after the refused stop");

    /* the register: filters, the count, more, a finding */
    await go("#/vulns");
    const count = function () { return p.$eval("#vrows", function (e) { const c = e.querySelector("caption"); return c ? c.textContent : ""; }); };
    ok(/^Findings: 153 match/.test(await count()), "register: opens on 153 open findings: " + await count());
    await p.selectOption("#vfilter select[name=status]", "overdue"); await p.waitForTimeout(200);
    ok(/^Findings: 73 match/.test(await count()), "register: past their fix-by date should be 73: " + await count());
    ok(/status=overdue/.test(p.url()), "register: the filter isn't in the address (Back wouldn't keep it)");
    await p.selectOption("#vfilter select[name=status]", "open"); await p.waitForTimeout(150);
    await p.fill("#vfilter input[name=q]", "B2-CAM"); await p.waitForTimeout(600);
    const cams = await p.$$eval("#vrows tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    ok(cams.length > 0 && cams.every(function (t) { return t.includes("B2-CAM"); }), "register: searching B2-CAM shows other assets (" + cams.length + " rows)");
    ok(await p.evaluate(function () { return document.activeElement && document.activeElement.name === "q"; }), "register: typing in the search box lost its focus");
    await p.click("#vreset"); await p.waitForTimeout(200); ok(/^Findings: 153 match; showing 50/.test(await count()), "register: Clear the filters didn't bring back all 153");
    await p.click("#vmore"); await p.waitForTimeout(200); ok(/showing 100/.test(await count()), "register: Show more didn't show 100");
    const firstId = await p.$eval("#vrows tbody tr a", function (a) { return a.textContent.trim(); });
    await p.click("#vrows tbody tr a"); await p.waitForTimeout(200);
    ok(await p.$eval("#pane-title", function (e) { return e.textContent.trim(); }) === firstId, "register: a finding's link didn't open its page");
    ok(await p.evaluate(function () { return document.activeElement && document.activeElement.id === "pane-title"; }), "register: a finding's heading isn't focused when it opens");
    ok(/Its score: \d/.test(await p.textContent("#app")) && /The impact, from/.test(await p.textContent("#app")) && /exploitab/i.test(await p.textContent("#app")), "register: a finding doesn't show its score worked out");
    await p.goBack(); await p.waitForTimeout(250); ok(/^Findings: 153 match/.test(await count()), "register: Back didn't return to the register");

    /* the diagram by keyboard: Tab reaches a device, Enter opens it, its heading takes the focus */
    await go("#/building/2");
    let reached = null;
    for (let i = 0; i < 80 && !reached; i++) { await p.keyboard.press("Tab"); reached = await p.evaluate(function () { const a = document.activeElement; return a && a.closest && a.closest("svg") && a.getAttribute("href") === "#/device/core1" ? a.getAttribute("aria-label") : null; }); }
    ok(reached && /Core switch 1/.test(reached), "diagram: Tab never reached Core switch 1 in the drawing");
    if (reached) {
      await p.keyboard.press("Enter"); await p.waitForTimeout(300);
      ok(/#\/device\/core1$/.test(p.url()), "diagram: Enter on Core switch 1 didn't open it");
      ok(await p.evaluate(function () { return document.activeElement && document.activeElement.id === "pane-title"; }), "diagram: the device's heading isn't focused when it opens");
      ok(await p.$eval("#trail", function (t) { return /Building 2/.test(t.textContent) && /Core switch 1/.test(t.textContent); }), "diagram: the trail doesn't say where you are");
    }

    /* the closets (slice 2): the diagram's two boxes go to their lists; the closets' table opens a closet; a closet's switches and their
       ports; a closet switch's own command line, what's plugged in, and its model with every live port lit and no other (a cable up, or a
       device plugged in); a production closet's controller and panel; a finding linked to its switch */
    await go("#/building/2");
    const box = await p.$('svg.net a[href="#closets"]'); ok(!!box, "diagram: no box for the offices' closets that goes to the list");
    if (box) { await box.click(); await p.waitForTimeout(250); ok(await p.evaluate(function () { const h = document.querySelector("#closets h2"); return document.activeElement === h && h.getBoundingClientRect().top < 200; }), "diagram: the offices' closets box didn't go to the closets' list"); }
    ok(!!await p.$('svg.net a[href="#floor"]'), "diagram: no box for the floor's closets that goes to the production floor");
    const rows = await p.$$eval("#closets tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    ok(rows.length === 12, "closets: " + rows.length + " rows, not 12"); ok(rows.filter(function (r) { return /1 out of support/.test(r); }).length === 5, "closets: five closets should each show one old switch");
    ok(/access-list PROD-OUT extended deny ip any any log/.test(await p.textContent("#floor pre")), "the production floor doesn't show the firewall's rules");
    await p.click('#closets a[href="#/idf/07"]'); await p.waitForTimeout(300);
    ok(/#\/idf\/07$/.test(p.url()) && await p.evaluate(function () { return document.activeElement && document.activeElement.id === "pane-title"; }), "closets: IDF-07's link didn't open it with its heading focused");
    ok(await p.$eval("#trail", function (t) { return /Building 2/.test(t.textContent) && /IDF-07/.test(t.textContent); }), "IDF-07: the trail doesn't say where you are");
    const swRows = await p.$$eval("#switches tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    ok(swRows.length === 3 && /MSW-1100\s*Out of support/.test(swRows[0]) && /Te0\/1 to Te0\/25/.test(swRows[1]) && /210\.0 of 740 W/.test(swRows[1]), "IDF-07: its switches' table is wrong: " + swRows.join(" | ").slice(0, 300));
    await p.click("#sw2 summary"); await p.waitForTimeout(150);
    const ports = await p.$$eval("#sw2 tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    ok(ports.length === 30 && ports.every(function (r) { return /Connected/.test(r) && /voice 70/.test(r) && /7\.0 W/.test(r); }), "IDF-07 switch 2: its 30 desks aren't all shown connected, with phones and their power (" + ports.length + ")");
    await p.click('#switches a[href="#/device/i07s2"]'); await p.waitForTimeout(300);
    await typeCmd("show power inline"); ok(/740\.0\s+210\.0\s+530\.0/.test(await termText()), "i07s2: show power inline didn't answer with its budget");
    await typeCmd("configure terminal"); ok(/Read-only session/.test(await termText()), "i07s2: configure terminal wasn't refused");
    ok(await p.$$eval("#plugged tbody tr", function (rs) { return rs.length; }) === 30, "i07s2: What's plugged in doesn't list its 30 ports");
    ok(/from a photograph of the real kind of equipment/.test(await p.textContent("#physical")) && /48 PoE\+ ports and four SFP\+ slots/.test(await p.textContent("#physical")) && !/stand-in/i.test(await p.textContent("#physical")), "i07s2: the Physical section doesn't describe its own model");
    await modelLit("i07s2", "Gi0/", 48, ["Te0/1", "Te0/2", "Te0/3", "Te0/4"], ["Te0/1"]);
    await go("#/device/i07s1"); await typeCmd("show power inline"); ok(/gives no power over its ports/.test(await termText()), "i07s1: an MSW-1100 answered show power inline");
    await typeCmd("show version"); ok(/Model number: MSW-1100/.test(await termText()), "i07s1: show version isn't an MSW-1100");
    await modelLit("i07s1", "Fa0/", 48, ["Gi0/1", "Gi0/2"], ["Gi0/1"]);
    await go("#/device/dist");
    await modelLit("dist", "Te0/", 48, ["Gi0/1", "Gi0/2", "Gi0/3", "Gi0/4"], Array.from({ length: 41 }, function (_, i) { return "Te0/" + (i + 1); }).concat(["Te0/47", "Te0/48", "Gi0/1", "Gi0/2", "Gi0/3", "Gi0/4"]));
    /* beside it in the rack: the phone system and the wireless controller, each with its own ports, only their uplinks lit */
    await p.waitForFunction(function () { return window.__m3d2 && window.__m3d2.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
    const pr = await p.evaluate(function () { return window.__m3d2 && document.querySelector("#pair #m3d2 canvas") ? { ports: window.__m3d2.ports(), lit: window.__m3d2.lit(), frames: window.__m3d2.frames() } : null; });
    ok(pr && pr.frames > 0, "dist: the phone system and wireless controller never drew");
    if (pr) {
      const want = ["PX-3200 WAN", "PX-3200 LAN 1", "PX-3200 LAN 2", "PX-3200 OPT", "PX-3200 CONSOLE"].concat([1, 2, 3, 4].map(function (k) { return "PX-3200 FXO " + k; }), [1, 2, 3, 4].map(function (k) { return "PX-3200 FXS " + k; }),
        [1, 2, 3, 4, 5, 6, 7, 8].map(function (k) { return "AC-5200 LAN " + k; }), [9, 10, 11, 12].map(function (k) { return "AC-5200 SFP+ " + k; }), ["AC-5200 CONSOLE"]);
      const miss = want.filter(function (q) { return pr.ports.indexOf(q) < 0; });
      ok(!miss.length, "dist: the phone system and controller lack their ports " + miss.slice(0, 6).join(", "));
      ok(pr.lit.slice().sort().join(",") === "AC-5200 LAN 1,PX-3200 LAN 1", "dist: only the phone system's and controller's uplinks should be lit (" + pr.lit.join(",") + ")");
    }
    const pairText = await p.textContent("#pair").catch(function () { return ""; });
    ok(/B2-PX3200/.test(pairText) && /KD-B2-WLC/.test(pairText) && /Gi0\/3/.test(pairText) && /Gi0\/4/.test(pairText) && /190 desk phones/.test(pairText) && /48 access points/.test(pairText), "dist: Beside it in the rack doesn't say what each is, where it plugs in, and what it serves");
    const pf0 = await p.evaluate(function () { return window.__m3d2 ? window.__m3d2.frames() : -1; });
    await p.click('#pair .m3d-ctl button[data-t="30"]').catch(function () {}); await p.waitForTimeout(400);
    ok(await p.evaluate(function () { return window.__m3d2 ? window.__m3d2.frames() : -1; }) > pf0, "dist: the phone system's Turn right didn't turn its model");
    /* an office closet with desk phones: one of its phones, on a switch that powers it, its LAN and PC ports lit */
    await go("#/idf/07");
    await p.waitForFunction(function () { return window.__m3d && window.__m3d.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
    const ph = await p.evaluate(function () { return window.__m3d && document.querySelector("#phone #m3d canvas") ? { ports: window.__m3d.ports().sort().join(","), lit: window.__m3d.lit().sort().join(",") } : null; });
    ok(ph && ph.ports === "DC 5V,HANDSET,LAN,PC", "IDF-07: the desk phone's model didn't draw with its four ports (" + (ph && ph.ports) + ")");
    ok(ph && ph.lit === "LAN,PC", "IDF-07: the desk phone's LAN and PC ports should be lit (" + (ph && ph.lit) + ")");
    const phText = await p.textContent("#phone").catch(function () { return ""; });
    ok(/KD210-X\d{4}/.test(phText) && /VLAN 70, the voice VLAN/.test(phText) && /untagged, for VLAN 60/.test(phText) && /switch 2/.test(phText) && /power adapter/.test(phText), "IDF-07: A desk phone doesn't explain the voice VLAN, its switch and the old switch's adapters");
    await go("#/idf/10"); ok(!(await p.$("#phone")), "IDF-10: a desk phone shown where the desks use softphones");
    await go("#/idf/01");
    ok(!(await p.$("#phone")), "IDF-01: a desk phone shown on a production closet");
    /* every port in use reads Connected (the page reads each from the switch's own status table: a door controller's long name once ran
       into the status, and the page showed it "not seen") */
    const states = await p.$$eval("#ports tbody tr", function (rs) { return rs.map(function (r) { return r.lastElementChild.textContent.trim(); }); });
    ok(states.length > 60 && states.every(function (t) { return t === "Connected"; }), "IDF-01: " + states.filter(function (t) { return t !== "Connected"; }).length + " of " + states.length + " ports in use not shown connected");
    await p.waitForFunction(function () { return window.__m3d && window.__m3d.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
    ok(await p.evaluate(function () { return window.__m3d && document.querySelector("#line #m3d canvas") ? window.__m3d.frames() : -1; }) > 0, "IDF-01: the line's controller and panel never drew");
    const kit = await p.evaluate(function () { return window.__m3d && window.__m3d.lit ? window.__m3d.lit().sort().join(",") : ""; });
    ok(kit === "ETH,ETH 1", "IDF-01: the controller's and panel's Ethernet ports should be lit (" + kit + ")");
    const gear = await p.$$eval("#line #m3d-list li", function (ls) { return ls.map(function (l) { return l.textContent; }); });
    ok(gear.length >= 5 && gear.some(function (t) { return /CTL-420/.test(t); }) && gear.some(function (t) { return /HMI-700/.test(t); }), "IDF-01: the line's controllers and panels aren't listed by port (" + gear.length + ")");
    /* the closet's cameras, recorder and doors: one viewer, a button for each kind; each model its own ports, what's cabled exactly
       what the page says */
    const sec = async function (where) {
      await p.waitForFunction(function () { return window.__m3d3 && window.__m3d3.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
      return p.evaluate(function () { const v = window.__m3d3; return v && document.querySelector("#security #m3d3 canvas") ? { model: v.model(), ports: v.ports(), lit: v.lit().sort().join(","), plugged: v.plugged().sort().join(","), roles: v.roles(), frames: v.frames() } : null; });
    };
    const pick = async function (label) {
      const b = p.locator("#sec-pick button", { hasText: label }).first(); if (!(await b.count())) return false;
      await b.click(); await p.waitForTimeout(400); return (await b.getAttribute("aria-pressed")) === "true";
    };
    const labels = async function () { return p.$$eval("#sec-pick button", function (bs) { return bs.map(function (b) { return b.textContent.replace(/^\u2713\s*Showing:\s*/, ""); }); }).catch(function () { return []; }); };
    ok(!!(await p.$("#security")), "IDF-01: no cameras, recorder and doors section");
    if (await p.$("#security")) {
      ok((await labels()).join("|") === "PTZ camera (IPC-6800P)|Ceiling dome camera (IPC-6300D)|Video recorder (NVR-6432)|Door controller and badge reader (AXR-8 and PR-300)", "IDF-01: the gear buttons are wrong (" + (await labels()).join("|") + ")");
      const s0 = await sec("IDF-01");
      ok(s0 && /Outdoor PTZ|PTZ camera/.test(s0.model) && s0.plugged === "LAN" && s0.ports.length === 1, "IDF-01: the PTZ camera didn't draw with its cord in its one port (" + JSON.stringify(s0 && [s0.model, s0.plugged]) + ")");
      ok(/B2-CAM-\d{3}/.test(await p.textContent("#m3d3-what")) && /class 4/.test(await p.textContent("#m3d3-what")), "IDF-01: the PTZ camera's words don't name it and its PoE class");
      ok(await pick("Ceiling dome"), "IDF-01: the dome's button didn't press");
      const s1 = await sec(); ok(s1 && /Ceiling dome/.test(s1.model) && s1.plugged === "LAN", "IDF-01: the dome didn't replace the PTZ camera, cabled (" + JSON.stringify(s1 && [s1.model, s1.plugged]) + ")");
      ok(await pick("Video recorder"), "IDF-01: the recorder's button didn't press");
      const s2 = await sec(); const sp = s2 ? s2.ports : [];
      ok(s2 && /Video recorder/.test(s2.model) && sp.indexOf("LAN 1") >= 0 && sp.indexOf("LAN 2") >= 0 && sp.filter(function (k) { return /^PoE \d+$/.test(k); }).length === 16, "IDF-01: the recorder didn't draw with LAN 1, LAN 2 and 16 PoE ports (" + sp.length + ")");
      ok(s2 && s2.lit === "LAN 1" && s2.plugged === "LAN 1", "IDF-01: the recorder's LAN 1 should be its only port cabled and lit (lit " + (s2 && s2.lit) + ", cabled " + (s2 && s2.plugged) + ")");
      const nvrText = await p.textContent("#m3d3-what");
      ok(/B2-NVR-1/.test(nvrText) && /CHG-1191/.test(nvrText) && /16 PoE camera ports are empty/.test(nvrText), "IDF-01: the recorder's words don't name it, its retirement and its empty PoE ports");
      ok(await pick("Door controller"), "IDF-01: the door's button didn't press");
      const s3 = await sec(), rd = await p.$$eval("#m3d3-list li", function (ls) { return ls.filter(function (l) { return /^READER \d/.test(l.textContent) && /B2-RDR-\d+/.test(l.textContent); }).length; });
      const wired = s3 ? s3.plugged.split(",").filter(function (k) { return /^READER/.test(k); }).length : -1;
      ok(s3 && /Door controller/.test(s3.model) && rd >= 2 && wired === rd && /ETHERNET/.test(s3.plugged) && s3.lit === "ETHERNET", "IDF-01: the door controller's wired readers (" + wired + ") aren't the " + rd + " the page lists, or its network port isn't cabled and lit");
      ok(s3 && [1, 2, 3, 4].every(function (k) { return s3.roles["RDR " + k] === (k <= rd); }), "IDF-01: the door controller's reader lights don't match its readers (" + JSON.stringify(s3 && s3.roles) + ")");
      ok(/OSDP/.test(await p.textContent("#m3d3-what")), "IDF-01: the door's words don't say how its readers are wired");
      const f0 = s3 ? s3.frames : 0; await p.click('#security .m3d-ctl button[data-t="30"]'); await p.waitForTimeout(300);
      ok(await p.evaluate(function () { return window.__m3d3 ? window.__m3d3.frames() : -1; }) > f0, "IDF-01: Turn right didn't turn the door controller");
    }
    await go("#/idf/07");
    ok((await labels()).join("|") === "Outdoor bullet camera (IPC-6200B)|Outdoor turret camera (IPC-6400T)|Video recorder (NVR-6432)|Door controller and badge reader (AXR-8 and PR-300)", "IDF-07: the gear buttons are wrong (" + (await labels()).join("|") + ")");
    const t0 = await sec(); ok(t0 && /bullet/.test(t0.model) && t0.plugged === "LAN", "IDF-07: the bullet camera didn't draw, cabled");
    ok(await pick("turret") && /turret/.test(((await sec()) || {}).model || ""), "IDF-07: the turret camera didn't replace the bullet");
    ok(/PTZ-680s have no 3D model/.test(await p.textContent("#security")), "IDF-07: the older PTZ-680s aren't said to have no model");
    await pick("Video recorder"); const r7 = await p.textContent("#m3d3-what");
    ok(/B2-NVR-7/.test(r7) && !/CHG-1191/.test(r7), "IDF-07: the recorder's words should name B2-NVR-7, with no retirement");
    await go("#/idf/09"); const l9 = await labels();
    ok(l9.length === 3 && !l9.some(function (t) { return /recorder/.test(t); }), "IDF-09: a recorder offered where the closet has none (" + l9.join("|") + ")");

    await go("#/vulns/KD-V-01820"); const lk = await p.$('#fact a[href="#/device/i08s1"]'); ok(!!lk, "KD-V-01820: the finding's switch isn't linked to its page");
    if (lk) { await lk.click(); await p.waitForTimeout(300); ok(/IDF-08 switch 1/.test(await p.textContent("#pane-title")), "KD-V-01820: the link didn't open IDF-08 switch 1"); }

    /* Building 1 (slice 3): its pane, the diagram's boxes, the VLANs and the tenants' rules; the device pages say Building 1; a tenant
       firewall's packet-tracer suggestions answer as the rules say; the satellite kit and its router drawn from the photographs, with
       exactly their cabled ports; Building 2's cable map has the two runs to Building 1 and nothing else of it */
    await go("#/building/1");
    const b1 = ["core1", "core2", "satkit", "corvus", "satedge", "fwsat", "b1core1", "b1core2", "fwhas", "b1dist", "fwpps", "hasw1", "hasw2", "ppsw1", "ppsw2"];
    const hrefs = await p.$$eval("svg.net a", function (as) { return as.map(function (a) { return a.getAttribute("href"); }); });
    ok(b1.every(function (id) { return hrefs.indexOf("#/device/" + id) >= 0; }), "Building 1: the diagram's boxes don't open every device (" + hrefs.length + " links)");
    const vrows = await p.$$eval("#vlans tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    ok(vrows.length >= 45, "Building 1: the VLAN table has " + vrows.length + " rows");
    ok(vrows.filter(function (t) { return /layer 2 only/i.test(t); }).length === 5, "Building 1: the five networks kept apart aren't marked as having no gateway");
    ok(await p.$$eval("#tenants pre.cfg", function (ps) { return ps.length === 2 && ps.every(function (e) { return /access-list INSIDE-OUT/.test(e.textContent) && /access-group OUTSIDE-IN in interface outside2/.test(e.textContent); }); }), "Building 1: the two tenants' rules aren't shown as their firewalls hold them");
    const lk1 = await p.$('svg.net a[href="#/device/fwhas"]'); if (lk1) { await lk1.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300); }
    ok(/#\/device\/fwhas$/.test(p.url()), "Building 1: Enter on Harrowgate's firewall in the diagram didn't open it");
    ok(await p.$eval("#trail", function (t) { return /Building 1/.test(t.textContent) && !/Building 2/.test(t.textContent); }), "fwhas: the trail doesn't say Building 1");
    ok(/Building 1, the MDF/.test(await p.textContent("#about")), "fwhas: its page doesn't say it's in Building 1's MDF");
    const pt = await p.$$("button.cmd"); const ptxt = await Promise.all(pt.map(function (b) { return b.getAttribute("data-cmd"); }));
    const iAllow = ptxt.findIndex(function (c) { return /packet-tracer input inside .* 10\.20\.121\.20 443/.test(c || ""); }), iDrop = ptxt.findIndex(function (c) { return /packet-tracer input inside .* 10\.20\.122\.20 443/.test(c || ""); });
    ok(iAllow >= 0 && iDrop >= 0, "fwhas: the packet-tracer suggestions aren't there");
    if (iAllow >= 0 && iDrop >= 0) {
      await pt[iAllow].click(); await p.waitForTimeout(100); ok(/Action: allow\s*$/.test(await termText()), "fwhas: its own data-centre network wasn't allowed");
      await pt[iDrop].click(); await p.waitForTimeout(100); ok(/Action: drop\s+Drop-reason: \(acl-drop\)/.test(await termText()), "fwhas: another tenant's data-centre network wasn't dropped");
    }
    await typeCmd("configure terminal"); ok(/Read-only session/.test(await termText()), "fwhas: configure terminal wasn't refused");
    await go("#/device/b1core1"); await typeCmd("show ip ospf neighbor");
    ok(((await termText()).match(/FULL\//g) || []).length === 4, "b1core1: OSPF doesn't show its four neighbours");
    ok(await p.$eval("#cfg pre", function (e) { return /ip route 0\.0\.0\.0 0\.0\.0\.0 10\.10\.255\.25 250/.test(e.textContent); }), "b1core1: the floating static isn't in its configuration");
    for (const q of [["satkit", ["CABLE"], [], ["CABLE"]], ["corvus", ["DISH", "LAN 1", "LAN 2", "LAN 3", "LAN 4", "USB", "AC IN"], ["LAN 1"], ["DISH", "LAN 1"]]]) {
      await go("#/device/" + q[0]);
      await p.waitForFunction(function () { return window.__m3d && window.__m3d.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
      const m = await p.evaluate(function () { return window.__m3d ? { ports: window.__m3d.ports().sort(), lit: window.__m3d.lit().sort(), plugged: window.__m3d.plugged().sort(), frames: window.__m3d.frames() } : null; });
      ok(m && m.frames > 0, q[0] + ": the model never drew");
      if (m) { ok(m.ports.join() === q[1].slice().sort().join(), q[0] + ": the model's ports are " + m.ports.join(", "));
        ok(m.lit.join() === q[2].slice().sort().join(), q[0] + ": lit " + m.lit.join(", ") + ", not " + q[2].join(", "));
        ok(m.plugged.join() === q[3].slice().sort().join(), q[0] + ": cabled " + m.plugged.join(", ") + ", not " + q[3].join(", ")); }
      ok(/No command line/.test(await p.textContent("#cli")), q[0] + ": it offers a command line");
      ok(/Building 1, the (roof|MDF)/.test(await p.textContent("#about")), q[0] + ": its page doesn't say where in Building 1 it is");
    }
    await go("#/building/2");
    const c2 = await p.$$eval("#cables tbody tr", function (rs) { return rs.map(function (r) { return r.textContent; }); });
    const b1rows = c2.filter(function (t) { return /KD-B1-/.test(t); });
    ok(b1rows.length === 2 && b1rows.every(function (t) { return /KD-B1-CORE[12]/.test(t); }), "Building 2: its cable map has " + b1rows.length + " rows with Building 1's devices, not the two runs");
    await go("#/"); ok(!!(await p.$('a.tile[href="#/building/1"]')), "the chair: Building 1's tile isn't a link to it");

    /* Building 1's closets (slice 4): the diagram's two closet boxes go to each half's list, every closet in it opens its own page with
       Building 1 in the trail and the nav; every port on a closet's page is shown connected; IDF-03's station and the roof's antennas drawn,
       each swapped into the one view with exactly its own ports cabled; IDF-08's line, IDF-09's bays; a closet switch's "Where" and a
       finding's "Plugged into" lead to Building 1's closet, never Building 2's */
    await go("#/building/1");
    for (const t of ["harrowgate", "prairiepoint"]) {
      const bx = await p.$('svg.net a[href="#closets-' + t + '"]'); ok(!!bx, "Building 1: the diagram has no box for " + t + "'s closets");
      const rows = await p.$$eval("#closets-" + t + " tbody tr a", function (as) { return as.map(function (a) { return a.getAttribute("href"); }); }).catch(function () { return []; });
      ok(rows.length === 6 && rows.every(function (h) { return /^#\/building\/1\/idf\/\d\d$/.test(h); }), "Building 1: " + t + "'s closets list " + rows.length + " links to Building 1's closets (" + rows.slice(0, 2).join(", ") + ")");
    }
    const cbx = await p.$('svg.net a[href="#closets-harrowgate"]'); if (cbx) { await cbx.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(300); }
    ok(await p.evaluate(function () { const e = document.querySelector("#closets-harrowgate"); if (!e) return false; const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), "Building 1: Enter on Harrowgate's closets box didn't bring their list into view");
    const lk3 = await p.$('#closets-harrowgate a[href="#/building/1/idf/03"]'); if (lk3) { await lk3.click(); await p.waitForTimeout(400); }
    ok(/#\/building\/1\/idf\/03$/.test(p.url()) && /IDF-03/.test(await p.textContent("#pane-title")), "Building 1: IDF-03 in the list didn't open its page");
    ok(await p.$eval("#trail", function (t) { return /Building 1/.test(t.textContent) && !/Building 2/.test(t.textContent); }), "IDF-03 (Building 1): the trail doesn't say Building 1");
    ok(await p.$eval('[data-nav="b1"]', function (a) { return a.getAttribute("aria-current") === "page"; }).catch(function () { return false; }), "IDF-03 (Building 1): the nav doesn't mark Building 1");
    ok((await p.$$eval("#switches tbody tr", function (rs) { return rs.length; })) === 3, "IDF-03 (Building 1): its switches table doesn't have its 3 switches");
    for (const h of ["#/building/1/idf/03", "#/building/1/idf/09", "#/building/1/idf/04"]) {
      await go(h);
      const st = await p.$$eval("#ports tbody tr", function (rs) { return rs.map(function (r) { return r.lastElementChild.textContent.trim(); }); });
      ok(st.length > 40 && st.every(function (t) { return t === "Connected"; }), h + ": " + st.filter(function (t) { return t !== "Connected"; }).length + " of " + st.length + " ports in use not shown connected");
    }
    ok(/MSW-1100/.test(await p.textContent("#switches")) && /CHG-1184/.test(await p.textContent("#switches")) && !!(await p.$('#switches a[href^="#/vulns/KD-V-"]')), "IDF-04 (Building 1): its MSW-1100 isn't marked, with its change and its findings linked");
    await go("#/building/1/idf/03");
    const fl = async function () {
      await p.waitForFunction(function () { return window.__m3d4 && window.__m3d4.frames() > 0; }, null, { timeout: 15000 }).catch(function () {});
      return p.evaluate(function () { const v = window.__m3d4; return v && document.querySelector("#flight #m3d4 canvas") ? { model: v.model(), ports: v.ports().sort().join(","), lit: v.lit().sort().join(","), plugged: v.plugged().sort().join(","), roles: v.roles(), frames: v.frames() } : null; });
    };
    const flPick = async function (label) { const b = p.locator("#fl-pick button", { hasText: label }).first(); if (!(await b.count())) return false; await b.click(); await p.waitForTimeout(400); return (await b.getAttribute("aria-pressed")) === "true"; };
    const g0 = await fl();
    ok(g0 && /Ground control station/.test(g0.model) && g0.ports === "DC IN,ETH 1,ETH 2,RF,USB" && g0.lit === "ETH 1" && g0.plugged === "ETH 1,RF" && g0.roles.LINK === true, "IDF-03 (Building 1): the ground control station didn't draw with ETH 1 lit, ETH 1 and RF cabled and its LINK lit (" + JSON.stringify(g0) + ")");
    ok(/HAS-GCS-\d\d/.test(await p.textContent("#m3d4-what")) && /VLAN 101/.test(await p.textContent("#m3d4-what")), "IDF-03 (Building 1): the station's words don't name it and its VLAN");
    ok(await flPick("DLA-480"), "IDF-03 (Building 1): the DLA-480's button didn't press");
    const g1 = await fl(); ok(g1 && /Drone link antenna/.test(g1.model) && g1.ports === "ANT 1,ANT 2" && g1.plugged === "ANT 1,ANT 2" && g1.lit === "", "IDF-03 (Building 1): the DLA-480 didn't replace the station, both leads cabled (" + JSON.stringify(g1) + ")");
    ok(/DLA-480/.test(await p.textContent("#m3d4-what")) && /isn.t on the network/.test(await p.textContent("#m3d4-what")) && /ANT 1/.test(await p.textContent("#m3d4-list")), "IDF-03 (Building 1): the DLA-480's words and list weren't swapped in");
    ok(await flPick("DLA-250") && /DLA-250/.test(await p.textContent("#m3d4-what")), "IDF-03 (Building 1): the DLA-250's button didn't swap it in");
    const fr0 = g1 ? (await fl()).frames : 0; await p.click('#flight .m3d-ctl button[data-t="30"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(function () { return window.__m3d4 ? window.__m3d4.frames() : -1; }) > fr0, "IDF-03 (Building 1): Turn right didn't turn the antenna");
    ok(!!(await p.$("#security #m3d3 canvas")) || !!(await p.$("#security")), "IDF-03 (Building 1): no cameras, recorder and doors section");
    await go("#/building/1/idf/08");
    const ln = await p.$$eval("#line ul.lines li", function (ls) { return ls.map(function (l) { return l.textContent; }); }).catch(function () { return []; });
    ok(ln.some(function (t) { return /CTL-420/.test(t); }) && ln.some(function (t) { return /HMI-700/.test(t); }) && !!(await p.$('#line a[href="#/idf/01#line"]')), "IDF-08 (Building 1): the line's controllers and panels aren't listed, with a link to see them in 3D (" + ln.length + ")");
    await go("#/building/1/idf/09");
    ok((await p.$$eval("#bays tbody tr", function (rs) { return rs.length; }).catch(function () { return 0; })) === 5 && /PXE/.test(await p.textContent("#bays")), "IDF-09 (Building 1): the bays' five networks aren't listed");
    await go("#/device/b1i03s1");
    ok(!!(await p.$('#about a[href="#/building/1/idf/03"]')) && !(await p.$('#about a[href="#/idf/03"]')), "b1i03s1: its \"Where\" doesn't lead to Building 1's IDF-03");
    ok(!!(await p.$('#trail a[href="#/building/1/idf/03"]')), "b1i03s1: its trail doesn't lead to Building 1's IDF-03");
    await typeCmd("show interfaces status"); ok(/Gi0\/1\s+KD-B1-DIST Te0\/7\s+connected\s+trunk/.test(await termText()), "b1i03s1: its uplink (an MSW-1100's Gi0/1) isn't shown as a trunk to the distribution switch's Te0/7");
    await go("#/vulns/KD-V-00030"); const lk4 = await p.$('#fact a[href="#/device/b1i01s1"]');
    ok(!!lk4 && /Fa0\/1/.test(await p.textContent("#fact")), "KD-V-00030: the finding's switch and port aren't shown and linked");
    if (lk4) { await lk4.click(); await p.waitForTimeout(300); ok(/IDF-01 switch 1/.test(await p.textContent("#pane-title")) && /Building 1/.test(await p.textContent("#trail")), "KD-V-00030: the link didn't open Building 1's IDF-01 switch 1"); }

    /* every label in a network diagram sits inside its own box with 6px to spare, so a firewall's edge (4px) or a focused box's (5px)
       never touches it: Easier reading widens the letter and word spacing in the drawing too (its satellite edge router's address ran
       onto the box's edge, 1.10:1) */
    const fits = async function (state) {
      for (const pane of ["#/building/1", "#/building/2"]) {
        await go(pane); await p.evaluate(function () { return document.fonts.ready; }); await p.waitForTimeout(150);   /* measured in the face it's read in */
        const over = await p.evaluate(function () { return [].concat.apply([], Array.from(document.querySelectorAll("svg.net a")).map(function (a) { const r = a.querySelector("rect"); if (!r) return [];
          const x = +r.getAttribute("x"), w = +r.getAttribute("width");
          return Array.from(a.querySelectorAll("text")).filter(function (t) { const b = t.getBBox(); return b.x < x + 6 || b.x + b.width > x + w - 6; }).map(function (t) { return t.textContent; }); })); });
        ok(!over.length, pane + ", Easier reading " + state + ": diagram labels past their box's padding: " + over.join("; "));
      }
    };
    await fits("off");
    /* Easier reading stays on across panes */
    await go("#/"); await p.click("#cwpEasierBtn"); await p.waitForTimeout(150);
    await p.click('[data-nav="vulns"]'); await p.waitForTimeout(250);
    ok(await p.evaluate(function () { return localStorage.getItem("cwp-easier-reading") === "on" || /on/.test((document.querySelector("#cwpEasierBtn") || {}).textContent || ""); }), "Easier reading didn't stay on");
    await go("#/soc"); ok(await p.evaluate(function () { return /on/i.test(document.querySelector("#cwpEasierBtn").textContent); }), "Easier reading isn't on after a reload");
    await fits("on");
  } catch (e) { fails.push("drive stopped: " + e.message.split("\n")[0]); }
  for (const e of new Set(errs)) fails.push("page: " + e);
  await B.close(); srv.close();
  return fails;
}

if (process.argv.includes("--plants")) {
  let missed = 0;
  for (const name of Object.keys(PLANTS)) { const f = await drive(name); console.log((f.length ? "caught " : "MISSED ") + name + (f.length ? ": " + f[0] : "")); if (!f.length) missed++; }
  console.log(missed ? "PLANTS MISSED " + missed : "every plant caught"); process.exit(missed ? 1 : 0);
}
const fails = await drive(arg ? arg.slice(8) : null);
for (const f of fails) console.log("  " + f);
console.log(fails.length ? "DRIVE FAILURES " + fails.length : "drive passed"); process.exit(fails.length ? 1 : 0);
