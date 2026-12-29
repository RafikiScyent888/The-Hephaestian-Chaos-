/* one device: what it is, its own read-only command line, its running configuration and its 3D model */
import { viewSession, viewLinux } from "../kd/b2net.js";
import { closets, OLD, MODELS, DIST_COPPER, WIRELESS } from "../kd/b2idf.js";
import { closets1 } from "../kd/b1idf.js";
import { ROLE, deviceWord } from "./b2.js";
import { ROLE1, SUGGEST1, TAGS1, LINES1 } from "./b1.js";
import { portsTable, closetHref } from "./idf.js";
import { esc, section, head, pill } from "./ui.js";

/* commands worth trying on each device, with what each shows (every one is checked to answer on the device it's listed for) */
const CORE = [["show standby brief", "which core answers for each VLAN's gateway (Active) and which waits (Standby)"], ["show ip route", "where it sends traffic: connected networks, OSPF's routes to the data centre, the static default"],
  ["show ip ospf neighbor", "the routers it's swapping routes with, and whether each is FULL"], ["show etherchannel summary", "the two links bundled between the cores (Port-channel 1)"],
  ["show spanning-tree vlan 10", "spanning tree for one VLAN: who the root is, and each port's role"], ["show interfaces trunk", "the trunks and the VLANs each carries"],
  ["show vlan brief", "every VLAN on this switch and its access ports"], ["show interfaces status", "every port: connected or not, its VLAN, speed and duplex, the module in a fibre slot"],
  ["show ntp associations", "where its clock comes from (* is the server it's locked to)"], ["show lldp neighbors", "the devices on the other end of its cables"], ["ping 8.8.8.8", "whether it reaches the internet"]];
