/* Building 1: Harrowgate Aerial Systems and Prairie Point Systems, each behind its own firewall; Kedalion's own networks on the building's
   cores; two fibre runs to Building 2 and the satellite line as the backup way out (slice 3, 29 December 2026) */
import { VLANS1, TENANTS1, UPLINKS, LINKS1, HOSTS1, MGMT1, DIST1, SAT, B1_IDS, tenantVlans } from "../kd/b1net.js";
import { SPARE_VLANS, viewSession } from "../kd/b2net.js";
import { idfs1, closets1 } from "../kd/b1idf.js";
import { BUSINESSES } from "../kd/data.js";
import { esc, n, pill, section, head, table, kpi, whoRole } from "./ui.js";

/* what each device is, in the words the pane uses */
export const ROLE1 = {
  b1core1: "Building 1's core switch 1: the gateway for Kedalion's even-numbered VLANs here (standby active), the backup for the odd ones; one of the two fibre runs to Building 2",
  b1core2: "Building 1's core switch 2: the gateway for Kedalion's odd-numbered VLANs here, the backup for the even ones; the other fibre run to Building 2",
  b1dist: "Building 1's distribution switch, mostly fibre: layer 2 only; a trunk to each core, to each tenant's two switches and to each of the twelve closets' 34 switches, and the wireless controller on a copper port",
  hasw1: "Harrowgate's switch 1: the gateway for Harrowgate's even-numbered VLANs, behind its firewall", hasw2: "Harrowgate's switch 2: the gateway for Harrowgate's odd-numbered VLANs",
  ppsw1: "Prairie Point's switch 1: the gateway for Prairie Point's even-numbered VLANs, behind its firewall", ppsw2: "Prairie Point's switch 2: the gateway for Prairie Point's odd-numbered VLANs",
  fwhas: "Harrowgate's firewall: the building's cores outside it (security level 0), Harrowgate's two switches inside (100); nothing reaches Harrowgate's half without crossing it",
  fwpps: "Prairie Point's firewall: the building's cores outside it (0), Prairie Point's two switches inside (100)",
  fwsat: "The satellite line's firewall: the cores inside it, the satellite edge router outside; only that router's time and logs may start a conversation inward",
  satedge: "The satellite line's edge router: every Building 1 address translated onto the one address Corvus Orbital hands out (PAT)",
  corvus: "Corvus Orbital's satellite router, in bypass mode: the kit's coax in, Ethernet out to the satellite edge router",
  satkit: "Corvus Orbital's satellite kit (OT-450), on the roof of Prairie Point's half: a flat-panel antenna, its cable down to the router in the MDF"
};
/* commands worth trying on each device, with what each shows (every one is checked to answer on the device it's listed for) */
const B1CORE = [["show ip ospf neighbor", "who it swaps routes with: Building 2's core over the fibre, the other core, both tenants' firewalls"],
  ["show ip route", "its routes: the default learned by OSPF from Building 2, each tenant's networks through its firewall"],
  ["show running-config | include ip route", "the floating static default: to the satellite firewall at distance 250, in the routing table only when OSPF's default is gone"],
  ["show standby brief", "which core answers for each of Kedalion's VLANs here"], ["show interfaces gi0/26", "the fibre run to Building 2: a 1000BASE-LX module on single-mode fibre"],
  ["show interfaces status", "every port, the two fibre slots' modules among them"], ["show etherchannel summary", "the two links bundled between the cores"], ["ping 8.8.8.8", "the internet, through Building 2's edge"]];
const TSW = function (t) { const T = TENANTS1[t], v = tenantVlans(t).find(function (q) { return q.l2; }); return [
  ["show ip route", "its routes: its own VLANs connected, everything else through its firewall (the default by OSPF)"], ["show standby brief", T.name.split(" ")[0] + "'s gateways, shared with its other switch"],
  ["show vlan brief", "its 18 VLANs (and the parking ones)"], ["show ip ospf neighbor", "its firewall and its other switch, both FULL"],
  ["show ip interface brief", "an address on every VLAN with a gateway" + (v ? "; none on the test bays and the burn-in room, kept apart on purpose" : "")], ["show interfaces trunk", "its trunks: the other switch and the distribution switch"]]; };
