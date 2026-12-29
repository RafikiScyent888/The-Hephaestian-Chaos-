/* the lab's page: one pane at a time, picked by the address after the # (so the browser's Back works and any pane can be linked to)
     #/                 the CIO's chair
     #/building/1       Building 1's network (slice 3)
     #/building/2       Building 2's network
     #/device/<id>      one device, its command line and its model
     #/idf/<NN>         one of Building 2's closets: its switches and what's plugged into each port
     #/soc              security operations
     #/vulns[?filters]  the vulnerability register
     #/vulns/<id>       one finding
   A plain #name (no slash) is a place on the open pane: it scrolls there and leaves the pane as it is */
import * as CIO from "./panes/cio.js";
import * as B1 from "./panes/b1.js";
import * as B2 from "./panes/b2.js";
import * as DEV from "./panes/device.js";
import * as IDF from "./panes/idf.js";
import * as IDF1 from "./panes/b1idf.js";
import * as SOC from "./panes/soc.js";
import * as VUL from "./panes/vulns.js";
import { makeB2Sim } from "./kd/b2net.js";
import { esc } from "./panes/ui.js";

let SIM = null;
const sim = function () { return SIM || (SIM = makeB2Sim()); };
const app = document.getElementById("app"), trail = document.getElementById("trail");
const crumbs = function (list) {   /* [label, href] ... the last is where you are */
  trail.innerHTML = list.map(function (c, i) { return i === list.length - 1 ? '<li><span aria-current="page">' + c[0] + "</span></li>" : '<li><a href="' + c[1] + '">' + c[0] + "</a></li>"; }).join("");
};
const CHAIR = ["The CIO&rsquo;s chair", "#/"];
function parse(h) {
  const s = h.replace(/^#\/?/, ""), qi = s.indexOf("?"), path = (qi >= 0 ? s.slice(0, qi) : s).split("/").filter(Boolean), q = {};
  if (qi >= 0) new URLSearchParams(s.slice(qi + 1)).forEach(function (v, k) { q[k] = v; });
  return { path: path, q: q };
}
function qs(o) { const p = new URLSearchParams(); Object.keys(o).forEach(function (k) { if (o[k] !== "" && o[k] != null) p.set(k, o[k]); }); const s = p.toString(); return s ? "?" + s : ""; }
function nav(which) { document.querySelectorAll("[data-nav]").forEach(function (a) { if (a.dataset.nav === which) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); }

let lastKey = null;
function show(opts) {
  opts = opts || {};
  const h = location.hash || "#/";
  if (h.length > 1 && h[1] !== "/") {   /* a place on this pane */
    const el = document.getElementById(decodeURIComponent(h.slice(1))); if (el) { el.scrollIntoView({ block: "start" }); const t = el.querySelector("h2"); if (t) { t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); } }
    if (lastKey !== null) return;
  }
  const r = parse(h.length > 1 && h[1] !== "/" ? "#/" : h), p = r.path;
  let title = "The CIO’s chair", which = "cio";
  try {
    if (!p.length) { app.innerHTML = CIO.render(); crumbs([["The CIO&rsquo;s chair"]]); }
    else if (p[0] === "building" && p[1] === "1" && p[2] === "idf" && p[3]) { app.innerHTML = IDF1.render(sim(), p[3]); IDF1.mount(app, sim(), p[3]); crumbs([CHAIR, ["Building 1", "#/building/1"], [esc(IDF1.title(p[3]).replace(" (Building 1)", ""))]]); title = IDF1.title(p[3]); which = "b1"; }
    else if (p[0] === "building" && p[1] === "1") { app.innerHTML = B1.render(sim()); crumbs([CHAIR, ["Building 1"]]); title = "Building 1"; which = "b1"; }
    else if (p[0] === "building" && p[1] === "2") { app.innerHTML = B2.render(sim()); crumbs([CHAIR, ["Building 2"]]); title = "Building 2"; which = "b2"; }
    else if (p[0] === "building") { app.innerHTML = notYet(p[1]); crumbs([CHAIR, ["Building " + esc(p[1] || "")]]); title = "Building " + (p[1] || ""); }
    else if (p[0] === "device" && p[1]) { const s = sim(), c = s.d[p[1]] && s.d[p[1]].closet; app.innerHTML = DEV.render(s, p[1]); DEV.mount(app, s, p[1]); crumbs([CHAIR, ["Building " + DEV.buildingOf(s.d[p[1]]), "#/building/" + DEV.buildingOf(s.d[p[1]])]].concat(c ? [[esc(c.name), IDF.closetHref(c)]] : [], [[esc(DEV.title(s, p[1]))]])); title = DEV.title(s, p[1]); which = "b" + DEV.buildingOf(s.d[p[1]]); }
    else if (p[0] === "idf" && p[1]) { app.innerHTML = IDF.render(sim(), p[1]); IDF.mount(app, sim(), p[1]); crumbs([CHAIR, ["Building 2", "#/building/2"], [esc(IDF.title(p[1]))]]); title = IDF.title(p[1]); which = "b2"; }
    else if (p[0] === "soc") { app.innerHTML = SOC.render(); crumbs([CHAIR, ["Security operations"]]); title = "Security operations"; which = "soc"; }
    else if (p[0] === "vulns" && p[1]) { app.innerHTML = VUL.renderOne(p[1]); crumbs([CHAIR, ["Vulnerability register", "#/vulns"], [esc(p[1])]]); title = p[1]; which = "vulns"; }
    else if (p[0] === "vulns") {
      app.innerHTML = VUL.render(r.q); crumbs([CHAIR, ["Vulnerability register"]]); title = "Vulnerability register"; which = "vulns";
      VUL.mount(app, r.q, function (q, typing, more) {   /* a filter changed: the address follows, so Back undoes it */
        const nh = "#/vulns" + qs(q);
        if (typing) { history.replaceState(null, "", nh); show({ keep: true, refocus: "input[name=q]" }); }
        else if (more) { history.replaceState(null, "", nh); show({ keep: true, refocus: "#vmore", fallback: "#vrows" }); }
        else location.hash = nh;
      });
    }
    else { app.innerHTML = '<h1 id="pane-title" tabindex="-1">Not found</h1><p>There&rsquo;s no pane at that address.</p><p class="cta"><a href="#/">Back to the CIO&rsquo;s chair</a></p>'; crumbs([CHAIR, ["Not found"]]); title = "Not found"; }
  } catch (e) {
    app.innerHTML = '<h1 id="pane-title" tabindex="-1">Something went wrong</h1><p>This pane didn&rsquo;t open: ' + esc(e.message) + '.</p><p class="cta"><a href="#/">Back to the CIO&rsquo;s chair</a></p>'; console.error(e);
  }
  document.title = title + ": The Hephaestian Chaos"; nav(which);
  const key = p.join("/");
  if (opts.keep) { const el = opts.refocus && app.querySelector(opts.refocus) || opts.fallback && app.querySelector(opts.fallback); if (el) { if (el.tagName === "INPUT") { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } else { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); } } }
  else if (key !== lastKey || !opts.same) { window.scrollTo(0, 0); const t = document.getElementById("pane-title"); if (t && lastKey !== null) t.focus({ preventScroll: true }); }
  lastKey = key;
}
function notYet(n) {
  return '<header class="pane-head"><div><p class="eyebrow"><a href="#/">The CIO&rsquo;s chair</a></p><h1 id="pane-title" tabindex="-1">Building ' + esc(n || "") + "</h1></div></header>" +
    '<div class="readonly"><p><b>Not open yet.</b> The lab opens one building at a time: Building 2 first, then Building 1, then 3, then 4 (with clearance).</p><p class="cta"><a href="#/building/1">Go to Building 1</a></p></div>';
}
window.addEventListener("hashchange", function () { show(); });
show();
window.__chaos = { sim: sim, show: show };
