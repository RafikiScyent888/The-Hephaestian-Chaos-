/* Building 2's network as the finished IT department runs it (the CIO's chair shows the end state first). Built the way E4 builds its
   campus: every switch and firewall starts from its box and is set up by typing its commands into its own command line (js/net, E4's
   engine, copied), so what a show command prints is what the network itself works out.

   What's in it (the owner's notes for Building 2, 22 December 2026, as settled in the plan):
   - two core switches (MSW-3900X) in the MDF, layer 3: every office and security VLAN's gateway, shared by standby (even VLANs led by
     core 1, odd ones by core 2), joined by two links bundled with LACP, routed links to the firewalls and the data centre, OSPF area 0;
   - the main distribution switch (an MSW-4800F since slice 2, routing off): the trunk to each core, a fibre trunk to each of the 41
     switches in the 12 IDFs (b2idf.js), and the two production VLANs handed straight to the production firewall, so they never reach
     the cores: the two separate networks;
   - the edge firewall (FW-2110) toward both internet lines, and the production firewall (FW-2110), the production network's gateway;
   - Kedalion's data centre in the MDF: two MSW-3900X switches, each tenant's virtual network a VLAN of its own.
   Every VLAN's number is its subnet's third octet: VLAN 40 is 10.20.40.0/24. Routed links are /30s from 10.20.255.0/24. */
import { newSwitch, session, exec, portUp } from "../net/swcli.js";
import { newFirewall } from "../net/fwcli.js";
import { newRouter } from "../net/rtcli.js";
import * as SV from "../net/svc.js";
import { Sim, swPort } from "../net/sim.js";
import { lxStart, lxPrompt, lxExec } from "../net/linux.js";
import { MODELS, CLOSETS, GEAR, closets, closetLines, attachedOf, distAttached, bindingsOf, allowedOf, DIST_COPPER } from "./b2idf.js";
import { buildB1, UPLINKS, B1_IDS } from "./b1net.js";
import { closets1, DIST1_COPPER } from "./b1idf.js";

export const B2 = { b: 20, domain: "kedalion.internal", mask: "255.255.255.0", M30: "255.255.255.252" };
/* the 17 VLANs that carry traffic, as the owner listed them: switches and routers; servers and printers; production wired and wireless;
   office wired and wireless; three security VLANs; and the rest by area. net: which of the two networks (or security, management) */
export const VLANS = [
  { id: 10, name: "NET-MGMT", what: "Switches, routers, firewalls and access points: their management addresses", net: "management" },
  { id: 20, name: "SERVERS-PRINT", what: "Building 2's own servers and printers", net: "office" },
  { id: 30, name: "PROD-WIRED", what: "The production floor's wired devices: Linewright MES terminals and the CTL-420 lines", net: "production" },
  { id: 31, name: "PROD-WIFI", what: "The production floor's wireless: scanners and tablets", net: "production" },
  { id: 40, name: "OFFICE-WIRED", what: "Office desks", net: "office" },
  { id: 41, name: "OFFICE-WIFI", what: "Office wireless for company devices", net: "office" },
  { id: 50, name: "CAM-PROD", what: "Cameras on the production floor (kept 90 days)", net: "security" },
  { id: 51, name: "CAM-EXT", what: "Cameras outside (kept 30 days)", net: "security" },
  { id: 52, name: "DOOR-ACCESS", what: "Door controllers (AXR-8) and badge readers (PR-300)", net: "security" },
  { id: 60, name: "FINANCE", what: "Rivermark's finance team", net: "office" },
  { id: 61, name: "HR", what: "Rivermark's HR team", net: "office" },
  { id: 62, name: "IT", what: "Kedalion IT's own desks in Building 2", net: "office" },
  { id: 63, name: "EXECUTIVE", what: "Rivermark's executives", net: "office" },
  { id: 64, name: "ENGINEERING", what: "Rivermark's network engineers", net: "office" },
  { id: 65, name: "CUSTOMER-CARE", what: "Rivermark's customer care centre", net: "office" },
  { id: 70, name: "VOICE", what: "KD-210 desk phones and the PX-3200 phone system", net: "office" },
  { id: 80, name: "GUEST-WIFI", what: "Visitors' wireless: the internet only", net: "guest" }
];
/* two more that carry nothing, on purpose: unused ports are parked in one, and every trunk's untagged (native) VLAN is the other */
export const SPARE_VLANS = [{ id: 998, name: "PARKING", what: "Unused ports, shut and parked here" }, { id: 999, name: "NATIVE-UNUSED", what: "Every trunk's native VLAN, so nothing travels untagged" }];
/* the data centre's VLANs (Kedalion's IaaS), routed by the data-centre switches */
export const DC_VLANS = [
  { id: 110, name: "DC-INFRA", what: "Kedalion's own servers: directory, Cairn SIEM, Helmsman Service Desk, Keelson Backup" },
  { id: 121, name: "TEN-HARROWGATE", what: "Harrowgate Aerial Systems' virtual servers" },
  { id: 122, name: "TEN-PRAIRIEPOINT", what: "Prairie Point Systems' virtual servers" },
  { id: 123, name: "TEN-RIVERMARK", what: "Rivermark Communications' virtual servers" },
  { id: 124, name: "TEN-COLDSPUR", what: "Coldspur Telecom Security's virtual servers" },
  { id: 125, name: "TEN-MILLBROOK", what: "Millbrook Supply Co.'s virtual servers" },
  { id: 126, name: "TEN-PELLGARROW", what: "Pell & Garrow's virtual servers" },
  { id: 127, name: "TEN-LANTERNFISH", what: "Lanternfish Software's virtual servers" }
];
const net24 = function (v) { return "10." + B2.b + "." + v + ".0"; };
const ip = function (v, h) { return "10." + B2.b + "." + v + "." + h; };
const lk = function (h) { return "10." + B2.b + ".255." + h; };
export const ROUTED = VLANS.filter(function (v) { return v.net !== "production"; });   /* the cores are the gateway for these */
export const PROD = VLANS.filter(function (v) { return v.net === "production"; });       /* the production firewall is the gateway for these */
/* the routed links, each a /30 from 10.20.255.0/24: the end nearer the internet on the first usable address */
export const LINKS = [
  { a: "fwedge", ap: "Gi0/1", b: "core1", bp: "23", n: 0 }, { a: "fwedge", ap: "Gi0/2", b: "core2", bp: "23", n: 4 },
  { a: "core1", ap: "6", b: "fwprod", bp: "Gi0/0", n: 8 }, { a: "core2", ap: "6", b: "fwprod", bp: "Gi0/1", n: 12 },
  { a: "core1", ap: "7", b: "dc1", bp: "23", n: 16 }, { a: "core1", ap: "8", b: "dc2", bp: "23", n: 20 },
  { a: "core2", ap: "7", b: "dc1", bp: "24", n: 24 }, { a: "core2", ap: "8", b: "dc2", bp: "24", n: 28 }
].map(function (L) { return Object.assign(L, { net: lk(L.n), ia: lk(L.n + 1), ib: lk(L.n + 2), cidr: lk(L.n) + "/30" }); });
/* the internet edge, as E4's enterprise edge has it (its work order EN-J5): one router with both providers' lines, Kedalion's own block of
   public addresses announced to both by BGP, everyone inside translated onto it. Every address here is from the ranges set aside for
   documentation (RFC 5737) and every AS number from the documentation range (RFC 5398), so none of it is anyone's real network */