const TFW = function (t) { const T = TENANTS1[t], o = TENANTS1[t === "harrowgate" ? "prairiepoint" : "harrowgate"], desk = "10.10." + (T.block.net.split(".")[2] * 1 + 1) + ".25";
  return [["show nameif", "outside and outside2 at 0 (the building's cores), inside and inside2 at 100 (its own switches)"], ["show access-list", "OUTSIDE-IN and INSIDE-OUT: what may come in, what may go out, and how often each rule has matched"],
    ["packet-tracer input inside tcp " + desk + " 50000 10.20." + T.dc + ".20 443", "one of its desks reaching its own virtual servers in the data centre: allowed"],
    ["packet-tracer input inside tcp " + desk + " 50000 10.20." + o.dc + ".20 443", "the same desk trying the other tenant's virtual servers: dropped and logged"],
    ["packet-tracer input inside tcp " + desk + " 50000 10.10." + (o.block.net.split(".")[2] * 1 + 1) + ".15 445", "the same desk trying the other half of the building: dropped and logged"],
    ["packet-tracer input inside tcp " + desk + " 50000 10.20.60.20 445", "the same desk trying a Rivermark computer in Building 2: dropped and logged, as is anything else inside the site"],
    ["packet-tracer input inside udp " + desk + " 50000 10.20.110.11 53", "the same desk asking Kedalion's DNS server: allowed (one of the shared services)"],
    ["packet-tracer input outside tcp 10.20.110.40 40000 10.10." + T.mgmt + ".2 22", "Strongroom PAM signing in to its switch 1 over SSH: allowed"],
    ["packet-tracer input outside tcp 10.20.62.15 40000 10.10." + T.mgmt + ".2 22", "an IT desk trying the same without PAM: dropped"],
    ["show route", "its routes, all by OSPF: its own networks inside, everything else outside"], ["show ospf neighbor", "the two cores outside, its two switches inside"]]; };
export const SUGGEST1 = {
  b1core1: B1CORE, b1core2: B1CORE,
  b1dist: [["show interfaces trunk", "its trunks: the 34 closet switches' runs (each only that closet's VLANs), the four tenant switches (each tenant's own), the two cores (Kedalion's) and the wireless controller"], ["show interfaces status", "every slot: Te0/1 to 34 the closets' runs, Te0/43 to 48 the MDF's, the rest parked and shut"],
    ["show vlan brief", "all 45 VLANs: it carries both halves', and routes none"], ["show spanning-tree vlan 97", "a Harrowgate VLAN: its root is Harrowgate's switch 2, which leads the odd-numbered VLANs (never a core)"], ["show lldp neighbors", "what's at the other end of each cable: the 34 closet switches, the four tenant switches, the two cores and the wireless controller"]],
  hasw1: TSW("harrowgate"), hasw2: TSW("harrowgate"), ppsw1: TSW("prairiepoint"), ppsw2: TSW("prairiepoint"), fwhas: TFW("harrowgate"), fwpps: TFW("prairiepoint"),
  fwsat: [["show nameif", "inside and inside2 at 100 (the cores), outside at 0 (the satellite edge router)"], ["show route", "everything outward to the satellite edge router; Kedalion's addresses back through the cores"],
    ["show access-list", "OUTSIDE-IN: only the edge router's time and logs may start inward"], ["show ntp associations", "its clock, from kd-infra-01 by way of Building 2"]],
  satedge: [["show ip interface brief", "its outside port on the satellite line's shared address (100.79.208.14), its inside to the firewall"], ["show ip route", "the default to Corvus Orbital's gateway (100.64.0.1), Kedalion's addresses back inside"],
    ["show access-lists", "access list 1: the addresses translated, Building 1's own"], ["show ip nat translations", "nothing while the fibre runs are up: the building only uses this line if both are down"],
    ["show running-config | include nat", "the translation onto the outside port's one address (overload: PAT)"], ["ping 8.8.8.8", "the internet, over the satellite"]]
};
export const TAGS1 = { b1core1: ["routing", "switching", "resilience"], b1core2: ["routing", "switching", "resilience"], b1dist: ["switching", "segment"], hasw1: ["routing", "segment"], hasw2: ["routing", "segment"],
  ppsw1: ["routing", "segment"], ppsw2: ["routing", "segment"], fwhas: ["appliances", "segment", "archSec"], fwpps: ["appliances", "segment", "archSec"], fwsat: ["appliances", "defense"], satedge: ["routing", "appliances", "ipv4"],
  corvus: ["media", "appliances"], satkit: ["media", "install"] };
