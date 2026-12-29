/* one of Building 1's twelve closets (slice 4, 29 December 2026): its switches, the fibre back to the MDF, whose network each VLAN on its
   trunk belongs to, every port in use, and its own gear (the drone stations, the production line, the test bays), all read from the
   running network (the closets' records are js/kd/b1idf.js; the switches are typed into the engine in js/kd/b1net.js). It shares the
   parts of Building 2's closet page that are the same in both buildings (idf.js). */
import { idfs1, CAMV, BAYV } from "../kd/b1idf.js";
import { VLANS1, TENANTS1 } from "../kd/b1net.js";
import { GEAR } from "../kd/b2idf.js";
import { register, KINDS } from "../kd/vulns.js";
import { CHANGES } from "../kd/data.js";
import { portsTable, power, security, phoneSection, mountCloset, bind, what } from "./idf.js";
import { esc, n, pill, section, head, table, kpi } from "./ui.js";

const pad = function (v) { return String(v).padStart(2, "0"); };
export const closetOf1 = function (num) { return idfs1().find(function (c) { return c.n === +num; }) || null; };
const OWNER = { kedalion: "Kedalion", harrowgate: "Harrowgate", prairiepoint: "Prairie Point" };
const portsOf = function (sws) { return [].concat.apply([], sws.map(function (x) { return Object.keys(x.ports).map(function (k) { return x.ports[k]; }); })); };
const portOrder = function (a, b) { return a.localeCompare(b, "en", { numeric: true }); };
const isCam = function (p) { return /dome|ptz|bullet|turret/.test(p.kind); };
const CRUMB = '<a href="#/">The CIO&rsquo;s chair</a> &middot; <a href="#/building/1">Building 1</a>';
const ctl = function (label) { return '<div class="m3d-ctl" role="group" aria-label="' + label + '"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button><button type="button" data-v="ports">Close up</button>' +
  '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>'; };
/* the first port, switch by switch, with a device of this kind */
const allOf = function (sws, kind) { const out = []; sws.forEach(function (x) { Object.keys(x.ports).sort(portOrder).forEach(function (k) { if (x.ports[k].kind === kind) out.push({ x: x, pn: k, p: x.ports[k] }); }); }); return out; };
const firstOf = function (sws, kind) { for (const x of sws) { const pn = Object.keys(x.ports).sort(portOrder).find(function (k) { return x.ports[k].kind === kind; }); if (pn) return { x: x, pn: pn, p: x.ports[pn] }; } return null; };
const onPort = function (g) { return 'port <span class="mono">' + esc(g.pn) + "</span> of switch " + g.x.s; };

/* the VLANs on this closet's trunk: whose each is, and where its gateway is */
function whose(c) {
  const allowed = c.switches.find(function (x) { return x.model !== "MSW-1100"; }) || c.switches[0], all = portsOf(c.switches);
  const ids = []; c.switches.forEach(function (x) { Object.keys(x.ports).forEach(function (k) { const p = x.ports[k]; [p.vlan].concat(p.voice ? [p.voice] : [], p.trunk || []).forEach(function (v) { if (ids.indexOf(v) < 0) ids.push(v); }); }); });
  [10].forEach(function (v) { if (ids.indexOf(v) < 0) ids.push(v); });
  const rows = VLANS1.filter(function (v) { return ids.indexOf(v.id) >= 0; }).map(function (v) {
    const k = all.filter(function (p) { return p.vlan === v.id || p.voice === v.id || (p.trunk && p.trunk.indexOf(v.id) >= 0); }).length;
    const gw = v.l2 ? pill("warn", "None: layer 2 only") : v.owner === "kedalion" ? "Building 1&rsquo;s cores" : esc(OWNER[v.owner]) + "&rsquo;s switches, behind its firewall";
    return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", esc(OWNER[v.owner]), gw, n(k + (v.id === 10 ? c.switches.length : 0))];
  });
  const T = TENANTS1[c.t];
  return '<p class="prose1">The closet&rsquo;s switches are Kedalion&rsquo;s, managed on VLAN 10 from Building 1&rsquo;s cores; most of what plugs into them is ' + esc(T.name) + "&rsquo;s. " +
    "Each switch&rsquo;s trunk to the distribution switch carries only the VLANs this closet uses. The distribution switch passes " + esc(OWNER[c.t]) + "&rsquo;s on to " + esc(OWNER[c.t]) + "&rsquo;s own two switches, so a desk&rsquo;s gateway is behind " +
    esc(OWNER[c.t]) + "&rsquo;s firewall; Kedalion&rsquo;s (management, the cameras, the doors, the phones" + (c.switches.some(function (x) { return Object.keys(x.ports).some(function (k) { return x.ports[k].vlan === 62; }); }) ? ", Kedalion IT&rsquo;s own desks" : "") + ") go on to the cores. " +
    "A Kedalion switch carrying a tenant&rsquo;s networks never routes them: it has one address of its own, on VLAN 10, and no other.</p>" +
    table(c.name + "'s VLANs", [{ t: "VLAN", num: true }, { t: "Name" }, { t: "Whose" }, { t: "Its gateway" }, { t: "Ports here", num: true }], rows) +
    '<p class="small">Ports here: the access ports in that VLAN (with the voice VLAN, the phones&rsquo; ports; with VLAN 10, the switches&rsquo; own addresses too).</p>';
}

