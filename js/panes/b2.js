/* Building 2: Rivermark Communications and Kedalion's data centre in the MDF, from the lines coming in down to the core switches */
import { VLANS, SPARE_VLANS, DC_VLANS, LINKS, HOSTS, MGMT, EDGE, INFRA, IDFS, SERVICES } from "../kd/b2net.js";
import { BUSINESSES } from "../kd/data.js";
import { esc, n, pill, section, head, table, kpi, whoRole } from "./ui.js";

/* what each device is, in the words the pane uses */
export const ROLE = {
  ontxw: "Crosswater Fiber's fibre terminal: the main line arrives here", cmhc: "Halloway Cable's modem, bridged: the second line arrives here",
  edge: "The internet edge: both lines, BGP to both providers, every inside address translated onto Kedalion's block",
  fwedge: "The edge firewall: the inside (security level 100) and the edge router outside it (0); only the edge router's time and logs may start a conversation inward",
  core1: "Core switch 1: the gateway for the even-numbered VLANs (standby active), the backup for the odd ones; spanning-tree root for its half",
  core2: "Core switch 2: the gateway for the odd-numbered VLANs, the backup for the even ones",
  dist: "The main distribution switch: layer 2 only; a trunk to each core, a trunk to each of the 12 IDFs, and the production VLANs handed straight to the production firewall",
  fwprod: "The production firewall: the production floor's gateway (VLANs 30 and 31) and its only way in or out",
  dc1: "Data-centre switch 1: the gateway for Kedalion's own servers and the even-numbered tenant networks", dc2: "Data-centre switch 2: the gateway for the odd-numbered tenant networks",
  dcinfra: "kd-infra-01: time (chrony) and logs (rsyslog) for every switch, router and firewall; its logs go on to Cairn SIEM"
};
const BOX = {   /* the drawing's layout: x, y, width, the name in the box; every box 64 high */
  ontxw: [150, 96, 280, "Fibre terminal"], cmhc: [570, 96, 280, "Cable modem (bridged)"], edge: [360, 190, 280, "Edge router"], fwedge: [360, 284, 280, "Edge firewall"],
  core1: [150, 392, 280, "Core switch 1"], core2: [570, 392, 280, "Core switch 2"], fwprod: [10, 520, 250, "Production firewall"], dist: [375, 520, 250, "Distribution switch"],
  dc1: [655, 520, 160, "DC switch 1"], dc2: [830, 520, 160, "DC switch 2"], dcinfra: [655, 640, 160, "kd-infra-01"]
};
const ADDR = { edge: EDGE.inside.ours, fwedge: EDGE.inside.fw, core1: MGMT.core1, core2: MGMT.core2, dist: MGMT.dist, fwprod: "10.20.255.10", dc1: MGMT.dc1, dc2: MGMT.dc2, dcinfra: INFRA.ip };
const KIND_WORD = { mswitch: "switch", brouter: "router", ont: "line terminal", server: "server" };
export function deviceWord(x) { return x.fw ? "firewall" : KIND_WORD[x.kind] || x.kind; }