export const EDGE = {
  as: 64511, block: { net: "203.0.113.0", mask: "255.255.255.0", first: "203.0.113.16", last: "203.0.113.31" }, pool: "KD-PUBLIC",
  xw: { name: "Crosswater Fiber", what: "the main line (fibre, dedicated)", port: "GigabitEthernet0/0", peer: "198.51.100.1", ours: "198.51.100.2", mask: "255.255.255.252", as: 64496, core: "198.51.100.129", term: "ONT-410" },
  hc: { name: "Halloway Cable", what: "the second line, on a different road into the site (business cable, its modem bridged)", port: "GigabitEthernet0/1", peer: "192.0.2.1", ours: "192.0.2.2", mask: "255.255.255.252", as: 64497, core: "192.0.2.129", term: "CM-4100" },
  weight: 200, inside: { port: "GigabitEthernet0/2", ours: "10.20.255.33", fw: "10.20.255.34" }
};
export const HOSTS = { edge: "KD-B2-EDGE", core1: "KD-B2-CORE1", core2: "KD-B2-CORE2", dist: "KD-B2-DIST", fwedge: "KD-B2-FW-EDGE", fwprod: "KD-B2-FW-PROD", dc1: "KD-DC-SW1", dc2: "KD-DC-SW2" };
const DESC = { edge: "KD-B2-EDGE", core1: "KD-B2-CORE1", core2: "KD-B2-CORE2", dist: "KD-B2-DIST", fwedge: "FW-EDGE", fwprod: "FW-PROD", dc1: "KD-DC-SW1", dc2: "KD-DC-SW2" };
export const MGMT = { core1: ip(10, 2), core2: ip(10, 3), dist: ip(10, 4), dc1: ip(110, 2), dc2: ip(110, 3) };
export const SERVICES = { pam: ip(110, 40), ntp: ip(110, 10), syslog: ip(110, 10), nms: ip(110, 30), dns: [ip(110, 11), ip(110, 12)] };
/* Kedalion's infrastructure server in the data centre: time (chrony) and logs (rsyslog) for every switch, router and firewall; its log
   feed goes on to Cairn SIEM. Ubuntu 24.04, on data-centre switch 1's port 1 */
export const INFRA = { id: "dcinfra", host: "kd-infra-01", ip: SERVICES_IP(), port: "1" };
function SERVICES_IP() { return "10.20.110.10"; }
/* the IDFs (slice 2: b2idf.js has their switches): each switch in each closet has its own fibre trunk from the distribution switch */
export const IDFS = CLOSETS.map(function (c) { return { n: c.n, name: c.name, kind: c.kind, serves: c.serves, switches: closets().switches.filter(function (x) { return x.closet === c; }) }; });
closets().switches.forEach(function (x) { HOSTS[x.id] = x.host; MGMT[x.id] = x.mgmt; });

const SECRET = "Anvil#Core-2026!", CONSOLE = "Forge*Console88", ADMIN = "netops", ADMIN_PW = "Kd!Netops-SSH-41";
const swMac = function (hi, lo) { return "00e0.4c" + hi.toString(16).padStart(2, "0") + "." + lo.toString(16).padStart(4, "0"); };
/* every line any device refused while being set up (the checks fail on any) */
export const CONFIG_ERRORS = [];
const typed = function (S, l) { const r = exec(S, l); (r.out || []).forEach(function (o) { if (/^%/.test(o) && !/^%(LINK|LINEPROTO|SYS|SPANTREE|EC|HSRP|STANDBY|OSPF|DUAL|SSH|CRYPTO)|^% Generating|^%Warning: portfast/.test(o)) CONFIG_ERRORS.push(S.sw.hostname + ": " + l + " -> " + o); }); return r; };
const run = function (sw, lines) { const S = session(sw); ["", "enable", "configure terminal"].concat(lines, ["end", "copy running-config startup-config", ""]).forEach(function (l) { typed(S, l); }); return sw; };
const lock = function (host, vtyAcl) { return ["hostname " + host, "enable secret " + SECRET, "service password-encryption", "line console 0", "password " + CONSOLE, "login", "exec-timeout 10 0", "exit", "ip domain-name " + B2.domain,
  "username " + ADMIN + " secret " + ADMIN_PW, "crypto key generate rsa modulus 2048"].concat(vtyAcl ? ["access-list 10 permit host " + SERVICES.pam] : [],
  ["line vty 0 15", "login local", "transport input ssh"], vtyAcl ? ["access-class 10 in"] : [], ["exec-timeout 10 0", "exit"]); };   /* the edge router, facing the internet: SSH only from Strongroom PAM's jump server */