/* IDF-03: the ground control stations, the roof's drone link antennas, the test range's own gear */
const FLIGHT = [["gcs", "Ground control station", "GCS-910"], ["dla480", "Drone link antenna (roof)", "DLA-480"], ["dla250", "Drone link antenna (roof)", "DLA-250"]];
function flightWords(k, c) {
  const g = c.switches.map(function (x) { return Object.keys(x.ports).map(function (pn) { return { x: x, pn: pn, p: x.ports[pn] }; }); }).flat().filter(function (q) { return /^gcs/.test(q.p.kind); });
  const s1 = g[0], s2 = g[1];
  if (k === "gcs") return { what: 'Ground control station <span class="mono">' + esc(s1.p.name) + "</span> (GCS-910) on " + onPort(s1) + ", VLAN 101, <span class=\"mono\">" + esc(s1.p.ip) + "</span>: Harrowgate&rsquo;s Tetherline on its screen, flying a test drone over the range. Its ETH 1 is on the closet&rsquo;s switch, its RF port cabled to the DLA-480 on the roof; the LINK light is lit while that cable is in.",
    list: [["ETH 1", "the patch cord to " + onPort(s1)], ["ETH 2", "nothing"], ["USB", "nothing"], ["RF", "the coax lead up the riser to the roof&rsquo;s DLA-480"], ["DC IN", "its power adapter"]] };
  const a = k === "dla480" ? s1 : s2, big = k === "dla480";
  return { what: "Harrowgate&rsquo;s drone link antenna " + (big ? "DLA-480, on its tripod" : "DLA-250, on its pole") + ", on the roof above the closet: the control link to the test drones, and their video back, on the radio band Harrowgate&rsquo;s contracts set. It isn&rsquo;t on the network at all: its leads go down the riser to ground control station <span class=\"mono\">" + esc(a.p.name) + "</span>&rsquo;s RF port. Harrowgate owns the antennas; Kedalion owns the network the stations plug into.",
    list: [["ANT 1", "a coax lead down the riser to <span class=\"mono\">" + esc(a.p.name) + "</span>"], ["ANT 2", "its second lead, the same way (two antennas in the one housing, for diversity)"]] };
}
function flight(c) {
  const all = portsOf(c.switches), gcs = all.filter(function (p) { return /^gcs/.test(p.kind); }), range = all.filter(function (p) { return p.vlan === 54 && isCam(p); }), w0 = flightWords("gcs", c);
  const li = function (q) { return '<li><span><span class="mono">' + q[0] + "</span>:</span> <span>" + q[1] + "</span></li>"; };
  return section("flight", "Flight operations and the test range", "", '<p class="prose1">Harrowgate&rsquo;s ' + gcs.length + " ground control stations are on VLAN 101 (HAS-FLIGHT-OPS), each with an address of its own: " +
    gcs.map(function (p) { return '<span class="mono">' + esc(p.name) + "</span> (" + esc(GEAR[p.kind].model) + ")"; }).join(", ") + ". The two GCS-910s are cabled to the drone link antennas on the roof; the two GCS-400s are the field stations, taken out to the range with their own antennas, and here only on the network. " +
    "The range&rsquo;s own gear is on VLAN 103 (HAS-RANGE): its weather station and two range-safety displays. Its " + range.length + " cameras are on VLAN 54 (CAM-RANGE), Kedalion&rsquo;s, recorded by the two recorders racked here.</p>" +
    '<h3 class="h3">The station and the roof&rsquo;s antennas</h3><p class="prose1">From photographs of the real kinds of equipment. The GCS-400 has no 3D model (no photograph of one yet). Pick one, then drag it, or use the arrow keys, to turn it.</p>' +
    '<div class="m3d-pick" id="fl-pick" role="group" aria-label="Show">' + FLIGHT.map(function (f, i) { return '<button type="button" data-gear="' + f[0] + '" aria-pressed="' + (i ? "false" : "true") + '">' + esc(f[1]) + " (" + esc(f[2]) + ")</button>"; }).join("") + "</div>" +
    '<p class="prose1" id="m3d4-what" aria-live="polite">' + w0.what + '</p><div class="m3d-wrap" id="m3d4"></div>' + ctl("Turn the model") + '<ul class="small plain lines" id="m3d4-list">' + w0.list.map(li).join("") + "</ul>", ["wireless", "install", "segment"]);
}
/* IDF-08: Prairie Point's production line */
function line(c) {
  const all = portsOf(c.switches), plc = all.filter(function (p) { return p.kind === "plc"; }), hmi = all.filter(function (p) { return p.kind === "hmi"; }), mes = all.filter(function (p) { return p.kind === "mes"; });
  return section("line", "The production line", "", '<p class="prose1">Prairie Point&rsquo;s two lines build its AI servers. Their ' + plc.length + " controllers (" + esc(GEAR.plc.model) + "), " + hmi.length + " operator panels (" + esc(GEAR.hmi.model) + ") and " + mes.length +
    " Linewright MES terminals are on VLAN 132 (PPS-PROD-WIRED), the controllers and panels on addresses set by hand, the terminals on DHCP reservations; the line office&rsquo;s desks are on VLAN 129. Unlike Rivermark&rsquo;s floor in Building 2, the line has no firewall of its own: " +
    "its gateway is Prairie Point&rsquo;s switches, and only Prairie Point&rsquo;s firewall stands between it and the rest of the site. They are the same controllers and panels as Rivermark&rsquo;s, whose 3D models are on Building 2&rsquo;s production closets.</p>" +
    '<ul class="plain lines">' + plc.concat(hmi).map(function (p) { const x = c.switches.find(function (s) { return Object.keys(s.ports).some(function (k) { return s.ports[k] === p; }); }), pn = Object.keys(x.ports).find(function (k) { return x.ports[k] === p; });
      return "<li><span>" + esc(GEAR[p.kind].model) + ' <span class="mono">' + esc(p.name) + "</span>:</span> <span>port <span class=\"mono\">" + esc(pn) + "</span> of switch " + x.s + ', <span class="mono">' + esc(p.ip) + "</span></span></li>"; }).join("") + "</ul>" +
    '<p class="cta"><a href="#/idf/01#line">See a controller and panel in 3D</a></p>', ["segment", "archSec", "infraSec"]);
}
/* IDF-09: the four test bays and the burn-in room, layer 2 only, reached by the imaging servers alone */
function bays(c) {
  const all = portsOf(c.switches), img = all.filter(function (p) { return p.kind === "img"; }), srv = all.filter(function (p) { return p.kind === "srv"; }), bmc = all.filter(function (p) { return p.kind === "bmc"; });
  const b = firstOf(c.switches, "bmc");
  const rows = BAYV.map(function (v) { const V = VLANS1.find(function (k) { return k.id === v; }); return ['<span class="mono">' + v + "</span>", '<span class="mono">' + esc(V.name) + "</span>", n(srv.filter(function (p) { return p.vlan === v; }).length), "Only the imaging servers, tagged"]; });
  return section("bays", "The test bays and the burn-in room", "", '<p class="prose1">Each test bay, and the burn-in room, is its own network: VLANs ' + BAYV.join(", ") + ", layer 2 only, with no gateway anywhere. A server under test (" + srv.length + " of them, Prairie Point&rsquo;s own AI servers) " +
    "can reach only the other servers in its bay and the two imaging servers, which have a leg in every bay: each is on a trunk of its own (" + allOf(c.switches, "img").map(onPort).join(" and ") + "), untagged on VLAN 140 (PPS-IMAGING, its own address), tagged into each bay. They hand a server its address in the bay and its operating system over the network (PXE). " +
    "So a server running untested firmware can&rsquo;t reach the rest of the site, or the internet, at all.</p>" +
    table("The bays' networks", [{ t: "VLAN", num: true }, { t: "Name" }, { t: "Servers", num: true }, { t: "Who else is on it" }], rows) +
    '<p class="prose1">Each server&rsquo;s management controller (' + bmc.length + " BMCs, power, console and sensors) is on VLAN 138 (PPS-BMC), which does have a gateway, on Prairie Point&rsquo;s switches: its engineers reach a hung server&rsquo;s console from their desks without touching the bay&rsquo;s network. " +
    'The first, <span class="mono">' + esc(b.p.name) + "</span>, is on " + onPort(b) + ", <span class=\"mono\">" + esc(b.p.ip) + "</span>.</p>", ["segment", "archSec", "techniques"]);
}