/* the distribution switch's two copper neighbours in the MDF's rack: the phone system on Gi0/3, the wireless controller on Gi0/4 */
const PBX = DIST_COPPER["Gi0/3"], WLC = DIST_COPPER["Gi0/4"];
const pairInfo = function () {
  const sum = closets(), all = [].concat.apply([], sum.switches.map(function (r) { return Object.keys(r.ports).map(function (k) { return r.ports[k]; }); }));
  return { aps: all.filter(function (p) { return p.kind === "ap"; }).length, phones: sum.phones, clients: Object.keys(WIRELESS).reduce(function (a, k) { return a + WIRELESS[k]; }, 0) };
};
const SUGGEST = {
  core1: CORE, core2: CORE,
  dist: [["show interfaces trunk", "the trunks to the two cores and to the 41 closet switches, and the VLANs each carries"], ["show interfaces status", "every port: the fibre runs at 1 Gb/s, the production firewall, the phone system and the wireless controller on copper"],
    ["show spanning-tree vlan 40", "an office VLAN: the root is core 1, two paths up, one blocked"], ["show spanning-tree vlan 30", "a production VLAN: this switch is its root, and it never reaches the cores"], ["show vlan brief", "the VLANs and their access ports"],
    ["show lldp neighbors", "what's at the other end of its cables: the cores, every closet switch, the phone system and the wireless controller"], ["show interfaces te0/25", "one closet's run (IDF-07's first switch): its module, speed and counters"], ["show version", "the model and its 52 ports"], ["show ntp associations", "where its clock comes from"]],
  dc1: [["show ip ospf neighbor", "the two cores, both FULL"], ["show standby brief", "the data centre's gateways"], ["show ip route", "its routes: two equal paths back to the office"], ["show etherchannel summary", "its bundle to the other data-centre switch"], ["show interfaces status", "its ports, kd-infra-01 on port 1"]],
  fwedge: [["show nameif", "its interfaces' names and security levels: 100 inside, 0 outside"], ["show route", "its routes: everything outward to the edge router, the inside through core 1"],
    ["show access-list", "OUTSIDE-IN: the only conversations allowed to start from the outside"], ["show interface ip brief", "its interfaces and addresses"], ["show service-policy", "the protocols it inspects, so replies come back"],
    ["show ntp associations", "its clock, from kd-infra-01"], ["ping 10.20.110.10", "whether it reaches kd-infra-01"]],
  fwprod: [["show nameif", "the office side at 50, the production floor at 100"], ["show access-list", "PROD-OUT, WIFI-OUT and OFFICE-IN: what may cross between the floor and the office, and how often each rule has matched"],
    ["packet-tracer input prodwired tcp 10.20.30.111 1025 10.20.123.20 443", "an MES terminal reaching the MES server over HTTPS: allowed"], ["packet-tracer input prodwired tcp 10.20.30.11 1025 8.8.8.8 443", "a line controller trying the internet: dropped and logged"],
    ["packet-tracer input office tcp 10.20.60.50 40000 10.20.30.11 502", "a finance desk trying a controller's Modbus port: dropped (only the MES server may)"],
    ["show route", "its routes back to the office through the cores"], ["show interface ip brief", "its interfaces, the two production gateways among them"], ["show ntp associations", "its clock, from kd-infra-01 like every other device"]],
  edge: [["show ip bgp", "the routes both providers offer, and the one chosen (>)"], ["show ip bgp summary", "its two BGP sessions, each up and how many routes it got"], ["show ip route", "its routes: the default from BGP, the site through the edge firewall"],
    ["show access-lists", "access list 1 (whose addresses are translated) and 10 (who may sign in over SSH)"], ["show ip interface brief", "its interfaces: both lines and the inside"], ["show ntp associations", "its clock, from kd-infra-01 through the edge firewall"],
    ["ping 8.8.8.8", "the internet, over Crosswater Fiber"]],
  dcinfra: [["chronyc sources", "the internet time servers it takes time from (^* is the one it's locked to)"], ["sudo chronyc clients", "every switch, router and firewall taking time from it"],
    ["systemctl status rsyslog", "the log service, running and taking messages from the network"], ["cat /etc/chrony/chrony.conf", "its time settings: the public pool, and allow 10.20.0.0/16"],
    ["ss -tulpn", "the ports it listens on: 123 for time, 514 for logs, 22 for SSH"], ["ip -br a", "its one port and address"], ["timedatectl", "its own clock, synchronised"]]
};
SUGGEST.dc2 = SUGGEST.dc1;
/* each closet switch's, from what's on it: the old ones show what they lack (Building 1's since slice 4) */
closets().switches.concat(closets1().switches).forEach(function (x) {
  const ports = Object.keys(x.ports).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); }), first = ports[0].toLowerCase(), phone = ports.find(function (k) { return x.ports[k].phone; });
  const v = x.ports[ports[0]].vlan, old = x.model === "MSW-1100";
  SUGGEST[x.id] = (old ? [["show version", "the model and its software: an MSW-1100, long out of support"], ["show interfaces status", "every port: 100 Mb/s at most, the fibre uplink at 1 Gb/s"],
    ["show port-security", "nothing: no port is secured (the register's open finding)"], ["show power inline", "refused: this switch gives no power" + (phone ? ", so each desk phone has its own adapter" : ": nothing on it needs any (cameras and access points are on the newer switches)"), "refused"]]
    : [["show interfaces status", "every port: what's connected, its VLAN and speed"], ["show power inline", "the power each port gives what's plugged in, and what the switch has left"],
      ["show port-security", "every port in use secured: how many addresses each may have, and what happens to a stranger (Restrict)"]].concat(x.model === "MSW-2900P" && ports.some(function (k) { return x.ports[k].dhcp; }) ? [["show ip dhcp snooping binding", "the address each desk was given, and the port it's on"]] : []))
    .concat([["show lldp neighbors", "what's on its ports that says what it is: phones, cameras, access points, the distribution switch"], ["show mac address-table", "the addresses it has heard, and on which ports"],
      ["show interfaces trunk", "its fibre uplink to the distribution switch, and the VLANs it carries" + (ports.some(function (k) { return x.ports[k].trunk; }) ? "; and the imaging servers' trunks, tagged into every test bay" : "")], ["show spanning-tree vlan " + v, "VLAN " + v + "'s tree: the root, and its one way there (the uplink)"]])
    .concat(phone ? [["show interfaces " + phone.toLowerCase() + " switchport", "a desk's port: the computer's VLAN and the phone's voice VLAN"]] : [["show interfaces " + first, "its first port in use, in full"]]);
});
Object.assign(SUGGEST, SUGGEST1);   /* Building 1's (slice 3) */
export const SUGGESTIONS = SUGGEST;
const TAGS = { core1: ["routing", "switching", "resilience"], core2: ["routing", "switching", "resilience"], dist: ["switching", "segment"], dc1: ["routing", "archSec"], dc2: ["routing", "archSec"],
  fwedge: ["appliances", "defense", "infraSec"], fwprod: ["appliances", "segment", "infraSec"], edge: ["routing", "appliances", "access"], dcinfra: ["services", "monitor", "alerting"], ontxw: ["media"], cmhc: ["media"] };
