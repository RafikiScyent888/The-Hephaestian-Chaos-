/* Building 2: Rivermark Communications and Kedalion's data centre in the MDF, from the lines coming in down to the core switches */
import { VLANS, SPARE_VLANS, DC_VLANS, LINKS, HOSTS, MGMT, EDGE, INFRA, IDFS, SERVICES, MES, viewSession } from "../kd/b2net.js";
import { OLD, GEAR, closets } from "../kd/b2idf.js";
import { BUSINESSES } from "../kd/data.js";
import { UPLINKS } from "../kd/b1net.js";
import { esc, n, pill, section, head, table, kpi, whoRole } from "./ui.js";

/* what each device is, in the words the pane uses */
export const ROLE = {
  ontxw: "Crosswater Fiber's fibre terminal: the main line arrives here", cmhc: "Halloway Cable's modem, bridged: the second line arrives here",
  edge: "The internet edge: both lines, BGP to both providers, every inside address translated onto Kedalion's block",
  fwedge: "The edge firewall: the inside (security level 100) and the edge router outside it (0); only the edge router's time and logs may start a conversation inward",
  core1: "Core switch 1: the gateway for the even-numbered VLANs (standby active), the backup for the odd ones; spanning-tree root for its half",
  core2: "Core switch 2: the gateway for the odd-numbered VLANs, the backup for the even ones",
  dist: "The main distribution switch, mostly fibre: layer 2 only; a trunk to each core and one to each of the 41 closet switches, the production VLANs handed straight to the production firewall, the phone system and the wireless controller on its copper ports",
  fwprod: "The production firewall: the production floor's gateway (VLANs 30 and 31) and its only way in or out",
  dc1: "Data-centre switch 1: the gateway for Kedalion's own servers and the even-numbered tenant networks", dc2: "Data-centre switch 2: the gateway for the odd-numbered tenant networks",
  dcinfra: "kd-infra-01: time (chrony) and logs (rsyslog) for every switch, router and firewall; its logs go on to Cairn SIEM"
};
/* each closet switch's job, from what's plugged into it */
const WORD = function (q) { return q.kind === "pc" ? (q.phone ? "desks with phones" : "desks") : q.kind === "mes" ? "MES terminals" : /dome|ptz|bullet|turret/.test(q.kind) ? "cameras" : q.kind === "plc" ? "line controllers" : q.kind === "hmi" ? "operator panels" : q.kind === "ap" ? "access points" : q.kind === "door" ? "door controllers" : q.kind === "nvr" ? "video recorder" : "printers"; };
closets().switches.forEach(function (x) {
  const k = {}; Object.keys(x.ports).forEach(function (p) { const w = WORD(x.ports[p]); k[w] = (k[w] || 0) + 1; });
  ROLE[x.id] = x.closet.name + "'s switch " + x.s + " (" + x.closet.serves.replace(/^Production/, "production").replace(/^Kedalion/, "Kedalion") + "): " + Object.keys(k).map(function (w) { return k[w] === 1 ? (w === "video recorder" ? "a video recorder" : "1 " + w.replace(/s$/, "")) : k[w] + " " + w; }).join(", ") +
    (OLD.indexOf(x.id) >= 0 ? ". An MSW-1100, out of support, to be replaced under CHG-1184" : "");
});
const BOX = {   /* the drawing's layout: x, y, width, the name in the box; every box 64 high */
  ontxw: [150, 96, 280, "Fibre terminal"], cmhc: [570, 96, 280, "Cable modem (bridged)"], edge: [360, 190, 280, "Edge router"], fwedge: [360, 284, 280, "Edge firewall"],
  core1: [150, 392, 280, "Core switch 1"], core2: [570, 392, 280, "Core switch 2"], fwprod: [10, 520, 250, "Production firewall"], dist: [375, 520, 250, "Distribution switch"],
  dc1: [655, 520, 160, "DC switch 1"], dc2: [830, 520, 160, "DC switch 2"], dcinfra: [840, 650, 150, "kd-infra-01"]
};
const ADDR = { edge: EDGE.inside.ours, fwedge: EDGE.inside.fw, core1: MGMT.core1, core2: MGMT.core2, dist: MGMT.dist, fwprod: "10.20.255.10", dc1: MGMT.dc1, dc2: MGMT.dc2, dcinfra: INFRA.ip };
const KIND_WORD = { mswitch: "switch", brouter: "router", ont: "line terminal", server: "server" };
export function deviceWord(x) { return x.fw ? "firewall" : KIND_WORD[x.kind] || x.kind; }