const services = function () { return ["ntp server " + SERVICES.ntp, "logging host " + SERVICES.syslog, "spanning-tree mode rapid-pvst"]; };
const vlanLines = function (list) { return list.concat(SPARE_VLANS).flatMap(function (v) { return ["vlan " + v.id, "name " + v.name, "exit"]; }); };
const trunk = function (ports, allowed, desc) { return ["interface range " + ports].concat(desc ? ["description " + desc] : [], ["switchport trunk native vlan 999", "switchport trunk allowed vlan " + allowed.join(","), "switchport mode trunk", "switchport nonegotiate", "exit"]); };
const park = function (ports) { return ports.length ? ["interface range " + ports.map(function (p) { return /^\d+$/.test(String(p)) ? "gi0/" + p : p; }).join(" , "), "switchport mode access", "switchport access vlan 998", "shutdown", "exit"] : []; };
const spareOf = function (used) { const s = []; for (let k = 1; k <= 28; k++) if (used.indexOf(k) < 0) s.push(k); return s; };
const routedPort = function (port, desc, addr) { return ["interface gi0/" + port, "description " + desc, "no switchport", "ip address " + addr + " " + B2.M30, "no shutdown", "exit"]; };
const even = function (v) { return v.id % 2 === 0; };

/* a core switch: n is 1 or 2 */
function core(n) {
  const id = "core" + n, me = { 1: 2, 2: 3 }[n], sw = newSwitch({ l3: true, mac: swMac(0x20, n) }), mine = LINKS.filter(function (l) { return l.a === id || l.b === id; });
  const allowed = ROUTED.map(function (v) { return v.id; }), lines = lock(HOSTS[id]).concat(services(), ["ip routing"], vlanLines(VLANS.filter(function (v) { return v.net !== "production"; })));
  /* the root of spanning tree for the VLANs it leads, the backup root for the others */
  const leads = ROUTED.filter(function (v) { return n === 1 ? even(v) : !even(v); }).map(function (v) { return v.id; }), backs = allowed.filter(function (v) { return leads.indexOf(v) < 0; });
  lines.push("spanning-tree vlan " + leads.join(",") + " priority 24576", "spanning-tree vlan " + backs.join(",") + " priority 28672");
  /* the bundle to the other core, the trunk to the distribution switch */
  lines.push.apply(lines, trunk("gi0/21 - 22", allowed, DESC[n === 1 ? "core2" : "core1"]));
  lines.push("interface range gi0/21 - 22", "channel-group 1 mode active", "exit");
  lines.push.apply(lines, trunk("gi0/25", allowed, DESC.dist));
  mine.forEach(function (l) { const a = l.a === id; lines.push.apply(lines, routedPort(a ? l.ap : l.bp, DESC[a ? l.b : l.a], a ? l.ia : l.ib)); });
  /* slice 3: the single-mode fibre run to Building 1's core switch of the same number, routed, in SFP2 (gi0/26) */
  const b1 = UPLINKS.find(function (u) { return u.a === id; });
  lines.push.apply(lines, routedPort(b1.ap, n === 1 ? "KD-B1-CORE1" : "KD-B1-CORE2", b1.ia));
  /* every routed VLAN's gateway: .1 shared by standby, this switch's own address .2 or .3 */
  ROUTED.forEach(function (v) {
    lines.push("interface vlan " + v.id, "description " + v.name, "ip address " + ip(v.id, me) + " " + B2.mask, "standby " + v.id + " ip " + ip(v.id, 1));
    if ((n === 1) === even(v)) lines.push("standby " + v.id + " priority 110", "standby " + v.id + " preempt");
    if (v.net !== "management" && v.net !== "security") lines.push("ip helper-address " + ip(110, 15));
    lines.push("no shutdown", "exit");
  });
  /* the edge firewall is the way out; the production networks are behind the production firewall */
  const toFw = LINKS.find(function (l) { return l.a === "fwedge" && l.b === id; }), toProd = LINKS.find(function (l) { return l.a === id && l.b === "fwprod"; });
  lines.push("ip route 0.0.0.0 0.0.0.0 " + toFw.ia);
  PROD.forEach(function (v) { lines.push("ip route " + net24(v.id) + " " + B2.mask + " " + toProd.ib); });
  lines.push("router ospf 1", "router-id " + lk(240 + n), "passive-interface default");
  ["7", "8", "26"].forEach(function (p) { lines.push("no passive-interface gi0/" + p); });
  lines.push("network 10." + B2.b + ".0.0 0.0.255.255 area 0", "network " + b1.net + " 0.0.0.3 area 0", "default-information originate", "exit");
  const used = [6, 7, 8, 21, 22, 23, 25, 26];
  lines.push.apply(lines, park(spareOf(used)));
  return run(sw, lines);
}
/* the distribution switch: an MSW-4800F (slice 2), layer 2 only (routing stays off). Its fibre slots: one per closet switch (Te0/1 to 41,
   in closet order), the two cores (Te0/47 and 48); its copper ports: the production firewall's two networks, the phone system, the
   wireless controller */