/* the closet's cameras, recorders and doors: the shared section, its opening words Building 1's */
function cameraWords(c) {
  const all = portsOf(c.switches), cams = all.filter(isCam), T = TENANTS1[c.t];
  const part = function (v) { return cams.filter(function (p) { return p.vlan === v; }); };
  const kinds = ["ptz", "dome", "bullet", "turret"].map(function (k) { const k2 = cams.filter(function (p) { return p.kind === k; }).length; return k2 ? k2 + " " + GEAR[k].model : ""; }).filter(Boolean).join(", ");
  const recs = Array.from(new Set(cams.map(function (p) { return p.nvr; }))), here = all.filter(function (p) { return p.kind === "nvr"; });
  return cams.length + " cameras (" + kinds + "), each powered by its switch: " + part(CAMV[c.t]).length + " inside " + esc(OWNER[c.t]) + "&rsquo;s half (VLAN " + CAMV[c.t] + "), " + part(51).length + " outside, on the car parks and the fence line (VLAN 51)" +
    (part(54).length ? ", " + part(54).length + " over the drone test range (VLAN 54)" : "") + ". They send their video across the network to " + recs.map(function (r) { return '<span class="mono">' + esc(r) + "</span>"; }).join(" and ") + ". " +
    (here.length ? "Racked here: " + here.map(function (p) { return '<span class="mono">' + esc(p.name) + "</span>"; }).join(" and ") + ". " : "") +
    "The cameras&rsquo; VLANs are Kedalion&rsquo;s, not " + esc(OWNER[c.t]) + "&rsquo;s: the tenant can&rsquo;t reach them, and Kedalion&rsquo;s security team watches them on Overlook VMS. ";
}

