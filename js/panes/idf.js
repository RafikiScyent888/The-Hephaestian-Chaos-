/* one closet (IDF) in Building 2: its switches, the fibre back to the MDF, and everything plugged into each port, all read from the
   running network (the closets' records are js/kd/b2idf.js; the switches are typed into the engine in js/kd/b2net.js) */
import { IDFS, viewSession } from "../kd/b2net.js";
import { GEAR, CLASS_W, OLD, MODELS } from "../kd/b2idf.js";
import { register, KINDS } from "../kd/vulns.js";
import { CHANGES } from "../kd/data.js";
import { STILL } from "../kd/vulns.js";
import { esc, n, pill, section, head, table, kpi } from "./ui.js";

const pad = function (v) { return String(v).padStart(2, "0"); };
/* a closet's own page: Building 2's at #/idf/NN (since slice 2), Building 1's at #/building/1/idf/NN (slice 4) */
export const closetHref = function (c) { return (c.building === 1 ? "#/building/1/idf/" : "#/idf/") + pad(c.n); };
export const closetOf = function (num) { return IDFS.find(function (c) { return c.n === +num; }) || null; };
/* the long name a switch prints for a short one */
const long = function (p) { return p.replace(/^Te/, "TenGigabitEthernet").replace(/^Gi/, "GigabitEthernet").replace(/^Fa/, "FastEthernet"); };
const watts = function (p) { const c = p.phone ? 2 : GEAR[p.kind].cls; return c ? CLASS_W[c] : 0; };
/* the port's state, as the switch itself shows it */
function statusOf(sim, x) {
  const out = {}; viewSession(sim, x.id).run("show interfaces status").out.forEach(function (l) { const m = /^(\S+)\s.*?\s(connected|notconnect|disabled|err-disabled)\s/.exec(l); if (m) out[m[1]] = m[2]; }); return out;
}
const portOrder = function (a, b) { return a.localeCompare(b, "en", { numeric: true }); };
/* what one port has on it, in words */
export function what(p) {
  const g = GEAR[p.kind];
  if (p.kind === "pc") return "Desk " + esc(p.desk) + ": computer <span class=\"mono\">" + esc(p.name) + "</span>" + (p.phone ? ", behind desk phone <span class=\"mono\">" + esc(p.phone.name) + "</span> (" + esc(GEAR.phone.model) + ", extension " + esc(p.phone.ext) + ")" : "");
  if (p.kind === "door") return esc(g.what) + " <span class=\"mono\">" + esc(p.name) + "</span> (" + esc(g.model) + "), its badge readers " + p.readers.map(function (r) { return '<span class="mono">' + esc(r) + "</span>"; }).join(", ") + " wired to it";
  return esc(g.what) + " <span class=\"mono\">" + esc(p.name) + "</span>" + (g.model ? " (" + esc(g.model) + ")" : "") + (p.antenna ? ", its RF port cabled to " + esc(p.antenna) : "");
}
/* the table of a switch's ports in use: the port, what's on it, its VLAN (and voice VLAN), its address, the power it draws */
export function portsTable(sim, x) {
  const st = statusOf(sim, x), poe = !!MODELS[x.model].poeBudget;
  const rows = Object.keys(x.ports).sort(portOrder).map(function (pn) {
    const p = x.ports[pn], s = st[pn], w = watts(p);
    return ['<span class="mono">' + esc(pn) + "</span>", what(p), '<span class="mono">' + p.vlan + (p.voice ? " + voice " + p.voice : "") + (p.trunk ? " untagged, " + p.trunk.filter(function (v) { return v !== p.vlan; }).join(", ") + " tagged (a trunk)" : "") + "</span>",
      '<span class="mono">' + esc(p.ip) + (p.phone ? "<br>" + esc(p.phone.ip) : "") + "</span>" + (p.dhcp ? ' <span class="small">(DHCP)</span>' : ""),
      poe ? (w ? w.toFixed(1) + " W" : "&mdash;") : (p.phone ? "Phone on its own power adapter" : w ? "Its own power supply" : "&mdash;"),
      s === "connected" ? pill("ok", "Connected") : pill("bad", s || "not seen")];
  });
  return table(x.host + ": the ports in use", [{ t: "Port" }, { t: "What's plugged in" }, { t: "VLAN" }, { t: "Address" }, { t: "Power" }, { t: "State" }], rows);
}
/* power over Ethernet in use and in all, from the switch's own show power inline */
export function power(sim, x) {
  if (!MODELS[x.model].poeBudget) return null;
  const m = /^1\s+([\d.]+)\s+([\d.]+)\s/m.exec(viewSession(sim, x.id).run("show power inline").out.join("\n")); return m ? { all: +m[1], used: +m[2] } : null;
}