function dist() {
  const M = MODELS["MSW-4800F"], sw = newSwitch({ l3: true, mac: swMac(0x20, 0x10), layout: M.layout, model: "MSW-4800F", modelText: M.text, image: M.image }), office = ROUTED.map(function (v) { return v.id; });
  const lines = lock(HOSTS.dist).concat(services(), vlanLines(VLANS), ["spanning-tree vlan 30,31 priority 24576"]);   /* the root for the production VLANs: no core carries them */
  lines.push.apply(lines, trunk("te0/47", office, DESC.core1));
  lines.push.apply(lines, trunk("te0/48", office, DESC.core2));
  closets().switches.forEach(function (x) { lines.push.apply(lines, trunk(x.distPort.toLowerCase(), allowedOf(x.closet), x.host)); });
  PROD.forEach(function (v, i) { const n = "gi0/" + (1 + i); lines.push("interface " + n, "description " + DIST_COPPER["Gi0/" + (1 + i)].desc, "switchport mode access", "switchport access vlan " + v.id, "switchport nonegotiate", "exit"); });
  lines.push("interface gi0/3", "description " + DIST_COPPER["Gi0/3"].name, "switchport mode access", "switchport access vlan 70", "switchport nonegotiate", "spanning-tree portfast", "exit");
  lines.push.apply(lines, trunk("gi0/4", DIST_COPPER["Gi0/4"].trunk, DIST_COPPER["Gi0/4"].name));
  lines.push("interface vlan 10", "description NET-MGMT", "ip address " + MGMT.dist + " " + B2.mask, "no shutdown", "exit", "ip default-gateway " + ip(10, 1));
  const n = closets().switches.length, spare = []; for (let k = n + 1; k <= 46; k++) spare.push("te0/" + k);
  lines.push.apply(lines, park(spare));
  return run(sw, lines);
}
/* a closet switch (b2idf.js): its locks and services as every switch has them, then its own ports */
function closetSwitch(x) {
  const M = MODELS[x.model], sw = newSwitch({ l3: M.l3, mac: swMac(0x50 + x.closet.n, x.s), layout: M.layout, model: x.model, modelText: M.text, image: M.image, poeBudget: M.poeBudget });
  run(sw, lock(x.host).concat(services(), closetLines(x, function (ids) { return vlanLines(VLANS.filter(function (v) { return ids.indexOf(v.id) >= 0; })); })));
  sw.snoopBind = bindingsOf(x);   /* what its DHCP snooping has seen: the computers' and phones' leases */
  return sw;
}
/* a data-centre switch: n is 1 or 2 */
function dc(n) {
  const id = "dc" + n, me = { 1: 2, 2: 3 }[n], sw = newSwitch({ l3: true, mac: swMac(0x30, n) }), mine = LINKS.filter(function (l) { return l.b === id; }), ids = DC_VLANS.map(function (v) { return v.id; });
  const lines = lock(HOSTS[id]).concat(services(), ["ip routing"], vlanLines(DC_VLANS));
  lines.push.apply(lines, trunk("gi0/21 - 22", ids, DESC[n === 1 ? "dc2" : "dc1"]));
  lines.push("interface range gi0/21 - 22", "channel-group 1 mode active", "exit");
  mine.forEach(function (l) { lines.push.apply(lines, routedPort(l.bp, DESC[l.a], l.ib)); });
  DC_VLANS.forEach(function (v) {
    lines.push("interface vlan " + v.id, "description " + v.name, "ip address " + ip(v.id, me) + " " + B2.mask, "standby " + v.id + " ip " + ip(v.id, 1));
    if ((n === 1) === (v.id % 2 === 0)) lines.push("standby " + v.id + " priority 110", "standby " + v.id + " preempt");
    lines.push("no shutdown", "exit");
  });
  lines.push("router ospf 1", "router-id " + lk(250 + n), "passive-interface default", "no passive-interface gi0/23", "no passive-interface gi0/24", "network 10." + B2.b + ".0.0 0.0.255.255 area 0", "exit");
  const used = [21, 22, 23, 24];
  if (n === 1) { used.push(+INFRA.port); lines.push("interface gi0/" + INFRA.port, "description " + INFRA.host.toUpperCase(), "switchport mode access", "switchport access vlan 110", "switchport nonegotiate", "spanning-tree portfast", "spanning-tree bpduguard enable", "no shutdown", "exit"); }
  lines.push.apply(lines, park(spareOf(used)));
  return run(sw, lines);
}
/* the firewalls: their own command line (nameif, security level, route) */
function firewall(id, ifs, routes, extra) {
  const fw = newFirewall({ mac: "00a0.c9" + (id === "fwedge" ? "20" : "21") + ".0001" }), S = session(fw);
  const lines = ["", "enable", "configure terminal", "hostname " + HOSTS[id], "enable password " + SECRET];
  ifs.forEach(function (f) { lines.push("interface " + f.port, "description " + f.desc, "nameif " + f.name, "security-level " + f.sec, "ip address " + f.ip + " " + f.mask, "no shutdown", "exit"); });
  routes.forEach(function (r) { lines.push("route " + r); });
  lines.push("ntp server " + SERVICES.ntp + " source " + ifs.find(function (f) { return /^(inside|office)$/.test(f.name); }).name);   /* time from kd-infra-01, sent from the side that faces it */
  lines.push("policy-map global_policy", "class inspection_default", "inspect icmp", "exit", "exit");   /* pings answered back through it, as the department's monitoring needs */
  lines.push.apply(lines, extra || []);
  lines.push("end", "write memory", "");
  lines.forEach(function (l) { typed(S, l); });
  return fw;
}