export function title(num) { const c = closetOf1(num); return c ? c.name + " (Building 1)" : "Not found"; }
export function render(sim, num) {
  const c = closetOf1(num);
  if (!c) return head(CRUMB, "No such closet", "") + '<p>Building 1&rsquo;s closets are IDF-01 to IDF-12.</p><p class="cta"><a href="#/building/1#closets">Back to the closets</a></p>';
  const T = TENANTS1[c.t], sws = c.switches, all = portsOf(sws), count = function (f) { return all.filter(f).length; }, cams = count(isCam), old = sws.filter(function (x) { return x.model === "MSW-1100"; });
  const pw = sws.map(function (x) { return power(sim, x); }).filter(Boolean), used = pw.reduce(function (a, b) { return a + b.used; }, 0), budget = pw.reduce(function (a, b) { return a + b.all; }, 0);
  const R = register().filter(function (f) { return f.building === 1 && f.status === "In remediation" && old.some(function (x) { return x.asset === f.asset; }); });
  const swRows = sws.map(function (x) {
    const isOld = x.model === "MSW-1100", p = power(sim, x), cab = sim.net.cables.find(function (k) { return k.id === "c-" + x.id; });
    return ['<a href="#/device/' + x.id + '" class="nowrap">Switch ' + x.s + "</a>", esc(x.model) + (isOld ? " " + pill("bad", "Out of support") : ""), '<span class="mono">' + esc(x.host) + "<br>" + esc(x.mgmt) + "</span>",
      '<span class="mono">' + esc(x.uplink) + " to " + esc(x.distPort) + "</span><br>" + cab.length + " m of OM3", n(Object.keys(x.ports).length),
      p ? p.used.toFixed(1) + " of " + p.all.toFixed(0) + " W" : "None", isOld ? pill("bad", "None") : pill("ok", "On")];
  });
  const swTable = table(c.name + "'s switches", [{ t: "Switch" }, { t: "Model" }, { t: "Name and address" }, { t: "Uplink" }, { t: "Ports in use", num: true }, { t: "PoE in use" }, { t: "Port security" }], swRows);
  const chg = CHANGES.find(function (k) { return k.id === "CHG-1184"; });
  const oldNote = old.length ? '<p class="prose1"><b>' + old.map(function (x) { return "Switch " + x.s; }).join(" and ") + " is an MSW-1100</b>, long out of support: 10 or 100 Mb/s a port, no power over its ports" +
    (old.some(function (x) { return Object.keys(x.ports).some(function (k) { return x.ports[k].phone; }); }) ? " (each desk phone on it has its own power adapter)" : "") + ", no port security, no BPDU guard and no DHCP snooping. " +
    esc(chg.id) + " replaces it: " + esc(chg.when.charAt(0).toLowerCase() + chg.when.slice(1)) + ". The register has its findings in remediation:</p>" +
    '<ul class="plain lines">' + R.map(function (f) { return '<li><a href="#/vulns/' + f.id + '">' + f.id + "</a> <span>" + esc(f.asset + " \u2013 " + KINDS[f.kind].title) + "</span></li>"; }).join("") + "</ul>" : "";
  const ports = sws.map(function (x) {
    return '<details class="more" id="sw' + x.s + '"><summary>Switch ' + x.s + " (" + esc(x.model) + "): " + n(Object.keys(x.ports).length) + " ports in use</summary>" + portsTable(sim, x) + "</details>";
  }).join("");
  const doors = all.filter(function (p) { return p.kind === "door"; }), desks = count(function (p) { return p.kind === "pc" || p.kind === "mes"; }), phones = count(function (p) { return !!p.phone; });
  const own = c.rec.gcs ? flight(c) : c.rec.line ? line(c) : c.rec.bays ? bays(c) : "";
  return head(CRUMB + ' &middot; <a href="#/building/1#closets">The closets</a>', c.name, esc(OWNER[c.t]) + "&rsquo;s half: " + esc(c.serves) + ".") +
    '<div class="readonly"><p><b>Read-only.</b> Every port as the switches report it. Open a switch for its own command line.</p></div>' +
    '<div class="kpis">' + kpi("Switches", String(sws.length), old.length ? old.length + " out of support" : "all MSW-2900P") + kpi("Ports in use", n(all.length), "of " + n(48 * sws.length)) +
      kpi("Desks", n(desks), phones ? n(phones) + " with a desk phone" : "softphones, no desk phones") + kpi("Cameras", String(cams), "power from the switch") + kpi("Power in use", used.toFixed(0) + " W", "of " + budget.toFixed(0) + " W the switches can give") + "</div>" +
    section("switches", "Its switches", "Each on its own fibre run (its uplink) back to the distribution switch in Building 1&rsquo;s MDF, at 1 Gb/s (1000BASE-SX at both ends). On the newer switches port security is on every access port in use, and BPDU guard on every port in use.", swTable + oldNote, ["switching", "media", "life"]) +
    section("whose", "Kedalion\u2019s switches, the tenant\u2019s networks", "", whose(c), ["segment", "switching", "archSec"]) + own +
    phoneSection(c, sws, old) +
    section("ports", "What\u2019s plugged in", "Every port in use, switch by switch. Open one for its ports.", ports, ["docs", "install", "segment"]) +
    security(c, sws, doors, cameraWords(c));
}
/* the live parts: the desk phone and the security gear (shared with Building 2's closets), and IDF-03's station and antennas */
export function mount(root, sim, num) {
  const c = closetOf1(num); if (!c) return;
  mountCloset(root, c, function (M) {
    const h4 = root.querySelector("#m3d4"); if (!h4) return;
    const v4 = M.mount(h4, { label: "ground control station HAS-GCS-01", model: "GCS-910" }, new Set(), M.flightModel("gcs", { antenna: "DLA-480 (roof)" })); if (!v4) return;
    v4.current = "gcs"; bind(h4, v4); window.__m3d4 = v4;
    root.querySelectorAll("#fl-pick button").forEach(function (b) {
      b.addEventListener("click", function () {
        const k = b.dataset.gear, f = FLIGHT.find(function (q) { return q[0] === k; }); if (!f || v4.current === k) return;
        v4.swap(M.flightModel(k, { antenna: "DLA-480 (roof)" }), { label: f[1].replace(" (roof)", "") + " " + f[2], model: f[2] }); v4.current = k;
        root.querySelectorAll("#fl-pick button").forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        const w = flightWords(k, c); root.querySelector("#m3d4-what").innerHTML = w.what;
        root.querySelector("#m3d4-list").innerHTML = w.list.map(function (q) { return '<li><span><span class="mono">' + q[0] + "</span>:</span> <span>" + q[1] + "</span></li>"; }).join("");
      });
    });
  });
}
