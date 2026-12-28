/* one device: what it is, its own read-only command line, its running configuration and its 3D model */
import { viewSession, viewLinux } from "../kd/b2net.js";
import { ROLE, deviceWord } from "./b2.js";
import { esc, section, head, pill } from "./ui.js";

/* commands worth trying on each device, with what each shows (every one is checked to answer on the device it's listed for) */
const CORE = [["show standby brief", "which core answers for each VLAN's gateway (Active) and which waits (Standby)"], ["show ip route", "where it sends traffic: connected networks, OSPF's routes to the data centre, the static default"],
  ["show ip ospf neighbor", "the routers it's swapping routes with, and whether each is FULL"], ["show etherchannel summary", "the two links bundled between the cores (Port-channel 1)"],
  ["show spanning-tree vlan 10", "spanning tree for one VLAN: who the root is, and each port's role"], ["show interfaces trunk", "the trunks and the VLANs each carries"],
  ["show vlan brief", "every VLAN on this switch and its access ports"], ["show interfaces status", "every port: connected or not, its VLAN, speed and duplex, the module in a fibre slot"],
  ["show ntp associations", "where its clock comes from (* is the server it's locked to)"], ["show lldp neighbors", "the devices on the other end of its cables"], ["ping 8.8.8.8", "whether it reaches the internet"]];
const SUGGEST = {
  core1: CORE, core2: CORE,
  dist: [["show interfaces trunk", "the trunks to the two cores and to the IDFs, and the VLANs each carries"], ["show interfaces status", "every port, the production firewall's two access ports among them"],
    ["show spanning-tree vlan 40", "an office VLAN: the root is core 1, two paths up, one blocked"], ["show spanning-tree vlan 30", "a production VLAN: never sent to the cores"], ["show vlan brief", "the VLANs and their access ports"],
    ["show lldp neighbors", "what's at the other end of its cables"], ["show mac address-table", "the addresses it has learned, and on which ports"], ["show ntp associations", "where its clock comes from"]],
  dc1: [["show ip ospf neighbor", "the two cores, both FULL"], ["show standby brief", "the data centre's gateways"], ["show ip route", "its routes: two equal paths back to the office"], ["show etherchannel summary", "its bundle to the other data-centre switch"], ["show interfaces status", "its ports, kd-infra-01 on port 1"]],
  fwedge: [["show nameif", "its interfaces' names and security levels: 100 inside, 0 outside"], ["show route", "its routes: everything outward to the edge router, the inside through core 1"],
    ["show access-list", "OUTSIDE-IN: the only conversations allowed to start from the outside"], ["show interface ip brief", "its interfaces and addresses"], ["show service-policy", "the protocols it inspects, so replies come back"],
    ["show ntp associations", "its clock, from kd-infra-01"], ["ping 10.20.110.10", "whether it reaches kd-infra-01"]],
  fwprod: [["show nameif", "the office side at 50, the production floor at 100"], ["show route", "its routes back to the office through the cores"], ["show interface ip brief", "its interfaces, the two production gateways among them"], ["show ntp associations", "its clock, from kd-infra-01 like every other device"]],
  edge: [["show ip bgp", "the routes both providers offer, and the one chosen (>)"], ["show ip bgp summary", "its two BGP sessions, each up and how many routes it got"], ["show ip route", "its routes: the default from BGP, the site through the edge firewall"],
    ["show access-lists", "access list 1 (whose addresses are translated) and 10 (who may sign in over SSH)"], ["show ip interface brief", "its interfaces: both lines and the inside"], ["show ntp associations", "its clock, from kd-infra-01 through the edge firewall"],
    ["ping 8.8.8.8", "the internet, over Crosswater Fiber"]],
  dcinfra: [["chronyc sources", "the internet time servers it takes time from (^* is the one it's locked to)"], ["sudo chronyc clients", "every switch, router and firewall taking time from it"],
    ["systemctl status rsyslog", "the log service, running and taking messages from the network"], ["cat /etc/chrony/chrony.conf", "its time settings: the public pool, and allow 10.20.0.0/16"],
    ["ss -tulpn", "the ports it listens on: 123 for time, 514 for logs, 22 for SSH"], ["ip -br a", "its one port and address"], ["timedatectl", "its own clock, synchronised"]]
};
SUGGEST.dc2 = SUGGEST.dc1;
export const SUGGESTIONS = SUGGEST;
const TAGS = { core1: ["routing", "switching", "resilience"], core2: ["routing", "switching", "resilience"], dist: ["switching", "segment"], dc1: ["routing", "archSec"], dc2: ["routing", "archSec"],
  fwedge: ["appliances", "defense", "infraSec"], fwprod: ["appliances", "segment", "infraSec"], edge: ["routing", "appliances", "access"], dcinfra: ["services", "monitor", "alerting"], ontxw: ["media"], cmhc: ["media"] };