/* the production firewall's rules (slice 2): the floor may reach the Linewright MES server and the site's time and nothing else, every
   other try logged (the rule that stopped IR-2026-118's beaconing terminal); from the office side, only the MES server may reach the line
   controllers, on Modbus/TCP (502): the control the CIO and CISO accepted the controllers' risk on */
export const MES = { ip: ip(123, 20), what: "the Linewright MES server (Rivermark's virtual servers, VLAN 123)" };
const PROD_RULES = [
  "access-list PROD-OUT extended permit tcp " + net24(30) + " " + B2.mask + " host " + MES.ip + " eq https",
  "access-list PROD-OUT extended permit udp " + net24(30) + " " + B2.mask + " host " + SERVICES.ntp + " eq ntp",
  "access-list PROD-OUT extended deny ip any any log", "access-group PROD-OUT in interface prodwired",
  "access-list WIFI-OUT extended permit tcp " + net24(31) + " " + B2.mask + " host " + MES.ip + " eq https",
  "access-list WIFI-OUT extended deny ip any any log", "access-group WIFI-OUT in interface prodwifi",
  "access-list OFFICE-IN extended permit tcp host " + MES.ip + " " + net24(30) + " " + B2.mask + " eq 502",
  "access-group OFFICE-IN in interface office", "access-group OFFICE-IN in interface office2"];
/* the edge router (BR-4200): both lines, the translation onto Kedalion's block, BGP to both providers (Crosswater preferred by weight) */
function edgeRouter() {
  const rt = newRouter({ mac: swMac(0x40, 1) }), X = EDGE.xw, H = EDGE.hc, K = EDGE.block, S = session(rt);
  const lines = ["", "enable", "configure terminal"].concat(lock(HOSTS.edge, true), [
    "interface " + X.port, "description " + X.name.toUpperCase().replace(/ /g, "-"), "ip address " + X.ours + " " + X.mask, "ip nat outside", "no shutdown", "exit",
    "interface " + H.port, "description " + H.name.toUpperCase().replace(/ /g, "-"), "ip address " + H.ours + " " + H.mask, "ip nat outside", "no shutdown", "exit",
    "interface " + EDGE.inside.port, "description FW-EDGE", "ip address " + EDGE.inside.ours + " " + B2.M30, "ip nat inside", "no shutdown", "exit",
    "access-list 1 permit 10." + B2.b + ".0.0 0.0.255.255", "access-list 1 permit 10.10.0.0 0.0.255.255",
    "ip route " + K.net + " " + K.mask + " Null0", "ip route 10." + B2.b + ".0.0 255.255.0.0 " + EDGE.inside.fw, "ip route 10.10.0.0 255.255.0.0 " + EDGE.inside.fw,
    "ip nat pool " + EDGE.pool + " " + K.first + " " + K.last + " netmask " + K.mask, "ip nat inside source list 1 pool " + EDGE.pool + " overload",
    "router bgp " + EDGE.as, "neighbor " + X.peer + " remote-as " + X.as, "neighbor " + H.peer + " remote-as " + H.as, "network " + K.net + " mask " + K.mask, "neighbor " + X.peer + " weight " + EDGE.weight, "exit",
    "ntp server " + SERVICES.ntp, "logging host " + SERVICES.syslog, "end", "copy running-config startup-config", ""]);
  lines.forEach(function (l) { typed(S, l); });
  return rt;
}
/* the infrastructure server, set up as the department runs it: chrony from the public pool, serving every Kedalion network; rsyslog taking
   UDP 514 */