function diagram(sim) {
  const W = 1000, H = 840, mid = function (id) { const b = BOX[id]; return [b[0] + b[2] / 2, b[1] + 32]; };
  const edgeOf = function (id, toward) { const b = BOX[id], m = mid(id), t = mid(toward); return t[1] > m[1] + 10 ? [m[0], b[1] + 64] : t[1] < m[1] - 10 ? [m[0], b[1]] : t[0] > m[0] ? [b[0] + b[2], m[1]] : [b[0], m[1]]; };
  /* every cable between two drawn devices, from the network itself; two cables between the same pair drawn side by side */
  const pairs = {};
  sim.net.cables.forEach(function (c) { const a = c.a.dev, b = c.b.dev; if (!BOX[a] || !BOX[b]) return; const k = [a, b].sort().join("|"); (pairs[k] = pairs[k] || []).push(c); });
  let lines = "";
  Object.keys(pairs).forEach(function (k) {
    const list = pairs[k];
    list.forEach(function (c, i) {
      const p = edgeOf(c.a.dev, c.b.dev), q = edgeOf(c.b.dev, c.a.dev), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, o = (i - (list.length - 1) / 2) * 9;
      const ox = -dy / L * o, oy = dx / L * o;
      lines += '<line class="' + (c.kind === "fibre" ? "fib" : "cu") + '" x1="' + (p[0] + ox).toFixed(1) + '" y1="' + (p[1] + oy).toFixed(1) + '" x2="' + (q[0] + ox).toFixed(1) + '" y2="' + (q[1] + oy).toFixed(1) + '"/>';
    });
  });
  const prov = function (x, name, sub) { return '<g class="prov"><rect x="' + (x - 20) + '" y="10" width="320" height="54" rx="27"/><text x="' + (x + 140) + '" y="33" text-anchor="middle" class="t1">' + esc(name) + '</text><text x="' + (x + 140) + '" y="54" text-anchor="middle" class="t2">' + esc(sub) + "</text></g>"; };
  let g = prov(150, EDGE.xw.name, "AS " + EDGE.xw.as + ", the main line") + prov(570, EDGE.hc.name, "AS " + EDGE.hc.as + ", the second line") +
    '<line class="cu" x1="290" y1="64" x2="290" y2="96"/><line class="cu" x1="710" y1="64" x2="710" y2="96"/>';
  Object.keys(BOX).forEach(function (id) {
    const x = sim.d[id], b = BOX[id], host = x.sw && x.sw.hostname ? x.sw.hostname : x.host || x.label, model = x.model || x.sub;
    const sub = x.kind === "ont" ? model : b[2] < 240 ? ADDR[id] : model + " \u00b7 " + ADDR[id];
    g += '<a href="#/device/' + id + '" class="dev' + (x.fw ? " fw" : "") + '" aria-label="' + esc(x.label + ", " + model + (x.kind === "ont" ? "" : ", " + host) + ": open its page") + '"><rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="64" rx="6"/>' +
      '<text x="' + (b[0] + 12) + '" y="' + (b[1] + 26) + '" class="t1">' + esc(b[3]) + '</text><text x="' + (b[0] + 12) + '" y="' + (b[1] + 50) + '" class="t2">' + esc(sub) + "</text></a>";
  });
  /* the twelve closets under the distribution switch in two groups, the floor's and the offices'; each group's fibre runs (one per
     switch) drawn as one line with their number beside it, from the network's own cables */
  [["production", 120, 465, "#floor", "The floor\u2019s closets", "IDF-01 to IDF-06"], ["office", 550, 535, "#closets", "The offices\u2019 closets", "IDF-07 to IDF-12"]].forEach(function (q) {
    const k = sim.net.cables.filter(function (c) { return c.b.dev === "dist" && sim.d[c.a.dev].closet && sim.d[c.a.dev].closet.kind === q[0]; }).length, cx = q[1] + 165;
    const lx = q[2] + (cx - q[2]) * 92 / 176 + (q[0] === "production" ? -50 : 50);   /* beside its own line, where it crosses y = 676 */
    g += '<line class="fib" x1="' + q[2] + '" y1="584" x2="' + cx + '" y2="760"/><text x="' + lx + '" y="676" text-anchor="middle" class="t2">' + k + " runs</text>" +
      '<a href="' + q[3] + '" class="dev" aria-label="' + esc(q[4] + ", " + q[5] + ", " + k + " switches: go to the list") + '"><rect x="' + q[1] + '" y="760" width="330" height="64" rx="6"/><text x="' + (q[1] + 12) + '" y="786" class="t1">' + esc(q[4]) + '</text><text x="' + (q[1] + 12) + '" y="810" class="t2">' + esc(q[5] + " \u00b7 " + k + " switches") + "</text></a>";
  });
  g +=
    '<text x="500" y="408" text-anchor="middle" class="t2 po">Port-channel 1</text><text x="500" y="450" text-anchor="middle" class="t2 po">(LACP)</text>';
  return '<figure class="netfig"><div class="netwrap" tabindex="0" role="region" aria-label="Building 2&rsquo;s network diagram: on a narrow screen it scrolls sideways"><svg class="net" viewBox="0 0 ' + W + " " + H + '" role="group" aria-labelledby="net-t"><title id="net-t">Building 2&rsquo;s logical diagram, from the two lines in to the core, the data centre and the closets</title>' + lines + g + "</svg></div>" +
    '<figcaption><b>How to read it:</b> each box is a device: open one for its page and its own command line. <span class="key cu">Solid blue lines</span> are copper; <span class="key fib">dashed yellow lines</span> are fibre. Firewalls have a purple edge. The two boxes at the bottom are the twelve closets (IDFs), each closet switch on its own fibre run: the closets&rsquo; table lists every one. Every cable in the MDF is in the cable table.</figcaption></figure>';
}