const LINES = {
  ontxw: "Crosswater Fiber's own box, on the wall of the MDF: single-mode fibre in from the street, a copper Ethernet port out to the edge router (its Gi0/0). The provider manages it; it has no command line for the department.",
  cmhc: "Halloway Cable's modem, bridged: coaxial cable in from a different road, Ethernet out to the edge router (its Gi0/1). Bridged means it passes the line straight through: the edge router holds the address and does the routing. The provider manages it."
};

export function title(sim, id) { const x = sim.d[id]; return x ? x.label : "Not found"; }
export function render(sim, id) {
  const x = sim.d[id];
  if (!x) return head('<a href="#/building/2">Building 2</a>', "No such device", "") + '<p>There&rsquo;s no device by that name in Building 2.</p><p class="cta"><a href="#/building/2">Back to Building 2</a></p>';
  const host = x.sw && x.sw.hostname ? x.sw.hostname : x.host || "";
  const facts = '<dl class="facts"><dt>What it is</dt><dd>' + esc(x.label) + " (" + esc(deviceWord(x)) + ")</dd><dt>Model</dt><dd>" + esc(x.model || x.sub) + "</dd>" + (host ? "<dt>Name</dt><dd class=\"mono\">" + esc(host) + "</dd>" : "") +
    "<dt>Where</dt><dd>Building 2, the MDF</dd><dt>Its job</dt><dd>" + esc(ROLE[id] || "") + "</dd></dl>";
  const term = x.sw || x.kind === "server";
  const sug = (SUGGEST[id] || []).map(function (s, i) { return '<li><button type="button" class="cmd" data-cmd="' + esc(s[0]) + '"><span class="mono">' + esc(s[0]) + "</span></button><span class=\"why\">" + esc(s[1]) + "</span></li>"; }).join("");
  const cli = term ? '<div class="term-wrap"><div class="term" id="term" role="log" aria-live="polite" aria-label="' + esc(host) + '&rsquo;s command line output" tabindex="0"></div>' +
    '<form class="term-in" id="term-form" autocomplete="off"><label for="term-line" class="mono" id="term-prompt"></label><input id="term-line" class="mono" spellcheck="false" autocapitalize="off" aria-describedby="term-help"><button type="submit" class="btn-forge sm">Run</button></form>' +
    '<p class="small" id="term-help">Type a command and press Enter, or pick one below. Up and down bring back earlier commands. Read-only: anything that would change the device is refused.</p></div>' +
    '<h3 class="h3">Try these</h3><ul class="sugg">' + sug + "</ul>" : '<p class="prose1">' + esc(LINES[id] || "") + "</p>";
  const model = '<div class="m3d-wrap" id="m3d" data-id="' + esc(id) + '"></div><div class="m3d-ctl" role="group" aria-label="Turn the model"><button type="button" data-v="front">Front</button><button type="button" data-v="back">Back</button>' + (x.kind === "server" ? "" : '<button type="button" data-v="ports">Ports, close up</button>') +
    '<button type="button" data-t="-30">Turn left</button><button type="button" data-t="30">Turn right</button><button type="button" data-z="0.8">Closer</button><button type="button" data-z="1.25">Further</button></div>';
  const cfg = x.sw ? '<details class="more" id="cfg"><summary>Its running configuration (<span class="mono">show running-config</span>)</summary><pre class="cfg mono" tabindex="0"></pre></details>' : "";
  const is3d = x.kind === "mswitch" || x.kind === "brouter" || x.kind === "server";
  return head('<a href="#/">The CIO&rsquo;s chair</a> &middot; <a href="#/building/2">Building 2</a>', x.label, (host ? '<span class="mono">' + esc(host) + "</span> &middot; " : "") + esc(x.model || x.sub)) +
    '<div class="g2">' + section("about", "About it", "", facts, TAGS[id] || []) +
      (is3d ? section("physical", "Physical", "The model, from photographs of the real kind of equipment: drag it, or use the arrow keys, to turn it. A lit port has a live link.", model + '<ul class="small plain" id="m3d-list"></ul>', ["media"]) : "") + "</div>" +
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
    const list = root.querySelector("#m3d-list"), names = Array.from(up).sort(function (a, b) { return a.localeCompare(b, "en", { numeric: true }); });
    list.innerHTML = "<li><b>Live links:</b> " + (names.length ? names.map(function (p) { return '<span class="mono">' + esc(/^\d+$/.test(p) ? "Gi0/" + p : /^SFP\d$/.test(p) ? "Gi0/" + (24 + +p.slice(3)) + " (fibre)" : p) + "</span>"; }).join(", ") : "none") + "</li>";
    import("../kd/view3d.js").then(function (M) {
      const v = M.mount(holder, x, up); if (!v) return;
      root.querySelectorAll(".m3d-ctl button").forEach(function (b) { b.addEventListener("click", function () { if (b.dataset.v) v.look(b.dataset.v); else if (b.dataset.t) v.turn(+b.dataset.t); else v.zoom(+b.dataset.z); }); });
      window.__m3d = v;
    }).catch(function (e) { holder.insertAdjacentHTML("beforeend", '<p class="note">The 3D model didn&rsquo;t load (' + esc(e.message) + ").</p>"); });
  }
}