export const LINES1 = {
  corvus: "Corvus Orbital's own router, in the MDF: the satellite kit's coax in (DISH), Ethernet out (LAN 1) to the satellite edge router's Gi0/0. It runs in bypass mode, so it passes the line straight through: the edge router holds the address the service hands out. The provider manages it; it has no command line for the department.",
  satkit: "Corvus Orbital's satellite kit, an OT-450, on the roof of Prairie Point's half: a flat-panel antenna that finds the satellites itself, on a pedestal bolted to the roof. Its one cable runs down a riser to the router in the MDF. The provider manages it."
};

const OWN = { kedalion: "Kedalion", harrowgate: "Harrowgate", prairiepoint: "Prairie Point" };
const BOX = {   /* the drawing's layout: x, y, width, the name in the box; every box 64 high, wide enough for its labels with Easier reading on */
  core1: [40, 10, 280, "B2 core switch 1"], core2: [680, 10, 280, "B2 core switch 2"],
  satkit: [368, 84, 264, "Satellite kit (roof)"], corvus: [368, 168, 264, "Satellite router"], satedge: [368, 252, 264, "Satellite edge router"], fwsat: [368, 336, 264, "Satellite firewall"],
  b1core1: [40, 440, 280, "Core switch 1"], b1core2: [680, 440, 280, "Core switch 2"],
  fwhas: [40, 560, 280, "Harrowgate's firewall"], b1dist: [368, 560, 264, "Distribution switch"], fwpps: [680, 560, 280, "Prairie Point's firewall"],
  hasw1: [10, 680, 220, "Harrowgate sw 1"], hasw2: [240, 680, 220, "Harrowgate sw 2"], ppsw1: [540, 680, 220, "Prairie Point sw 1"], ppsw2: [770, 680, 220, "Prairie Point sw 2"]
};
const LK = function (a, b) { return LINKS1.find(function (l) { return (l.a === a && l.b === b) || (l.a === b && l.b === a); }); };
const ADDR = { core1: "10.20.10.2", core2: "10.20.10.3", satedge: SAT.cust, fwsat: LK("fwsat", "b1core1").ia, b1core1: MGMT1.b1core1, b1core2: MGMT1.b1core2, b1dist: MGMT1.b1dist,
  fwhas: LK("b1core1", "fwhas").ib, fwpps: LK("b1core1", "fwpps").ib, hasw1: MGMT1.hasw1, hasw2: MGMT1.hasw2, ppsw1: MGMT1.ppsw1, ppsw2: MGMT1.ppsw2 };