/* the twelve closets: what each serves and holds, from the closets' records and the switches' own ports */
function closetTable(sim) {
  const rows = IDFS.map(function (c) {
    const all = [].concat.apply([], c.switches.map(function (x) { return Object.keys(x.ports).map(function (k) { return x.ports[k]; }); })), cnt = function (f) { return all.filter(f).length; };
    const old = c.switches.filter(function (x) { return OLD.indexOf(x.id) >= 0; }).length;
    return ['<a href="#/idf/' + String(c.n).padStart(2, "0") + '">' + esc(c.name) + "</a>", esc(c.serves), c.switches.length + (old ? " " + pill("bad", old + " out of support") : ""),
      n(cnt(function (p) { return p.kind === "pc" || p.kind === "mes"; })), n(cnt(function (p) { return !!p.phone; })), n(cnt(function (p) { return /dome|ptz|bullet|turret/.test(p.kind); })), n(cnt(function (p) { return p.kind === "ap"; })), n(cnt(function (p) { return p.kind === "door"; }))];
  });
  const sum = closets();
  return table("Building 2's closets: " + sum.switches.length + " switches, " + n(sum.pcs + sum.itPcs) + " wired computers, " + sum.phones + " desk phones", [{ t: "Closet" }, { t: "Serves" }, { t: "Switches" }, { t: "Computers", num: true }, { t: "Desk phones", num: true }, { t: "Cameras", num: true }, { t: "Access points", num: true }, { t: "Doors", num: true }], rows) +
    '<p class="prose1">The newer switches (MSW-2900P) power what&rsquo;s plugged in over the cable (PoE+): phones, cameras, access points and door controllers. Every port in use has port security and BPDU guard, and every desk network has DHCP snooping. ' +
    "The five MSW-1100s left, switch 1 in IDF-07 to IDF-11, have none of that: they are the last of the 41 the first scan found here, and the register still has their findings open.</p>" +
    '<p class="prose1">The access points tunnel their traffic to the wireless controller (AC-5200) on the distribution switch, so the wireless networks (VLANs 31, 41 and 80) never cross a closet&rsquo;s trunk. Of Rivermark&rsquo;s 1,200 computers, ' + n(sum.pcs) + " are wired: " + n(sum.pcs - 24) + " at desks and 24 MES terminals on the lines; the rest are laptops on the wireless or off the site. Kedalion IT&rsquo;s own " + sum.itPcs + " desks are in IDF-09.</p>";
}
/* the production floor: its six closets, its two networks behind the production firewall, the firewall's rules as it holds them */
function floor(sim) {
  const lines = IDFS.filter(function (c) { return c.kind === "production"; }).map(function (c) { return "<li><span>Line " + c.n + '</span> <a href="#/idf/' + String(c.n).padStart(2, "0") + '">' + esc(c.name) + "</a></li>"; }).join("");
  const acl = viewSession(sim, "fwprod").run("show running-config access-list").out.concat(viewSession(sim, "fwprod").run("show running-config access-group").out).filter(function (l) { return l.trim(); });
  return '<p class="prose1">Rivermark builds its telecommunications gear on six lines, each with its own closet. On each line, four controllers (' + esc(GEAR.plc.model) + "), the operator panels (" + esc(GEAR.hmi.model) + ") and four Linewright MES terminals are on VLAN 30; the floor&rsquo;s scanners and tablets join VLAN 31 over the access points. " +
    'Neither network reaches the cores: the distribution switch hands both straight to the production firewall, their gateway, which lets out only HTTPS to the MES server (<span class="mono">' + esc(MES.ip) + "</span>) and the floor&rsquo;s time from kd-infra-01, and lets in only the MES server, on Modbus (TCP port 502) to the controllers. Everything else is dropped and logged.</p>" +
    '<ul class="plain cols lines">' + lines + "</ul>" +
    '<h3 class="h3">The production firewall&rsquo;s rules, as it holds them</h3><pre class="cfg mono" tabindex="0" aria-label="The production firewall&rsquo;s access lists">' + esc(acl.join("\n")) + "</pre>" +
    '<p class="small">To try a made-up packet against these rules, open the production firewall&rsquo;s command line.</p><p class="cta"><a href="#/device/fwprod">Open the production firewall</a></p>';
}