/* the line's controllers and operator panels, switch by switch, port by port */
/* the closet's first desk phone on a switch that powers it (the old switches' phones have power adapters) */
export const deskPhoneOf = function (sws) {
  for (const x of sws) { if (x.model === "MSW-1100") continue; const pn = Object.keys(x.ports).sort(portOrder).find(function (k) { return x.ports[k].phone; }); if (pn) return { x: x, pn: pn, p: x.ports[pn] }; }
  return null;
};
const lineGear = function (sws) { const out = []; sws.forEach(function (x) { Object.keys(x.ports).sort(portOrder).forEach(function (pn) { const p = x.ports[pn]; if (p.kind === "plc" || p.kind === "hmi") out.push({ s: x.s, pn: pn, p: p }); }); }); return out; };
/* The Hephaestian Chaos: the closet's cameras, recorder and door, from the owner's photographs: the first of each kind the closet has,
   with its switch and port. The older PTZ-680s have no model (no photograph of one yet) */
const SEC = [["ptz", "PTZ camera"], ["dome", "Ceiling dome camera"], ["bullet", "Outdoor bullet camera"], ["turret", "Outdoor turret camera"], ["nvr", "Video recorder"], ["door", "Door controller and badge reader"]];
export function securityGear(sws) {
  const first = {}; sws.forEach(function (x) { Object.keys(x.ports).sort(portOrder).forEach(function (pn) { const p = x.ports[pn]; if (!first[p.kind]) first[p.kind] = { x: x, pn: pn, p: p }; }); });
  return SEC.filter(function (k) { return first[k[0]]; }).map(function (k) { return Object.assign({ kind: k[0], label: k[1], model: k[0] === "door" ? GEAR.door.model + " and PR-300" : GEAR[k[0]].model }, first[k[0]]); });
}
const secOpts = function (g) {
  if (g.kind === "nvr") return { name: g.p.name, live: new Set(["LAN 1"]) };
  if (g.kind === "door") return { name: g.p.name, readers: g.p.readers };
  return { name: g.p.name };
};
const at = function (g) { return 'port <span class="mono">' + esc(g.pn) + "</span> of switch " + g.x.s; };
/* the words beside the model: what it is, where it plugs in, what each of its ports has */
function secWords(g, c) {
  const rec = securityGear(c.switches).find(function (k) { return k.kind === "nvr"; });
  const p = g.p, cls = GEAR[g.kind].cls, oldest = STILL.nvrs.indexOf(p.name) >= 0, chg = CHANGES.find(function (k) { return k.id === "CHG-1191"; });
  let what = esc(g.label) + ' <span class="mono">' + esc(p.name) + "</span> (" + esc(g.model) + ") on " + at(g) + ", VLAN " + p.vlan + ', <span class="mono">' + esc(p.ip) + "</span>";
  let list = [];
  if (/ptz|dome|bullet|turret/.test(g.kind)) {
    what += ": its switch powers it (PoE, class " + cls + ", " + CLASS_W[cls].toFixed(1) + " W set aside). Its pigtail ends in a waterproof coupler that takes the patch cord. It sends its video across the network to " + (p.nvr ? 'its recorder, <span class="mono">' + esc(p.nvr) + "</span>" : c.kind === "production" ? "the line&rsquo;s recorder" + (rec ? ', <span class="mono">' + esc(rec.p.name) + "</span>" : "") : "the office block&rsquo;s two recorders, B2-NVR-7 and B2-NVR-8") + ".";
    list = [["LAN", "the patch cord to " + at(g)]];
  } else if (g.kind === "nvr") {
    what += ". Its LAN 1 is cabled to the switch, the only port lit. Its own 16 PoE camera ports are empty: this site&rsquo;s cameras take their power from the closet&rsquo;s switches and send their video to the recorder across the network." +
      (oldest ? " It is one of the two oldest recorders: " + esc(chg.id) + " retires it (" + esc(chg.when) + ") and moves its cameras to Overlook VMS." : "");
    list = [["LAN 1", "the patch cord to " + at(g)], ["LAN 2", "nothing"], ["PoE 1 to 16", "nothing: the cameras are on the switches"]];
  } else {
    what += ". Its badge readers (PR-300: a badge and a PIN) are wired to its reader terminals over OSDP, its secure channel on, not to the network: only the controller has an address. They moved off Wiegand, which sent a badge&rsquo;s number unencrypted (the register&rsquo;s findings, closed).";
    list = [["ETHERNET", "the patch cord to " + at(g)]].concat(p.readers.map(function (r, i) { return ["READER " + (i + 1), '<span class="mono">' + esc(r) + "</span>" + (i ? "" : ", standing beside it")]; }));
    for (let i = p.readers.length; i < 4; i++) list.push(["READER " + (i + 1), "nothing"]);
  }
  return { what: what, list: list.map(function (q) { return '<li><span><span class="mono">' + q[0] + "</span>:</span> <span>" + q[1] + "</span></li>"; }).join("") };
}
/* each model's own buttons, the ones straight after its holder */
export const bind = function (holder, v) { const ctl = holder.nextElementSibling; if (ctl) ctl.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.v) v.look(b.dataset.v); else if (b.dataset.t) v.turn(+b.dataset.t); else v.zoom(+b.dataset.z); }); }); };
/* the live part: a production closet's 3D controller and panel, or an office closet's desk phone; and the closet's security gear */
export function mount(root, sim, num) { const c = closetOf(num); if (c) mountCloset(root, c); }
/* the 3D parts of a closet's page, in either building: its desk phone or its line's kit (#m3d), its cameras, recorder and door (#m3d3);
   more(M) mounts a page's own others */