/* where a line between two boxes meets each box's edge: the line between their centres, cut at each box */
function clip(b, from, to) {
  const cx = b[0] + b[2] / 2, cy = b[1] + 32, dx = to[0] - from[0], dy = to[1] - from[1];
  const tx = dx ? (b[2] / 2) / Math.abs(dx) : Infinity, ty = dy ? 32 / Math.abs(dy) : Infinity, t = Math.min(tx, ty);
  return [cx + dx * t, cy + dy * t];
}
function diagram(sim) {
  const W = 1000, H = 880, mid = function (id) { const b = BOX[id]; return [b[0] + b[2] / 2, b[1] + 32]; };
  const pairs = {};
  sim.net.cables.forEach(function (c) { const a = c.a.dev, b = c.b.dev; if (!BOX[a] || !BOX[b]) return; const k = [a, b].sort().join("|"); (pairs[k] = pairs[k] || []).push(c); });
  let lines = "";
  Object.keys(pairs).forEach(function (k) {
    const list = pairs[k];
    list.forEach(function (c, i) {
      const A = mid(c.a.dev), B = mid(c.b.dev), p = clip(BOX[c.a.dev], A, B), q = clip(BOX[c.b.dev], B, A), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, o = (i - (list.length - 1) / 2) * 9;
      const ox = -dy / L * o, oy = dx / L * o;
      lines += '<line class="' + (c.kind === "fibre" ? "fib" : "cu") + '" x1="' + (p[0] + ox).toFixed(1) + '" y1="' + (p[1] + oy).toFixed(1) + '" x2="' + (q[0] + ox).toFixed(1) + '" y2="' + (q[1] + oy).toFixed(1) + '"/>';
    });
  });
  let g = "";
  Object.keys(BOX).forEach(function (id) {
    const x = sim.d[id], b = BOX[id], host = x.sw && x.sw.hostname ? x.sw.hostname : x.label, model = x.model || x.sub;
    const sub = x.kind === "ont" ? "bypass mode" : x.kind === "dish" ? model : b[2] < 240 ? ADDR[id] : model + " \u00b7 " + ADDR[id];
    g += '<a href="#/device/' + id + '" class="dev' + (x.fw ? " fw" : "") + '" aria-label="' + esc(x.label + ", " + model + (x.sw ? ", " + host : "") + ": open its page") + '"><rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="64" rx="6"/>' +
      '<text x="' + (b[0] + 12) + '" y="' + (b[1] + 26) + '" class="t1">' + esc(b[3]) + '</text><text x="' + (b[0] + 12) + '" y="' + (b[1] + 50) + '" class="t2">' + esc(sub) + "</text></a>";
  });
  /* the fibre runs' labels, beside their lines, between the two buildings */
  const two = function (x, i, a) { return '<text x="' + x + '" y="240" text-anchor="' + a + '" class="t2">' + UPLINKS[i].length + ' m</text><text x="' + x + '" y="262" text-anchor="' + a + '" class="t2">' + esc(UPLINKS[i].duct.replace(/^the /, "")) + "</text>"; };
  /* the twelve closets under the distribution switch in two groups, each tenant's half; each group's fibre runs (one per switch) drawn
     as one line, down the gap between the tenants' switches, with their number beside it, from the network's own cables */
  [["harrowgate", 130, 490, 470, "Harrowgate's closets", "IDF-01 to IDF-06", 462, "end"], ["prairiepoint", 520, 510, 530, "Prairie Point's closets", "IDF-07 to IDF-12", 538, "start"]].forEach(function (q) {
    const k = sim.net.cables.filter(function (c) { return c.b.dev === "b1dist" && sim.d[c.a.dev].closet && sim.d[c.a.dev].closet.t === q[0]; }).length;
    g += '<line class="fib" x1="' + q[2] + '" y1="624" x2="' + q[3] + '" y2="800"/><text x="' + q[6] + '" y="778" text-anchor="' + q[7] + '" class="t2">' + k + " runs</text>" +
      '<a href="#closets-' + q[0] + '" class="dev" aria-label="' + esc(q[4] + ", " + q[5] + ", " + k + " switches: go to the list") + '"><rect x="' + q[1] + '" y="800" width="350" height="64" rx="6"/><text x="' + (q[1] + 12) + '" y="826" class="t1">' + esc(q[4]) + '</text><text x="' + (q[1] + 12) + '" y="850" class="t2">' + esc(q[5] + " \u00b7 " + k + " switches") + "</text></a>";
  });
  g += two(196, 0, "start") + two(804, 1, "end") +
    '<text x="500" y="456" text-anchor="middle" class="t2 po">Port-channel 1</text><text x="500" y="500" text-anchor="middle" class="t2 po">(LACP)</text>';
  return '<figure class="netfig"><div class="netwrap" tabindex="0" role="region" aria-label="Building 1&rsquo;s network diagram: on a narrow screen it scrolls sideways"><svg class="net" viewBox="0 0 ' + W + " " + H + '" role="group" aria-labelledby="net1-t"><title id="net1-t">Building 1&rsquo;s logical diagram: Building 2&rsquo;s two core switches at the top, the satellite line down the middle, Building 1&rsquo;s cores, its distribution switch, both tenants&rsquo; firewalls and switches, and the twelve closets in two groups</title>' +
    lines + g + "</svg></div>" +
    '<figcaption><b>How to read it:</b> each box is a device: open one for its page and its own command line. <span class="key cu">Solid blue lines</span> are copper (the roof&rsquo;s cable to the satellite router is coax); <span class="key fib">dashed yellow lines</span> are fibre: multimode in the MDF, single-mode to Building 2. Firewalls have a purple edge. The two boxes at the top are Building 2&rsquo;s cores, where the fibre runs end; the two at the bottom are the twelve closets (IDFs), each closet switch on its own fibre run: the closets&rsquo; tables list every one. Every cable in the MDF is in the cable table.</figcaption></figure>';
}