export function render(sim) {
  const R = BUSINESSES.find(function (b) { return b.id === "rivermark"; });
  const vlanRows = VLANS.map(function (v) {
    const gw = v.net === "production" ? "10.20." + v.id + ".1 (the production firewall)" : "10.20." + v.id + ".1 (shared; core " + (v.id % 2 === 0 ? 1 : 2) + " active)";
    const where = v.net === "production" ? pill("warn", "Production") : v.net === "security" ? pill("info", "Security") : v.net === "management" ? pill("info", "Management") : v.net === "guest" ? pill("off", "Guest") : pill("ok", "Office");
    return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", '<span class="mono">10.20.' + v.id + ".0/24</span>", '<span class="mono">' + esc(gw) + "</span>", where, esc(v.what)];
  }).concat(SPARE_VLANS.map(function (v) { return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", "&mdash;", "&mdash;", pill("off", "Carries nothing"), esc(v.what)]; }));
  const vlans = table("Building 2's VLANs: the number is the subnet's third octet", [{ t: "VLAN", num: true }, { t: "Name" }, { t: "Subnet" }, { t: "Gateway" }, { t: "Network" }, { t: "What's on it" }], vlanRows);
  const dc = table("The data centre's networks (on the two data-centre switches)", [{ t: "VLAN", num: true }, { t: "Name" }, { t: "Subnet" }, { t: "What's on it" }],
    DC_VLANS.map(function (v) { return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", '<span class="mono">10.20.' + v.id + ".0/24</span>", esc(v.what)]; }));
  const hostOf = function (id) { const x = sim.d[id]; return x.sw && x.sw.hostname ? x.sw.hostname : x.host || x.label; };
  const portName = function (dev, p) { return /^\d+$/.test(p) ? "Gi0/" + p : /^SFP(\d)$/.test(p) ? "Gi0/" + (24 + +p.slice(3)) + " (fibre)" : p; };
  const inMdf = function (c) { const R = sim.net.rooms; return !sim.d[c.a.dev].closet && !sim.d[c.b.dev].closet && (R[c.a.dev] === "mdf" || R[c.b.dev] === "mdf"); };   /* Building 1's fibre runs start here */
  const cables = table("Every cable in the MDF", [{ t: "From" }, { t: "Port" }, { t: "To" }, { t: "Port" }, { t: "Cable" }],
    sim.net.cables.filter(inMdf).map(function (c) { return ['<a href="#/device/' + c.a.dev + '">' + esc(hostOf(c.a.dev)) + "</a>", '<span class="mono">' + esc(portName(c.a.dev, c.a.port)) + "</span>", '<a href="#/device/' + c.b.dev + '">' + esc(hostOf(c.b.dev)) + "</a>", '<span class="mono">' + esc(portName(c.b.dev, c.b.port)) + "</span>", c.kind === "fibre" ? "Fibre (" + esc(c.jacket) + ")" : "Copper, Cat 6"]; }));
  const routed = table("Routed links: each a /30, Building 2's from 10.20.255.0/24, the runs to Building 1 from 10.10.255.0/24", [{ t: "Link" }, { t: "Network" }, { t: "First end" }, { t: "Second end" }],
    LINKS.concat([{ a: "edge", b: "fwedge", cidr: "10.20.255.32/30", ia: EDGE.inside.ours, ib: EDGE.inside.fw }], UPLINKS).map(function (l) { return [esc(hostOf(l.a)) + " to " + esc(hostOf(l.b)), '<span class="mono">' + l.cidr + "</span>", '<span class="mono">' + l.ia + "</span>", '<span class="mono">' + l.ib + "</span>"]; }));
  const ids = ["edge", "fwedge", "core1", "core2", "dist", "fwprod", "dc1", "dc2", "dcinfra", "ontxw", "cmhc"];
  const devs = table("The devices in the MDF", [{ t: "Device" }, { t: "Model" }, { t: "Name" }, { t: "What it does" }],
    ids.map(function (id) { const x = sim.d[id]; return ['<a href="#/device/' + id + '">' + esc(x.label) + "</a>", esc(x.model || x.sub || ""), '<span class="mono">' + esc(hostOf(id)) + "</span>", esc(ROLE[id] || "")]; }));
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; Building 2', "Building 2", "<b>" + esc(R.name) + "</b> and Kedalion&rsquo;s data centre in the MDF. Contact: " + whoRole(R.contact) + ".") +
    '<div class="readonly"><p><b>Read-only.</b> The network as the department runs it. Open any device for its own command line: every show command works; nothing can be changed.</p></div>' +
    '<div class="kpis">' + kpi("VLANs", "17", "plus a parking VLAN and an unused native one") + kpi("Computers", "1,200", "Tidewall EDR on every one") + kpi("Cameras", "213", "on 8 recorders: 90 days on the floor, 30 outside") +
      kpi("Closets", "12", closets().switches.length + " switches, each on its own fibre run", "#closets") + kpi("Lines in", "2", "Crosswater Fiber and Halloway Cable, on BGP") + "</div>" +
    section("diagram", "The network, from the lines in to the core", "The logical diagram: what connects to what. Drawn from the network itself, so it&rsquo;s never out of date.", diagram(sim), ["docs", "topo", "appliances"]) +
    section("two", "Two separate networks", "", '<p class="prose1">Rivermark&rsquo;s production floor (VLANs 30 and 31) never reaches the core switches: the distribution switch hands those two VLANs straight to the production firewall, which is their gateway. Every conversation between the office and the floor crosses that firewall, where the production floor sits at a higher security level (100) than the office side (50): the office can&rsquo;t start a conversation in. The cores&rsquo; trunks don&rsquo;t carry 30 or 31 at all.</p>', ["segment", "infraSec", "defense"]) +
    section("gw", "Gateways that survive a switch", "", '<p class="prose1">Every office and security VLAN&rsquo;s gateway is the .1 address, shared by the two core switches with standby (an FHRP): core 1 answers for the even-numbered VLANs and core 2 for the odd ones, each the backup for the other half. Spanning tree&rsquo;s root follows the same split, so each VLAN&rsquo;s traffic takes the shortest path to its active gateway. The two cores are joined by two links bundled with LACP (Port-channel 1).</p>', ["routing", "switching", "resilience"]) +
    section("way-out", "The way out", "", '<p class="prose1">Each core has a static default route to the edge firewall and learns the data centre&rsquo;s networks by OSPF (area 0) from the two data-centre switches. The edge firewall sends everything outward to the edge router, which translates every inside address onto Kedalion&rsquo;s own public block (' + EDGE.block.net + '/24, a documentation range) and announces that block to both providers by BGP: Crosswater Fiber is preferred (weight ' + EDGE.weight + "), Halloway Cable takes over if it fails. Time comes from kd-infra-01 (" + SERVICES.ntp + "), which takes it from the internet&rsquo;s public pool.</p>" +
      '<p class="prose1">Each core also has a single-mode fibre run to Building 1&rsquo;s core switch of the same number, routed and in OSPF: Building 1&rsquo;s networks are learned over those runs, and Building 1 learns its default route from here. Every Building 1 address goes out through this edge, translated the same way.</p><p class="cta"><a href="#/building/1">Go to Building 1</a></p>', ["routing", "services", "ipv4"]) +
    section("closets", "The closets", "Twelve IDFs, each switch on its own fibre run back to the distribution switch: a three-tier design (core, distribution, access).", closetTable(sim), ["topo", "switching", "life"]) +
    section("floor", "The production floor", "", floor(sim), ["segment", "archSec", "defense"]) +
    section("vlans", "VLANs", "", vlans, ["switching", "segment", "ipv4"]) +
    section("dc", "The data centre", "Kedalion&rsquo;s IaaS: each tenant&rsquo;s virtual servers on a network of its own.", dc, ["archSec", "appliances"]) +
    section("links", "Routed links", "", routed, ["routing", "ipv4"]) +
    section("devices", "Devices", "", devs, ["docs", "appliances"]) +
    section("cables", "Cables", "The cable map: both ends of every run in the MDF.", cables, ["docs", "media"]);
}