export function mountCloset(root, c, more) {
  const holder = root.querySelector("#m3d"), h3 = root.querySelector("#m3d3");
  const dp = holder && holder.dataset.phone ? deskPhoneOf(c.switches) : null;
  import("../kd/view3d.js").then(function (M) {
    if (holder && (dp || holder.dataset.line)) {
      const v = dp ? M.mount(holder, { label: "desk phone " + dp.p.phone.name, model: GEAR.phone.model }, new Set(), M.phoneModel({ ext: dp.p.phone.ext, name: dp.p.phone.name, ip: dp.p.phone.ip, lan: true, pc: true }))
        : M.mount(holder, { label: "line " + c.n + "\u2019s controller and operator panel", model: GEAR.plc.model + " and " + GEAR.hmi.model }, new Set(), M.lineModel(c.n));
      if (v) { bind(holder, v); window.__m3d = v; }
    }
    if (h3) {
      const gear = securityGear(c.switches), g0 = gear[0];
      const v3 = M.mount(h3, { label: g0.label + " " + g0.p.name, model: g0.model }, new Set(), M.securityModel(g0.kind, secOpts(g0))); if (!v3) return;
      v3.current = g0.kind; bind(h3, v3); window.__m3d3 = v3;
      root.querySelectorAll("#sec-pick button").forEach(function (b) {
        b.addEventListener("click", function () {
          const g = gear.find(function (k) { return k.kind === b.dataset.gear; }); if (!g || v3.current === g.kind) return;
          v3.swap(M.securityModel(g.kind, secOpts(g)), { label: g.label + " " + g.p.name, model: g.model }); v3.current = g.kind;
          root.querySelectorAll("#sec-pick button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
          const w = secWords(g, c); root.querySelector("#m3d3-what").innerHTML = w.what; root.querySelector("#m3d3-list").innerHTML = w.list;
        });
      });
    }
    if (more) more(M);
  }).catch(function (e) { (holder || h3 || root.querySelector(".m3d-wrap")).insertAdjacentHTML("beforeend", '<p class="note">The 3D model didn&rsquo;t load (' + esc(e.message) + ").</p>"); });
}

/* the closet's cameras, recorder and doors: the counts, the doors in words, and one viewer with a button for each kind of gear */
export function security(c, sws, doors, intro) {
  const gear = securityGear(sws); if (!gear.length) return "";
  const all = [].concat.apply([], sws.map(function (x) { return Object.keys(x.ports).map(function (k) { return x.ports[k]; }); })), w0 = secWords(gear[0], c);
  const cams = all.filter(function (p) { return /dome|ptz|bullet|turret/.test(p.kind); }), old = cams.filter(function (p) { return p.kind === "ptzold"; }).length;
  const kinds = ["ptz", "dome", "bullet", "turret", "ptzold"].map(function (k) { const n = all.filter(function (p) { return p.kind === k; }).length; return n ? n + " " + GEAR[k].model : ""; }).filter(Boolean).join(", ");
  const btn = '<div class="m3d-ctl" role="group" aria-label="Turn the model"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button><button type="button" data-v="ports">Close up</button>' +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>';
  return section("security", "Cameras, the recorder and the doors", "", '<p class="prose1">' + (intro || cams.length + " cameras (" + kinds + ") on VLAN " + cams[0].vlan + ", each powered by its switch" + (old ? "; the older PTZ-680s have no 3D model yet (no photograph of one)" : "") + ". ") +
    (doors.length ? "Doors: " + doors.map(function (p) { return what(p); }).join("; ") + "." : "") + "</p>" +
    '<h3 class="h3">The gear, one at a time</h3><p class="prose1">The first of each kind in this closet, built from photographs of the real equipment' + (gear.some(function (g) { return g.kind === "dome"; }) ? " (the ceiling dome is E4&rsquo;s model)" : "") + ". Pick one, then drag it, or use the arrow keys, to turn it. A lit port has a live link.</p>" +
    '<div class="m3d-pick" id="sec-pick" role="group" aria-label="Show">' + gear.map(function (g, i) { return '<button type="button" data-gear="' + g.kind + '" aria-pressed="' + (i ? "false" : "true") + '">' + esc(g.label) + " (" + esc(g.model) + ")</button>"; }).join("") + "</div>" +
    '<p class="prose1" id="m3d3-what" aria-live="polite">' + w0.what + '</p><div class="m3d-wrap" id="m3d3"></div>' + btn + '<ul class="small plain lines" id="m3d3-list">' + w0.list + "</ul>", ["physSec", "install", "segment"]);
}

/* a desk phone on a switch that powers it, from the owner's photograph (both buildings' closets): old is the closet's MSW-1100s */
export function phoneSection(c, sws, old) {
  const dp = deskPhoneOf(sws);
  return dp ? section("phone", "A desk phone", "", '<p class="prose1">Desk phone <span class="mono">' + esc(dp.p.phone.name) + "</span> (" + esc(GEAR.phone.model) + "), extension " + esc(dp.p.phone.ext) + ", at desk " + esc(dp.p.desk) +
    ", from a photograph of the real kind of phone (this closet&rsquo;s are all alike): drag it, or use the arrow keys, to turn it. Its LAN port is cabled to port <span class=\"mono\">" + esc(dp.pn) + "</span> of switch " + dp.x.s +
    ", which powers it (PoE, class " + GEAR.phone.cls + "). The desk&rsquo;s computer, <span class=\"mono\">" + esc(dp.p.name) + "</span>, plugs into the phone&rsquo;s PC port: the phone tags its own calls for VLAN " + dp.p.voice + ", the voice VLAN, and passes the computer&rsquo;s traffic on untagged, for VLAN " + dp.p.vlan + ". " +
    "A lit port has a live link." + (old.length ? " The phones on the MSW-1100 can&rsquo;t take power from it: each has a power adapter in its DC 5V jack." : "") + "</p>" +
    '<div class="m3d-wrap" id="m3d" data-phone="' + esc(dp.p.phone.name) + '"></div><div class="m3d-ctl" role="group" aria-label="Turn the model"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button><button type="button" data-v="ports">Close up</button>' +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>' +
    '<ul class="small plain lines" id="m3d-list"><li><span><span class="mono">LAN</span>:</span> <span>port <span class="mono">' + esc(dp.pn) + "</span> of switch " + dp.x.s + ', VLAN ' + dp.p.voice + ' tagged and VLAN ' + dp.p.vlan + " untagged</span></li>" +
    '<li><span><span class="mono">PC</span>:</span> <span>computer <span class="mono">' + esc(dp.p.name) + "</span></span></li>" +
    '<li><span><span class="mono">HANDSET</span>:</span> <span>the handset&rsquo;s coiled cord</span></li><li><span><span class="mono">DC 5V</span>:</span> <span>nothing: the switch powers the phone</span></li></ul>', ["switching", "install"]) : "";
}

export function title(num) { const c = closetOf(num); return c ? c.name : "Not found"; }
export function render(sim, num) {
  const c = closetOf(num);
  if (!c) return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; <a href="#/building/2">Building 2</a>', "No such closet", "") + '<p>Building 2&rsquo;s closets are IDF-01 to IDF-12.</p><p class="cta"><a href="#/building/2#closets">Back to the closets</a></p>';
  const sws = c.switches, all = [].concat.apply([], sws.map(function (x) { return Object.keys(x.ports).map(function (k) { return x.ports[k]; }); }));
  const count = function (f) { return all.filter(f).length; }, cams = count(function (p) { return /dome|ptz|bullet|turret/.test(p.kind); }), old = sws.filter(function (x) { return OLD.indexOf(x.id) >= 0; });
  const pw = sws.map(function (x) { return power(sim, x); }).filter(Boolean), used = pw.reduce(function (a, b) { return a + b.used; }, 0), budget = pw.reduce(function (a, b) { return a + b.all; }, 0);
  const R = register().filter(function (f) { return f.building === 2 && f.status === "In remediation" && old.some(function (x) { return x.asset === f.asset; }); });
  const swRows = sws.map(function (x) {
    const isOld = OLD.indexOf(x.id) >= 0, p = power(sim, x), cab = sim.net.cables.find(function (k) { return k.id === "c-" + x.id; });
    return ['<a href="#/device/' + x.id + '" class="nowrap">Switch ' + x.s + "</a>", esc(x.model) + (isOld ? " " + pill("bad", "Out of support") : ""), '<span class="mono">' + esc(x.host) + "<br>" + esc(x.mgmt) + "</span>",
      '<span class="mono">' + esc(x.uplink) + " to " + esc(x.distPort) + "</span><br>" + cab.length + " m of OM3", n(Object.keys(x.ports).length),
      p ? p.used.toFixed(1) + " of " + p.all.toFixed(0) + " W" : "None", isOld ? pill("bad", "None") : pill("ok", "On")];
  });
  const swTable = table(c.name + "'s switches", [{ t: "Switch" }, { t: "Model" }, { t: "Name and address" }, { t: "Uplink" }, { t: "Ports in use", num: true }, { t: "PoE in use" }, { t: "Port security" }], swRows);
  const chg = CHANGES.find(function (k) { return k.id === "CHG-1184"; });
  const oldNote = old.length ? '<p class="prose1"><b>' + old.map(function (x) { return "Switch " + x.s; }).join(" and ") + " is an MSW-1100</b>, long out of support: 10 or 100 Mb/s a port, no power over its ports (each desk phone has its own power adapter), no port security, no BPDU guard and no DHCP snooping. " +
    esc(chg.id) + " replaces it: " + esc(chg.when.charAt(0).toLowerCase() + chg.when.slice(1)) + ". The register has its findings in remediation:</p>" +
    '<ul class="plain lines">' + R.map(function (f) { return '<li><a href="#/vulns/' + f.id + '">' + f.id + "</a> <span>" + esc(f.asset + " \u2013 " + KINDS[f.kind].title) + "</span></li>"; }).join("") + "</ul>" : "";
  const kind = c.kind === "production" ? "Production line " + c.n : "The office block";
  const ports = sws.map(function (x) {
    return '<details class="more" id="sw' + x.s + '"><summary>Switch ' + x.s + " (" + esc(x.model) + "): " + n(Object.keys(x.ports).length) + " ports in use</summary>" + portsTable(sim, x) + "</details>";
  }).join("");
  const doors = all.filter(function (p) { return p.kind === "door"; });
  const line = c.kind === "production" ? section("line", "The line", "", '<p class="prose1">Line ' + c.n + "&rsquo;s controllers (" + esc(GEAR.plc.model) + "), its operator panels (" + esc(GEAR.hmi.model) + ") and its four Linewright MES terminals are on VLAN 30, the production floor&rsquo;s wired network. " +
    "Its gateway is the production firewall, not the cores: nothing on it reaches the office or the internet except the MES server (HTTPS) and the time server, and the office reaches its controllers only from the MES server, on Modbus (TCP port 502). " +
    'The floor&rsquo;s scanners and tablets join VLAN 31 over the access points. The production firewall&rsquo;s rules are on Building 2&rsquo;s page.</p><p class="cta"><a href="#/building/2#floor">See the production floor</a></p>' +
    '<h3 class="h3">A controller and an operator panel</h3><p class="prose1">One of the line&rsquo;s controllers and one of its operator panels, from photographs of the real kind of equipment (the line&rsquo;s are all alike): drag them, or use the arrow keys, to turn them. A lit Ethernet port has a live link.</p>' +
    '<div class="m3d-wrap" id="m3d" data-line="' + c.n + '"></div><div class="m3d-ctl" role="group" aria-label="Turn the model"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button><button type="button" data-v="ports">Ports, close up</button>' +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>' +
    '<ul class="small plain lines" id="m3d-list">' + lineGear(sws).map(function (g) { return "<li><span>" + esc(GEAR[g.p.kind].model) + ' <span class="mono">' + esc(g.p.name) + "</span>:</span> <span>port " + '<span class="mono">' + esc(g.pn) + "</span> of switch " + g.s + "</span></li>"; }).join("") + "</ul>", ["segment", "archSec"]) : "";
  const phone = c.kind === "production" ? "" : phoneSection(c, sws, old);
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; <a href="#/building/2">Building 2</a> &middot; <a href="#/building/2#closets">The closets</a>', c.name, esc(kind) + ": " + esc(c.serves) + ".") +
    '<div class="readonly"><p><b>Read-only.</b> Every port as the switches report it. Open a switch for its own command line.</p></div>' +
    '<div class="kpis">' + kpi("Switches", String(sws.length), old.length ? old.length + " out of support" : "all MSW-2900P") + kpi("Ports in use", n(all.length), "of " + n(48 * sws.length)) +
      kpi("Desks", n(count(function (p) { return p.kind === "pc"; })), count(function (p) { return !!p.phone; }) ? n(count(function (p) { return !!p.phone; })) + " with a desk phone" : "softphones, no desk phones") +
      kpi("Cameras", String(cams), cams ? "power from the switch" : "none here") + kpi("Power in use", used.toFixed(0) + " W", "of " + budget.toFixed(0) + " W the switches can give") + "</div>" +
    section("switches", "Its switches", "Each on its own fibre run (its uplink) back to the distribution switch in the MDF, at 1 Gb/s (1000BASE-SX at both ends). Port security, with BPDU guard, is on every port in use on the newer switches.", swTable + oldNote, ["switching", "media", "life"]) + line + phone +
    section("ports", "What\u2019s plugged in", "Every port in use, switch by switch. Open one for its ports.", ports, ["docs", "install", "segment"]) +
    security(c, sws, doors);
}