function infraServer() {
  const chrony = SV.CHRONY_DEFAULT.replace(/\n# Allow NTP client access from local network\.\n#allow[^\n]*/, "") + "\n# Kedalion: serve time to every network on the site\nallow 10." + B2.b + ".0.0/16\nallow 10.10.0.0/16\n";
  const rsys = SV.RSYSLOG_DEFAULT.replace('#module(load="imudp")', 'module(load="imudp")').replace('#input(type="imudp" port="514")', 'input(type="imudp" port="514")');
  const since = { day: "Dec 21", hms: "06:02:11", s: 6 * 3600 + 2 * 60 + 11 - 7 * 86400 }   /* a week before the chair's 10:42:07 on 28 December */, at = "Dec 21 06:01";
  const mac = "3c:ec:ef:20:6e:01";
  return { id: INFRA.id, kind: "server", label: "Infrastructure server", sub: INFRA.ip, model: "RK-2650", on: true, os: "linux", host: INFRA.host,
    ifaces: [{ name: "eno1", type: "eth", port: "eno1", mac: mac, desc: "Gigabit Ethernet port 1", cfg: { mode: "static", ip: INFRA.ip, mask: B2.mask, gw: ip(110, 1), dns: SERVICES.dns.slice() }, lease: null, apipa: null, mtu: 1500 }],
    lx: { users: {}, netplan: { eno1: { addr: INFRA.ip + "/24", gw: ip(110, 1), dns: SERVICES.dns.slice() } },
      files: { [SV.CHRONY_CONF]: { text: chrony, at: at }, [SV.RSYSLOG_CONF]: { text: rsys, at: at } },
      svc: { chrony: { state: "active", enabled: true, since: since, pid: 902, run: Object.assign({ text: chrony }, SV.parseChrony(chrony)), journal: [] },
        rsyslog: { state: "active", enabled: true, since: since, pid: 881, run: Object.assign({ text: rsys }, SV.parseRsyslog(rsys)), journal: [] } },
      syslog: [] } };
}

/* the whole of Building 2's MDF as a network the engine can run */
export function makeB2() {
  const L = function (a, b) { return LINKS.find(function (l) { return l.a === a && l.b === b; }); };
  const e1 = L("fwedge", "core1"), e2 = L("fwedge", "core2"), p1 = L("core1", "fwprod"), p2 = L("core2", "fwprod");
  const fwedge = firewall("fwedge", [
    { port: "GigabitEthernet0/0", desc: "KD-B2-EDGE", name: "outside", sec: 0, ip: EDGE.inside.fw, mask: B2.M30 },
    { port: "GigabitEthernet0/1", desc: "KD-B2-CORE1", name: "inside", sec: 100, ip: e1.ia, mask: B2.M30 },
    { port: "GigabitEthernet0/2", desc: "KD-B2-CORE2", name: "inside2", sec: 100, ip: e2.ia, mask: B2.M30 }
  ], ["outside 0.0.0.0 0.0.0.0 " + EDGE.inside.ours, "inside 10.20.0.0 255.255.0.0 " + e1.ib, "inside2 10.20.0.0 255.255.0.0 " + e2.ib + " 2",
    "inside 10.10.0.0 255.255.0.0 " + e1.ib, "inside2 10.10.0.0 255.255.0.0 " + e2.ib + " 2"],   /* Building 1 (slice 3), through the same cores */
  /* the one conversation the outside may start: the edge router's time and logs, to the infrastructure server and nowhere else */
  ["access-list OUTSIDE-IN extended permit udp host " + EDGE.inside.ours + " host " + INFRA.ip + " eq ntp", "access-list OUTSIDE-IN extended permit udp host " + EDGE.inside.ours + " host " + INFRA.ip + " eq syslog",
    "access-group OUTSIDE-IN in interface outside"]);
  const fwprod = firewall("fwprod", [
    { port: "GigabitEthernet0/0", desc: "KD-B2-CORE1", name: "office", sec: 50, ip: p1.ib, mask: B2.M30 },
    { port: "GigabitEthernet0/1", desc: "KD-B2-CORE2", name: "office2", sec: 50, ip: p2.ib, mask: B2.M30 },
    { port: "GigabitEthernet0/2", desc: "PROD-WIRED", name: "prodwired", sec: 100, ip: ip(30, 1), mask: B2.mask },
    { port: "GigabitEthernet0/3", desc: "PROD-WIFI", name: "prodwifi", sec: 100, ip: ip(31, 1), mask: B2.mask }
  ], ["office 0.0.0.0 0.0.0.0 " + p1.ia, "office2 0.0.0.0 0.0.0.0 " + p2.ia + " 2"], PROD_RULES);
  /* the cores' and the distribution switch's fibre: 1000BASE-SX modules in the SFP slots (the MSW-3900X's slots take 1 Gb/s modules), OM3 multimode between them in the MDF's racks */
  const distSlots = function () { const o = { "Te0/47": SR, "Te0/48": SR }; closets().switches.forEach(function (x) { o[x.distPort] = SR; }); return o; };
  const SR = "1000BASE-SX", swd = function (id, label, sub, sw, sfp) { return Object.assign({ id: id, kind: "mswitch", label: label, sub: sub, on: true, mac: sw.mac, sw: sw }, sfp ? { sfp: sfp } : {}); };
  const devices = {
    core1: swd("core1", "Core switch 1", "MSW-3900X", core(1), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }), core2: swd("core2", "Core switch 2", "MSW-3900X", core(2), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }),
    dist: Object.assign(swd("dist", "Distribution switch", "MSW-4800F", dist(), distSlots()), { attached: distAttached() }),
    dc1: swd("dc1", "Data-centre switch 1", "MSW-3900X", dc(1)), dc2: swd("dc2", "Data-centre switch 2", "MSW-3900X", dc(2)),
    fwedge: { id: "fwedge", kind: "brouter", fw: true, label: "Edge firewall", sub: "FW-2110", on: true, sw: fwedge },
    fwprod: { id: "fwprod", kind: "brouter", fw: true, label: "Production firewall", sub: "FW-2110", on: true, sw: fwprod },
    edge: { id: "edge", kind: "brouter", label: "Edge router", sub: "BR-4200", on: true, sw: edgeRouter() },
    ontxw: { id: "ontxw", kind: "ont", isp: "isp", label: "Crosswater Fiber's fibre terminal", sub: EDGE.xw.term, on: true },
    cmhc: { id: "cmhc", kind: "ont", isp: "isp2", label: "Halloway Cable's modem (bridged)", sub: EDGE.hc.term, on: true },
    [INFRA.id]: infraServer()
  };
  closets().switches.forEach(function (x) { devices[x.id] = Object.assign(swd(x.id, x.closet.name + " switch " + x.s, x.model, closetSwitch(x), { [x.uplink]: SR }), { attached: attachedOf(x), closet: x.closet }); });
  /* every device last restarted in the November maintenance window (Sunday 15 November 2026, 06:02), six weeks before the chair's
     10:42 on 28 December */
  /* each switch's serial number, as on its label (the engine leaves it blank) */
  Object.keys(devices).forEach(function (id, i) { const x = devices[id]; if (x.kind === "mswitch") x.sw.serial = "KDN" + (2614 + (i % 9)) + "A" + String(4000 + ((i * 7919) % 6000)).padStart(4, "0"); });
  Object.keys(devices).forEach(function (id) { const x = devices[id]; if (!x.sw) return; x.sw.uptimeFixed = x.fw ? "43 days 4 hours" : "6 weeks, 1 day, 4 hours, 40 minutes"; });
  const cab = function (id, a, ap, b, bp, kind) { const c = { id: id, kind: kind || "cat6", a: { dev: a, port: ap, seated: true }, b: { dev: b, port: bp, seated: true }, cond: "good", length: 3 };
    if (kind === "fibre") Object.assign(c, { fiber: "MMF", jacket: "OM3 50/125 µm MULTIMODE", polarity: "ab" }); return c; };
  const cables = [cab("c-core-21", "core1", "21", "core2", "21"), cab("c-core-22", "core1", "22", "core2", "22"), cab("c-dc-21", "dc1", "21", "dc2", "21"), cab("c-dc-22", "dc1", "22", "dc2", "22"),
    cab("c-core1-dist", "core1", "SFP1", "dist", "Te0/47", "fibre"), cab("c-core2-dist", "core2", "SFP1", "dist", "Te0/48", "fibre"),
    cab("c-dist-prod30", "dist", "Gi0/1", "fwprod", "Gi0/2"), cab("c-dist-prod31", "dist", "Gi0/2", "fwprod", "Gi0/3")];
  /* each closet switch's fibre home run to the MDF, OM3 multimode in the risers: its length as the cable survey measured it */
  closets().switches.forEach(function (x) { const c = cab("c-" + x.id, x.id, x.uplink, "dist", x.distPort, "fibre"); c.length = 40 + ((x.closet.n * 37 + x.s * 11) % 110); cables.push(c); });
  LINKS.forEach(function (l, i) { cables.push(cab("c-link-" + i, l.a, l.ap, l.b, l.bp)); });
  cables.push(cab("c-xw", "ontxw", "ETH", "edge", "Gi0/0"), cab("c-hc", "cmhc", "ETH", "edge", "Gi0/1"), cab("c-edge-fw", "edge", "Gi0/2", "fwedge", "Gi0/0"), cab("c-infra", INFRA.id, "eno1", "dc1", INFRA.port));
  const rooms = {}, roomNames = { mdf: "MDF (Building 2)" }; Object.keys(devices).forEach(function (id) { const x = devices[id]; rooms[id] = x.closet ? "idf" + String(x.closet).padStart(2, "0") : "mdf"; });
  CLOSETS.forEach(function (c) { roomNames["idf" + String(c.n).padStart(2, "0")] = c.name + " (Building 2)"; });
  /* slice 3: Building 1's MDF, typed the same way, with Building 2's own helpers */
  const B1N = buildB1({ lock: lock, services: services, vlanLines: vlanLines, trunk: trunk, park: park, routedPort: routedPort, run: run, typed: typed, swMac: swMac, SECRET: SECRET });
  devices.core1.sfp.SFP2 = devices.core2.sfp.SFP2 = "1000BASE-LX";
  Object.keys(B1N.devices).forEach(function (id) { const x = devices[id] = B1N.devices[id]; if (!x.sw) return; x.sw.uptimeFixed = x.fw ? "43 days 4 hours" : "6 weeks, 1 day, 4 hours, 40 minutes";
    if (x.kind === "mswitch") x.sw.serial = "KDN2622B" + String(5000 + ((B1_IDS.indexOf(id) * 7919) % 4000)).padStart(4, "0"); });
  cables.push.apply(cables, B1N.cables); Object.assign(rooms, B1N.rooms); Object.assign(roomNames, B1N.roomNames);
  const prov = function (P) { return { name: P.name, up: true, outage: false, gw: P.peer, core: P.core, peer: P.peer, cust: P.ours, mask: P.mask, dns: [],
    bgp: { as: P.as, peer: P.peer, rid: P.core, cust: P.ours, custAs: EDGE.as } }; };
  return { seed: 2, site: "chaos-b2", isp: prov(EDGE.xw), isp2: prov(EDGE.hc), isp3: B1N.isp3,
    date: { day: "Dec 28", dow: "Mon", year: "2026" }, setupAt: "Dec 21 06:01", portPaths: true, devices: devices, cables: cables, neighbours: [], ports: {}, rooms: rooms, roomNames: roomNames, extra: { build: true } };
}