closets().switches.concat(closets1().switches).forEach(function (x) { TAGS[x.id] = x.model === "MSW-1100" ? ["life", "vulnsSec", "switching"] : ["switching", "install", "attacks"]; });
Object.assign(TAGS, TAGS1);
const LINES = {
  ontxw: "Crosswater Fiber's own box, on the wall of the MDF: single-mode fibre in from the street, a copper Ethernet port out to the edge router (its Gi0/0). The provider manages it; it has no command line for the department.",
  cmhc: "Halloway Cable's modem, bridged: coaxial cable in from a different road, Ethernet out to the edge router (its Gi0/1). Bridged means it passes the line straight through: the edge router holds the address and does the routing. The provider manages it."
};

Object.assign(LINES, LINES1);
const roleOf = function (id) { return ROLE[id] || ROLE1[id] || ""; };
/* which building a device is in (Building 2's carry no mark: slice 1 had only Building 2), and where in it */
export function buildingOf(x) { return (x && x.building) || 2; }
const placeOf = function (sim, id) { const r = sim.net.rooms[id] || ""; return /roof$/.test(r) ? "the roof" : "the MDF"; };
/* a device with a 3D model: E4's switches, routers, firewalls and servers; Building 1's satellite kit and its router */
export const is3dOf = function (x) { return x.kind === "mswitch" || x.kind === "brouter" || x.kind === "server" || x.kind === "dish" || (x.kind === "ont" && x.isp === "isp3"); };
export function title(sim, id) { const x = sim.d[id]; return x ? x.label : "Not found"; }
export function render(sim, id) {
  const x = sim.d[id];
  if (!x) return head('<a href="#/">The CIO&rsquo;s chair</a>', "No such device", "") + '<p>There&rsquo;s no device by that name in the lab.</p><p class="cta"><a href="#/">Back to the CIO&rsquo;s chair</a></p>';
  const bn = buildingOf(x), bl = '<a href="#/building/' + bn + '">Building ' + bn + "</a>";
  const host = x.sw && x.sw.hostname ? x.sw.hostname : x.host || "";
  const c = x.closet, mdl = x.model || x.sub, M = MODELS[mdl];
  const facts = '<dl class="facts"><dt>What it is</dt><dd>' + esc(x.label) + " (" + esc(deviceWord(x)) + ")</dd><dt>Model</dt><dd>" + esc(x.model || x.sub) + (M ? ": " + esc(M.what.charAt(0).toLowerCase() + M.what.slice(1)) : "") + "</dd>" + (host ? "<dt>Name</dt><dd class=\"mono\">" + esc(host) + "</dd>" : "") +
    (c ? '<dt>Where</dt><dd class="lk"><span>Building ' + bn + ',</span> <a href="' + closetHref(c) + '">' + esc(c.name) + "</a>" : "<dt>Where</dt><dd>Building " + bn + ", " + placeOf(sim, id)) + "</dd><dt>Its job</dt><dd>" + esc(roleOf(id)) + "</dd></dl>";
  const term = x.sw || x.kind === "server";
  const sug = (SUGGEST[id] || []).map(function (s, i) { return '<li><button type="button" class="cmd" data-cmd="' + esc(s[0]) + '"><span class="mono">' + esc(s[0]) + "</span></button><span class=\"why\">" + esc(s[1]) + "</span></li>"; }).join("");
  const cli = term ? '<div class="term-wrap"><div class="term" id="term" role="log" aria-live="polite" aria-label="' + esc(host) + '&rsquo;s command line output" tabindex="0"></div>' +
    '<form class="term-in" id="term-form" autocomplete="off"><label for="term-line" class="mono" id="term-prompt"></label><input id="term-line" class="mono" spellcheck="false" autocapitalize="off" aria-describedby="term-help"><button type="submit" class="btn-forge sm">Run</button></form>' +
    '<p class="small" id="term-help">Type a command and press Enter, or pick one below. Up and down bring back earlier commands. Read-only: anything that would change the device is refused.</p></div>' +
    '<h3 class="h3">Try these</h3><ul class="sugg">' + sug + "</ul>" : '<p class="prose1">' + esc(LINES[id] || "") + "</p>";
  const model = '<div class="m3d-wrap" id="m3d" data-id="' + esc(id) + '"></div><div class="m3d-ctl" role="group" aria-label="Turn the model"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button>' + (x.kind === "server" ? "" : '<button type="button" data-v="ports">Ports, close up</button>') +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>';
  const cfg = x.sw ? '<details class="more" id="cfg"><summary>Its running configuration (<span class="mono">show running-config</span>)</summary><pre class="cfg mono" tabindex="0"></pre></details>' : "";
  const is3d = is3dOf(x);
  const KIT = { "MSW-1100": "48 ports at 10 or 100 Mb/s and two fibre slots", "MSW-2900P": "48 PoE+ ports and four SFP+ slots", "MSW-4800F": "48 SFP+ slots and four copper ports" };
  const stand = x.sw && x.sw.layout ? "The model, from a photograph of the real kind of equipment, with this switch&rsquo;s own ports (" + esc(KIT[mdl] || mdl) + "): drag it, or use the arrow keys, to turn it. A lit port has a live link, on a cable or with a device plugged in." : "";
  const rec = c ? closets().switches.concat(closets1().switches).find(function (r) { return r.id === id; }) : null;
  const pi = id === "dist" ? pairInfo() : null;
  const pair = pi ? section("pair", "Beside it in the rack", "", '<p class="prose1">Plugged into its two other copper ports, from photographs of the real kind of equipment: the phone system, <span class="mono">' + esc(PBX.name) + "</span> (PX-3200, " +
    '<span class="mono">' + esc(PBX.ip) + "</span>), on <span class=\"mono\">Gi0/3</span> in VLAN " + PBX.vlan + ", the voice VLAN, with the building&rsquo;s " + pi.phones + " desk phones registered to it; and the wireless controller, <span class=\"mono\">" + esc(WLC.name) + "</span> (AC-5200, " +
    '<span class="mono">' + esc(WLC.ip) + "</span>), on <span class=\"mono\">Gi0/4</span>, a trunk carrying VLANs " + WLC.trunk.join(", ") + ". Its " + pi.aps + " access points tunnel their traffic to it (CAPWAP), so the wireless networks never cross a closet&rsquo;s trunk. " +
    "The phone system&rsquo;s FXO ports (for lines from a phone company) and FXS ports (for analogue phones or a fax) have nothing plugged in. Drag them, or use the arrow keys, to turn them. A lit port has a live link.</p>" +
    '<div class="m3d-wrap" id="m3d2"></div><div class="m3d-ctl" role="group" aria-label="Turn the phone system and the wireless controller"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button><button type="button" data-v="ports">Ports, close up</button>' +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>' +
    '<ul class="small plain lines" id="m3d2-list"><li><span>PX-3200 <span class="mono">LAN 1</span>:</span> <span>to <span class="mono">Gi0/3</span></span></li><li><span>AC-5200 <span class="mono">LAN 1</span>:</span> <span>to <span class="mono">Gi0/4</span></span></li>' +
    "<li><span>On their displays:</span> <span>" + pi.phones + " phones registered; " + pi.aps + " access points and " + pi.clients + " clients at 10:42</span></li></ul>", ["appliances", "wireless"]) : "";
  const plugged = rec ? section("plugged", "What\u2019s plugged in", "Every port in use, as this switch reports it.", portsTable(sim, rec), ["docs", "install"]) : "";
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; ' + bl + (c ? ' &middot; <a href="#/idf/' + String(c.n).padStart(2, "0") + '">' + esc(c.name) + "</a>" : ""), x.label, (host ? '<span class="mono">' + esc(host) + "</span> &middot; " : "") + esc(x.model || x.sub)) +
    '<div class="g2">' + section("about", "About it", "", facts, TAGS[id] || []) +
      (is3d ? section("physical", "Physical", stand || "The model, from photographs of the real kind of equipment: drag it, or use the arrow keys, to turn it. A lit port has a live link.", model + '<ul class="small plain" id="m3d-list"></ul>', ["media"]) : "") + "</div>" + pair + plugged +
    section("cli", term ? "Its command line" : "No command line", term ? "Signed in through Strongroom PAM, as the network team&rsquo;s account." : "", cli, []) + cfg;
}