function diagram(sim) {
  const W = 1000, H = 720, mid = function (id) { const b = BOX[id]; return [b[0] + b[2] / 2, b[1] + 32]; };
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
  /* what the slice leaves for later: the 12 IDFs under the distribution switch; the production floor under its firewall */
  g += '<line class="cu later-l" x1="500" y1="584" x2="500" y2="640"/><line class="cu later-l" x1="135" y1="584" x2="135" y2="640"/>' +
    '<g class="later"><rect x="290" y="640" width="350" height="64" rx="6"/><text x="465" y="666" text-anchor="middle" class="t1">IDF-01 to IDF-12</text><text x="465" y="690" text-anchor="middle" class="t2">a trunk to each: the next stage</text></g>' +
    '<g class="later"><rect x="10" y="640" width="250" height="64" rx="6"/><text x="135" y="666" text-anchor="middle" class="t1">Production floor</text><text x="135" y="690" text-anchor="middle" class="t2">VLANs 30 and 31: next</text></g>' +
    '<text x="500" y="408" text-anchor="middle" class="t2 po">Port-channel 1</text><text x="500" y="450" text-anchor="middle" class="t2 po">(LACP)</text>';
  return '<figure class="netfig"><div class="netwrap" tabindex="0" role="region" aria-label="Building 2&rsquo;s network diagram: on a narrow screen it scrolls sideways"><svg class="net" viewBox="0 0 ' + W + " " + H + '" role="group" aria-labelledby="net-t"><title id="net-t">Building 2&rsquo;s logical diagram, from the two lines in to the core and the data centre</title>' + lines + g + "</svg></div>" +
    '<figcaption><b>How to read it:</b> each box is a device: open one for its page and its own command line. <span class="key cu">Solid blue lines</span> are copper; <span class="key fib">dashed yellow lines</span> are fibre. Firewalls have a purple edge. The dashed grey boxes come in a later stage. Every cable is listed in the cable table below.</figcaption></figure>';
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
  const cables = table("Every cable in the MDF", [{ t: "From" }, { t: "Port" }, { t: "To" }, { t: "Port" }, { t: "Cable" }],
    sim.net.cables.map(function (c) { return ['<a href="#/device/' + c.a.dev + '">' + esc(hostOf(c.a.dev)) + "</a>", '<span class="mono">' + esc(portName(c.a.dev, c.a.port)) + "</span>", '<a href="#/device/' + c.b.dev + '">' + esc(hostOf(c.b.dev)) + "</a>", '<span class="mono">' + esc(portName(c.b.dev, c.b.port)) + "</span>", c.kind === "fibre" ? "Fibre (" + esc(c.jacket) + ")" : "Copper, Cat 6"]; }));
  const routed = table("Routed links: each a /30 from 10.20.255.0/24", [{ t: "Link" }, { t: "Network" }, { t: "First end" }, { t: "Second end" }],
    LINKS.concat([{ a: "edge", b: "fwedge", cidr: "10.20.255.32/30", ia: EDGE.inside.ours, ib: EDGE.inside.fw }]).map(function (l) { return [esc(hostOf(l.a)) + " to " + esc(hostOf(l.b)), '<span class="mono">' + l.cidr + "</span>", '<span class="mono">' + l.ia + "</span>", '<span class="mono">' + l.ib + "</span>"]; }));
  const ids = ["edge", "fwedge", "core1", "core2", "dist", "fwprod", "dc1", "dc2", "dcinfra", "ontxw", "cmhc"];
  const devs = table("The devices in the MDF", [{ t: "Device" }, { t: "Model" }, { t: "Name" }, { t: "What it does" }],
    ids.map(function (id) { const x = sim.d[id]; return ['<a href="#/device/' + id + '">' + esc(x.label) + "</a>", esc(x.model || x.sub || ""), '<span class="mono">' + esc(hostOf(id)) + "</span>", esc(ROLE[id] || "")]; }));
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; Building 2', "Building 2", "<b>" + esc(R.name) + "</b> and Kedalion&rsquo;s data centre in the MDF. Contact: " + whoRole(R.contact) + ".") +
    '<div class="readonly"><p><b>Read-only.</b> The network as the department runs it. Open any device for its own command line: every show command works; nothing can be changed.</p></div>' +
    '<div class="kpis">' + kpi("VLANs", "17", "plus a parking VLAN and an unused native one") + kpi("Computers", "1,200", "Tidewall EDR on every one") + kpi("Cameras", "213", "on 8 recorders: 90 days on the floor, 30 outside") +
      kpi("IDFs", "12", "one trunk each from the distribution switch") + kpi("Lines in", "2", "Crosswater Fiber and Halloway Cable, on BGP") + "</div>" +
    section("diagram", "The network, from the lines in to the core", "The logical diagram: what connects to what. Drawn from the network itself, so it&rsquo;s never out of date.", diagram(sim), ["docs", "topo", "appliances"]) +
    section("two", "Two separate networks", "", '<p class="prose1">Rivermark&rsquo;s production floor (VLANs 30 and 31) never reaches the core switches: the distribution switch hands those two VLANs straight to the production firewall, which is their gateway. Every conversation between the office and the floor crosses that firewall, where the production floor sits at a higher security level (100) than the office side (50): the office can&rsquo;t start a conversation in. The cores&rsquo; trunks don&rsquo;t carry 30 or 31 at all.</p>', ["segment", "infraSec", "defense"]) +
    section("gw", "Gateways that survive a switch", "", '<p class="prose1">Every office and security VLAN&rsquo;s gateway is the .1 address, shared by the two core switches with standby (an FHRP): core 1 answers for the even-numbered VLANs and core 2 for the odd ones, each the backup for the other half. Spanning tree&rsquo;s root follows the same split, so each VLAN&rsquo;s traffic takes the shortest path to its active gateway. The two cores are joined by two links bundled with LACP (Port-channel 1).</p>', ["routing", "switching", "resilience"]) +
    section("way-out", "The way out", "", '<p class="prose1">Each core has a static default route to the edge firewall and learns the data centre&rsquo;s networks by OSPF (area 0) from the two data-centre switches. The edge firewall sends everything outward to the edge router, which translates every inside address onto Kedalion&rsquo;s own public block (' + EDGE.block.net + '/24, a documentation range) and announces that block to both providers by BGP: Crosswater Fiber is preferred (weight ' + EDGE.weight + "), Halloway Cable takes over if it fails. Time comes from kd-infra-01 (" + SERVICES.ntp + "), which takes it from the internet&rsquo;s public pool.</p>", ["routing", "services", "ipv4"]) +
    section("vlans", "VLANs", "", vlans, ["switching", "segment", "ipv4"]) +
    section("dc", "The data centre", "Kedalion&rsquo;s IaaS: each tenant&rsquo;s virtual servers on a network of its own.", dc, ["archSec", "appliances"]) +
    section("links", "Routed links", "", routed, ["routing", "ipv4"]) +
    section("devices", "Devices", "", devs, ["docs", "appliances"]) +
    section("cables", "Cables", "The cable map: both ends of every run in the MDF.", cables, ["docs", "media"]);
}