/* a read-only look at a switch, router or firewall, as the CIO's chair has it: signed in through Strongroom PAM with a view-only account,
   so show commands work and nothing can be changed (changes go to the change board). Wired as E4's consoles are (its js/net/cmd.js): the
   device's own view of the network, and a ping that reaches what answers (Windows computers don't, by default) */
const CHANGES = /^\s*(conf|configure|copy|write|wr\b|reload|erase|delete|clear|debug|undebug|no\b|crypto|tclsh|format|send|setup|terminal|test|traceroute|telnet|ssh)\b/i;
export const READ_ONLY = ["% Read-only session: the CIO's chair looks but doesn't change.", "  Changes go through the change board, with a request, a rollback plan and an approval."];
const syncOf = function (sim, id) { return sim.d[id].kind === "brouter" ? sim.syncRouter(id) : sim.syncSwitch(id); };
/* what's plugged into the closets isn't a host in the engine (slice 2): an address of one answers a ping when the route gets as far as
   its network (the last router asking ARP for it), a layer 2 path joins that router to the closet switch in the device's VLAN, its port is
   up, and the device answers pings at all (a Windows desk computer doesn't, by default) */
let STUB_IPS = null;
export function stubAt(addr) {
  if (!STUB_IPS) { STUB_IPS = {}; closets().switches.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; STUB_IPS[p.ip] = { sw: x.id, port: n, vlan: p.vlan, kind: p.kind, name: p.name }; if (p.phone) STUB_IPS[p.phone.ip] = { sw: x.id, port: n, vlan: 70, kind: "phone", name: p.phone.name }; }); });
    ["Gi0/3", "Gi0/4"].forEach(function (n) { const p = DIST_COPPER[n]; STUB_IPS[p.ip] = { sw: "dist", port: n, vlan: p.vlan, kind: p.kind, name: p.name }; });
    /* Building 1's closets (slice 4): every device with an address, and its wireless controller */
    closets1().switches.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; STUB_IPS[p.ip] = { sw: x.id, port: n, vlan: p.vlan, kind: p.kind, name: p.name }; if (p.phone) STUB_IPS[p.phone.ip] = { sw: x.id, port: n, vlan: 70, kind: "phone", name: p.phone.name }; }); });
    STUB_IPS[DIST1_COPPER["Gi0/1"].ip] = { sw: "b1dist", port: "Gi0/1", vlan: 10, kind: "wlc", name: DIST1_COPPER["Gi0/1"].name }; }
  return STUB_IPS[addr] || null;
}
export function stubAnswers(sim, from, addr) {
  const t = stubAt(addr); if (!t) return null;
  const r = sim.route(from, addr); if (!(r.fail === "no-reply" && r.why === "arp") && !(r.fail === "host-unreachable" && r.next === addr)) return false;   /* asked for by the last router, or by a switch on the same network */
  const owner = r.at || from, x = sim.d[t.sw], view = Object.assign({}, x.sw, { links: sim.switchLinks(t.sw) });
  if (!portUp(view, swPort(t.port)) || !sim.l2Path(sim.vnode(owner, t.vlan), sim.vnode(t.sw, t.vlan))) return false;
  return !!GEAR[t.kind].answers;
}
const reachFrom = function (sim, id) { return function (to) { const st = stubAnswers(sim, id, to); if (st !== null) return st; const r = sim.route(id, to); if (r.fail) return false; if (r.local || r.routed) { const k = sim.d[r.owner[0]].kind; return !(k === "pc" || k === "laptop"); } return !!(r.internet || r.modem); }; };
export function viewSession(sim, id) {
  const x = sim.d[id]; syncOf(sim, id);
  const S = session(x.sw, { via: "vty", reach: reachFrom(sim, id), live: x.kind === "brouter" ? sim.rtLive(id) : sim.swLive(id) }); S.mode = "priv"; S.pending = null; S.fresh = false;
  const host = function () { return S.sw.hostname + "#"; };
  return {
    prompt: host,
    run: function (line) {
      if (CHANGES.test(line)) return { out: READ_ONLY.slice(), prompt: host() };
      if (/^\s*(exit|logout|quit|disable|end)\s*$/i.test(line)) return { out: ["% Stay signed in: pick another device to leave this one."], prompt: host() };
      syncOf(sim, id);
      const r = exec(S, line); S.mode = "priv"; S.pending = null; return { out: r.out || [], prompt: host() };
    }
  };
}
/* the infrastructure server's shell, read-only too: signed in as the network team's account through Strongroom PAM (so sudo asks no
   password), every command that looks allowed; anything that edits, restarts, deletes, reboots or sets is refused before it runs */