/* the live parts: the command line, the configuration, the 3D model */
export function mount(root, sim, id) {
  const x = sim.d[id]; if (!x) return;
  const term = root.querySelector("#term");
  if (term) {
    const V = x.kind === "server" ? viewLinux(sim, id) : viewSession(sim, id), form = root.querySelector("#term-form"), input = root.querySelector("#term-line"), prompt = root.querySelector("#term-prompt");
    const hist = [], put = function (lines, cls) { const d = document.createElement("div"); d.className = cls || ""; d.textContent = lines.join("\n"); term.appendChild(d); term.scrollTop = term.scrollHeight; };
    let hp = 0;
    const setPrompt = function () { prompt.textContent = V.prompt(); };
    const run = function (line) {
      put([V.prompt() + line], "echo"); const r = V.run(line); if (r.clear) term.textContent = ""; else if (r.out.length) put(r.out);
      if (line.trim()) { hist.push(line); hp = hist.length; } setPrompt();
    };
    put(x.kind === "server" ? ["Signed in to " + x.host + " through Strongroom PAM. Read-only."] : ["Signed in to " + x.sw.hostname + " over SSH through Strongroom PAM. Read-only."], "note");
    setPrompt();
    form.addEventListener("submit", function (e) { e.preventDefault(); run(input.value); input.value = ""; });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" && hp > 0) { hp--; input.value = hist[hp]; e.preventDefault(); }
      else if (e.key === "ArrowDown") { if (hp < hist.length - 1) { hp++; input.value = hist[hp]; } else { hp = hist.length; input.value = ""; } e.preventDefault(); }
    });
    root.querySelectorAll("button.cmd").forEach(function (b) { b.addEventListener("click", function () { run(b.dataset.cmd); input.focus({ preventScroll: true }); }); });
  }
  const cfg = root.querySelector("#cfg pre");
  if (cfg) { const V2 = viewSession(sim, id); cfg.textContent = V2.run("show running-config").out.join("\n"); }
  const holder = root.querySelector("#m3d");
  if (holder) {
    const up = new Set(sim.cablesOf(id).filter(function (c) { return sim.cableUp(c); }).map(function (c) { return c.a.dev === id ? c.a.port : c.b.port; }));
    const live = new Set(Array.from(up).concat(Object.keys(x.attached || {})));   /* the model's lights: a cable up, or a device plugged in */
    const list = root.querySelector("#m3d-list"), names = Array.from(up).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
    const att = x.attached ? Object.keys(x.attached).length : 0;
    list.innerHTML = "<li><b>Live links" + (att ? " on cables in the network&rsquo;s map" : "") + ":</b> " + (names.length ? names.map(function (p) { return '<span class="mono">' + esc(/^\d+$/.test(p) ? "Gi0/" + p : /^SFP\d$/.test(p) ? "Gi0/" + (24 + +p.slice(3)) + " (fibre)" : p) + "</span>"; }).join(", ") : "none") + "</li>" +
      (att ? "<li><b>Plus " + att + " ports with a device plugged in</b>" + (x.closet ? ": the table below lists each." : ": the phone system and the wireless controller.") + "</li>" : "");
    import("../kd/view3d.js").then(function (M) {
      const v = M.mount(holder, x, live); if (!v) return;
      controls(holder, v);
      window.__m3d = v;
    }).catch(function (e) { holder.insertAdjacentHTML("beforeend", '<p class="note">The 3D model didn&rsquo;t load (' + esc(e.message) + ").</p>"); });
  }
  const h2 = root.querySelector("#m3d2");
  if (h2) {
    const pi = pairInfo();
    import("../kd/view3d.js").then(function (M) {
      const v = M.mount(h2, { label: "the phone system and the wireless controller", model: "PX-3200 and AC-5200" }, new Set(), M.mdfPairModel({
        px: { live: new Set(["LAN 1"]), name: PBX.name, ip: PBX.ip, phones: pi.phones }, ac: { live: new Set(["LAN 1"]), name: WLC.name, ip: WLC.ip, aps: pi.aps, clients: pi.clients } })); if (!v) return;
      controls(h2, v);
      window.__m3d2 = v;
    }).catch(function (e) { h2.insertAdjacentHTML("beforeend", '<p class="note">The 3D model didn&rsquo;t load (' + esc(e.message) + ").</p>"); });
  }
}
/* a model's buttons are the group just after its holder */
function controls(holder, v) {
  const g = holder.nextElementSibling; if (!g) return;
  g.querySelectorAll("button").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.v) v.look(b.dataset.v); else if (b.dataset.t) v.turn(+b.dataset.t); else v.zoom(+b.dataset.z); }); });
}