/* the twelve closets, a table for each tenant's half: what each serves and what's plugged in */
function closetTables(sim) {
  const sum = closets1(), cnt = function (c, f) { return [].concat.apply([], c.switches.map(function (x) { return Object.keys(x.ports).map(function (k) { return x.ports[k]; }); })).filter(f).length; };
  const half = function (t) {
    const T = TENANTS1[t], rows = idfs1().filter(function (c) { return c.t === t; }).map(function (c) {
      const old = c.switches.filter(function (x) { return x.model === "MSW-1100"; }).length, nn = String(c.n).padStart(2, "0");
      return ['<a href="#/building/1/idf/' + nn + '">' + esc(c.name) + "</a>", esc(c.serves), c.switches.length + (old ? " " + pill("bad", old + " out of support") : ""),
        n(cnt(c, function (p) { return p.kind === "pc" || p.kind === "mes"; })), n(cnt(c, function (p) { return !!p.phone; })), n(cnt(c, function (p) { return /dome|ptz|bullet|turret/.test(p.kind); })), n(cnt(c, function (p) { return p.kind === "ap"; }))];
    });
    return '<div id="closets-' + t + '">' + table(OWN[t] + "'s closets", [{ t: "Closet" }, { t: "Serves" }, { t: "Switches" }, { t: "Desks", num: true }, { t: "Desk phones", num: true }, { t: "Cameras", num: true }, { t: "Access points", num: true }], rows) + "</div>";
  };
  return '<p class="prose1">Twelve closets (IDFs) serve the building: IDF-01 to IDF-06 in Harrowgate&rsquo;s half, IDF-07 to IDF-12 in Prairie Point&rsquo;s. Their ' + sum.switches.length + " switches are Kedalion&rsquo;s, each on its own fibre run to the distribution switch (Te0/1 to " + sum.switches.length + "), " +
    "and carry both Kedalion&rsquo;s networks (management, cameras, doors, phones) and the tenant&rsquo;s (its desks, its own gear). A tenant&rsquo;s VLANs go on from the distribution switch to its own two switches, behind its firewall; Kedalion&rsquo;s to the cores.</p>" +
    half("harrowgate") + half("prairiepoint") +
    '<p class="prose1">In all: ' + n(sum.pcs) + " tenant desks wired, " + sum.itDesks + " Kedalion IT desks, " + sum.phones + " desk phones, " + sum.aps + " access points, " + sum.doors + " doors, " + sum.printers + " printers and " + sum.cameras + " cameras on six recorders. " +
    "Switch 1 in IDF-01 to IDF-06, the last six MSW-1100s here, are out of support: no power over their ports, no port security, BPDU guard or DHCP snooping. The other 28 are MSW-2900Ps, with all three on every port in use. The access points tunnel to the wireless controller (AC-5200, KD-B1-WLC) on the distribution switch&rsquo;s Gi0/1, so the wireless networks never cross a closet&rsquo;s trunk.</p>";
}
/* a tenant's firewall rules, as it holds them */
function rules(sim, fw) {
  const V = viewSession(sim, fw), acl = V.run("show running-config access-list").out.concat(V.run("show running-config access-group").out).filter(function (l) { return l.trim(); });
  return '<pre class="cfg mono" tabindex="0" aria-label="' + esc(HOSTS1[fw]) + '&rsquo;s access lists">' + esc(acl.join("\n")) + "</pre>";
}
function tenants(sim) {
  const T = TENANTS1, H = T.harrowgate, P = T.prairiepoint;
  return '<p class="prose1">Building 1 is split in two. Harrowgate Aerial Systems builds and test-flies drones under defence contracts in one half; Prairie Point Systems builds AI servers in the other. Each half&rsquo;s networks are routed by its own two switches, behind its own firewall: ' +
    "the building&rsquo;s cores are outside each firewall (security level 0) and the half&rsquo;s own switches inside it (100). So no conversation between the halves, or in from anywhere else, reaches a half without crossing its firewall, and Kedalion&rsquo;s own networks here never share a gateway with either.</p>" +
    '<p class="prose1">Each firewall lets in only two things, both to its own switches&rsquo; management network: Strongroom PAM&rsquo;s SSH (<span class="mono">10.20.110.40</span>), so every sign-in is recorded, and Soundings NMS&rsquo;s pings (<span class="mono">10.20.110.30</span>). Everything else from outside is dropped and logged. ' +
    "Out from the inside, a half may reach its own virtual servers in the data centre (" + esc(H.name.split(" ")[0]) + "&rsquo;s on VLAN " + H.dc + ", " + esc(P.name.split(" ").slice(0, 2).join(" ")) + "&rsquo;s on VLAN " + P.dc + ") and the shared services every tenant uses (Kedalion&rsquo;s DNS, DHCP through its switches&rsquo; relay, and time), from its own addresses only (anything else is spoofed). Nothing else inside the site: not the other half, not another tenant&rsquo;s servers, not Building 2&rsquo;s networks, not Kedalion&rsquo;s own. Then the internet.</p>" +
    '<p class="prose1">Harrowgate&rsquo;s contracts bring controlled unclassified information (CUI): its contract drawings and test reports live on VLAN 100, its enclave, under NIST SP 800-171, printed only on VLAN 113&rsquo;s printers. Prairie Point&rsquo;s test bays (VLANs 134 to 137) and burn-in room (139) are layer 2 only: no gateway at all, so a server under test can&rsquo;t reach anything outside its bay; its own imaging servers (VLAN 140) load each one&rsquo;s operating system.</p>' +
    '<h3 class="h3">Harrowgate&rsquo;s firewall, as it holds its rules</h3>' + rules(sim, "fwhas") +
    '<h3 class="h3">Prairie Point&rsquo;s firewall, as it holds its rules</h3>' + rules(sim, "fwpps") +
    '<p class="small">To try a made-up packet against these rules, open a firewall&rsquo;s command line: its suggestions include <span class="mono">packet-tracer</span>.</p><ul class="plain lines"><li><span>Harrowgate:</span> <a href="#/device/fwhas">Open Harrowgate&rsquo;s firewall</a></li><li><span>Prairie Point:</span> <a href="#/device/fwpps">Open Prairie Point&rsquo;s firewall</a></li></ul>';
}