const LX_CHANGES = new RegExp([
  "^\\s*(sudo\\s+(-\\S+\\s+)*)?(nano|vi|vim|editor|rm|rmdir|mv|cp|tee|touch|mkdir|ln|reboot|shutdown|poweroff|halt|kill|killall|pkill|passwd|useradd|userdel|usermod|groupadd|chmod|chown|apt|apt-get|dpkg|snap|dhcpd|su|crontab|hostnamectl|sed|truncate|dd)\\b",
  "^\\s*sudo\\s+(-[is]|--login|--shell)\\b",
  "^\\s*(sudo\\s+)?timedatectl\\s+set-",
  "^\\s*(sudo\\s+)?netplan\\s+(apply|try|generate|set)\\b",
  "^\\s*(sudo\\s+)?systemctl\\s+(start|stop|restart|reload|enable|disable|mask|unmask|daemon-reload|kill|isolate|reboot|poweroff)\\b",
  "^\\s*(sudo\\s+)?service\\s+\\S+\\s+(start|stop|restart|reload|force-reload)\\b",
  "^\\s*(sudo\\s+)?ip\\b.*\\b(set|add|del|delete|change|replace|flush|append)\\b",
  "^\\s*(sudo\\s+)?chronyc\\s+(makestep|settime|burst|add|delete|allow|deny|offline|online|local|manual|reselect|reload|shutdown|dump|writertc|trimrtc|cyclelogs)\\b",
  "^\\s*(sudo\\s+)?journalctl\\b.*--(vacuum|rotate|flush)",
  "^\\s*(sudo\\s+)?ethtool\\s+-[sKGAEeLf]\\b", ">", "\\|\\s*(sudo\\s+)?tee\\b"
].join("|"), "i");
export const READ_ONLY_LX = ["Read-only session: the CIO's chair looks but doesn't change.", "Changes go through the change board, with a request, a rollback plan and an approval."];
export function viewLinux(sim, id) {
  const st = lxStart("ssh", "netops"); st.sudoOk = true;
  const prompt = function () { return lxPrompt(sim, id, st); };
  return {
    prompt: prompt,
    run: function (line) {
      if (LX_CHANGES.test(line)) return { out: READ_ONLY_LX.slice(), prompt: prompt() };
      if (/^\s*(exit|logout|quit)\s*$/i.test(line)) return { out: ["Stay signed in: pick another device to leave this one."], prompt: prompt() };
      const r = lxExec(sim, id, st, line); st.root = false; st.edit = null; return { out: r.out || [], prompt: prompt(), clear: !!r.clear };
    }
  };
}
/* the network as the CIO's chair finds it: running, every clock on NTP. The buffers' lines from being set up (before time came from the
   server, so dated 1 March 1993) are cleared, as the department did once it was in service */
export function makeB2Sim() {
  const sim = new Sim(makeB2()); sim.relink({});
  Object.keys(sim.d).forEach(function (id) { const x = sim.d[id]; if (x.sw && (x.kind === "mswitch" || x.kind === "brouter")) { x.sw.logbuf = []; x.sw.logq = []; x.sw.logSent = {}; } });
  return sim;
}