export function render(sim) {
  const H = BUSINESSES.find(function (b) { return b.id === "harrowgate"; }), P = BUSINESSES.find(function (b) { return b.id === "prairiepoint"; });
  const hostOf = function (id) { const x = sim.d[id]; return x.sw && x.sw.hostname ? x.sw.hostname : x.label; };
  const gwOf = function (v) {
    if (v.l2) return "None: layer 2 only, kept apart";
    if (v.owner === "kedalion") return "10.10." + v.id + ".1 (shared; core " + (v.id % 2 === 0 ? 1 : 2) + " active)";
    return "10.10." + v.id + ".1 (shared; " + OWN[v.owner] + "'s switch " + (v.id % 2 === 0 ? 1 : 2) + " active)";
  };
  const own = function (v) { return v.owner === "kedalion" ? pill("info", "Kedalion") : v.owner === "harrowgate" ? pill("ok", "Harrowgate") : pill("warn", "Prairie Point"); };
  const vlanRows = VLANS1.map(function (v) { return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", '<span class="mono">10.10.' + v.id + ".0/24</span>", '<span class="mono">' + esc(gwOf(v)) + "</span>", own(v), esc(v.what)]; })
    .concat(SPARE_VLANS.map(function (v) { return ['<span class="mono">' + v.id + "</span>", '<span class="mono">' + esc(v.name) + "</span>", "&mdash;", "&mdash;", pill("off", "Carries nothing"), esc(v.what)]; }));
  const vlans = table("Building 1's 45 VLANs: the number is the subnet's third octet", [{ t: "VLAN", num: true }, { t: "Name" }, { t: "Subnet" }, { t: "Gateway" }, { t: "Whose" }, { t: "What's on it" }], vlanRows);
  const routed = table("Routed links: each a /30, the two runs between the buildings first", [{ t: "Link" }, { t: "Network" }, { t: "First end" }, { t: "Second end" }],
    UPLINKS.concat(LINKS1).map(function (l) { return [esc(hostOf(l.a)) + " to " + esc(hostOf(l.b)), '<span class="mono">' + l.cidr + "</span>", '<span class="mono">' + l.ia + "</span>", '<span class="mono">' + l.ib + "</span>"]; }));
  const devs = table("The devices in Building 1's MDF and on its roof", [{ t: "Device" }, { t: "Model" }, { t: "Name" }, { t: "What it does" }],
    B1_IDS.map(function (id) { const x = sim.d[id]; return ['<a href="#/device/' + id + '">' + esc(x.label) + "</a>", esc(x.model || x.sub || ""), x.sw ? '<span class="mono">' + esc(hostOf(id)) + "</span>" : "&mdash;", esc(ROLE1[id] || "")]; }));
  const portName = function (p) { return /^\d+$/.test(p) ? "Gi0/" + p : /^SFP(\d)$/.test(p) ? "Gi0/" + (24 + +p.slice(3)) + " (fibre)" : p; };
  const mine = function (c) { return (B1_IDS.indexOf(c.a.dev) >= 0 || B1_IDS.indexOf(c.b.dev) >= 0) && !sim.d[c.a.dev].closet && !sim.d[c.b.dev].closet; };   /* the closets' runs are on their own pages */
  const what = function (c) { return c.kind === "fibre" ? (c.fiber === "SMF" ? "Single-mode fibre (OS2), " + c.length + " m, " + c.duct : "Multimode fibre (OM3)") : c.kind === "coax" ? "Coax, " + c.length + " m, down the riser" : "Copper (Cat 6)"; };
  const cables = table("Every cable in Building 1's MDF, its roof and to Building 2", [{ t: "From" }, { t: "Port" }, { t: "To" }, { t: "Port" }, { t: "Cable" }],
    sim.net.cables.filter(mine).map(function (c) { return ['<a href="#/device/' + c.a.dev + '">' + esc(hostOf(c.a.dev)) + "</a>", '<span class="mono">' + esc(portName(c.a.port)) + "</span>", '<a href="#/device/' + c.b.dev + '">' + esc(hostOf(c.b.dev)) + "</a>", '<span class="mono">' + esc(portName(c.b.port)) + "</span>", esc(what(c))]; }));
  const k = function (o) { return VLANS1.filter(function (v) { return v.owner === o; }).length; };
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; Building 1', "Building 1", "<b>" + esc(H.name) + "</b>: " + whoRole(H.contact) + ". <b>" + esc(P.name) + "</b>: " + whoRole(P.contact) + ".") +
    '<div class="readonly"><p><b>Read-only.</b> The building&rsquo;s MDF as the department runs it. Open any device for its own command line: every show command works; nothing can be changed.</p></div>' +
    '<div class="kpis">' + kpi("VLANs", "45", k("kedalion") + " Kedalion&rsquo;s, " + k("harrowgate") + " Harrowgate&rsquo;s, " + k("prairiepoint") + " Prairie Point&rsquo;s") + kpi("Tenants", "2", "each behind its own firewall", "#tenants") +
      kpi("To Building 2", "2", "single-mode fibre runs, by different ducts", "#way-out") + kpi("Backup line", "1", esc(SAT.name) + "&rsquo;s satellite, behind a shared address", "#satellite") + "</div>" +
    section("diagram", "The network, from Building 2 to the tenants", "The logical diagram: what connects to what. Drawn from the network itself, so it&rsquo;s never out of date.", diagram(sim), ["docs", "topo", "appliances"]) +
    section("tenants", "Two tenants, kept apart", "", tenants(sim), ["segment", "archSec", "infraSec", "compliance"]) +
    section("gw", "Gateways that survive a switch", "", '<p class="prose1">Each VLAN with a gateway has it on the .1 address, shared by two switches with standby (an FHRP): Kedalion&rsquo;s nine on the building&rsquo;s two cores, each tenant&rsquo;s on its own two switches. In each pair, switch 1 answers for the even-numbered VLANs and switch 2 for the odd ones, each the backup for the other half, and each is spanning tree&rsquo;s root for the VLANs it leads, so traffic doesn&rsquo;t cross the pair&rsquo;s bundle for nothing. ' +
      "The distribution switch carries every VLAN in the building on its trunks and routes none: Kedalion&rsquo;s only to the cores, each tenant&rsquo;s only to that tenant&rsquo;s switches.</p>", ["switching", "resilience"]) +
    section("way-out", "Two ways to Building 2", "", '<p class="prose1">Each core has a single-mode fibre run (OS2) to the Building 2 core of the same number, in different ducts (' + UPLINKS[0].duct + ", " + UPLINKS[0].length + " m; " + UPLINKS[1].duct + ", " + UPLINKS[1].length + " m), with a 1000BASE-LX module at each end: 1310 nm, good for 10 km, where the MDF&rsquo;s multimode SX modules would reach only 550 m. " +
      "Each run is a routed /30 in OSPF&rsquo;s area 0, the same area as Building 2, so the cores learn the data centre and the default route to Building 2&rsquo;s internet edge by OSPF, and Building 2 learns every Building 1 network the same way. With one run cut, traffic takes the other core&rsquo;s run; the tenants&rsquo; firewalls talk OSPF too, so each half&rsquo;s networks are learned through its own firewall.</p>", ["routing", "media", "connectors", "resilience"]) +
    section("satellite", "The backup line: satellite, behind a shared address", "", '<p class="prose1">If both fibre runs go down, OSPF&rsquo;s default route goes with them, and each core falls back on a <b>floating static route</b>: a default to the satellite firewall with an administrative distance of 250, worse than OSPF&rsquo;s 110, so it sits unused until it&rsquo;s the only way out. ' +
      "The satellite edge router then translates every Building 1 address onto its one outside address and sends it to " + esc(SAT.name) + ".</p>" +
      '<p class="prose1">That outside address is <span class="mono">' + esc(SAT.cust) + "</span>: not a public address, but one from <span class=\"mono\">100.64.0.0/10</span>, the shared range set aside for providers (RFC 6598). " + esc(SAT.name) + " translates it again (carrier-grade NAT) onto a public address shared with other customers. " +
      "Going out works; nothing outside can start a conversation in. So on the satellite, a VPN in from someone working at home, a camera viewed from outside, or anything else that must be reached from outside doesn&rsquo;t work: the line is a backup for getting out, not a way in.</p>", ["routing", "ipv4", "resilience", "dr"]) +
    section("vlans", "VLANs", "", vlans, ["switching", "segment", "ipv4"]) +
    section("links", "Routed links", "", routed, ["routing", "ipv4"]) +
    section("devices", "Devices", "", devs, ["docs", "appliances"]) +
    section("cables", "Cables", "The cable map: both ends of every run.", cables, ["docs", "media"]) +
    section("closets", "The closets", "", closetTables(sim), ["topo", "switching", "life", "segment"]);
}
