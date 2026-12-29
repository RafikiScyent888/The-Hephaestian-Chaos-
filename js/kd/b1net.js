/* Building 1's MDF as the finished IT department runs it (slice 3, 29 December 2026), built the way Building 2 is: every switch, firewall
   and router starts from its box and is set up by typing its commands into its own command line (js/net, E4's engine), so what a show
   command prints is what the network itself works out. Building 2's builder (b2net.js) calls buildB1 and hands it its own helpers (the
   same locks, services and trunks every Kedalion device has), so this file imports nothing from it.

   What's in it, from the owner's notes (22 December 2026: "45 vlans ... 1 standing building with it split in half; need 2 antennas to
   control one way drones on one half; the other half is starlink; I have over 273 IP cameras on 6 NVR's ... that is just building 1")
   and the plan's settled questions (24 December: Harrowgate owns the drone antennas and Kedalion the network they plug into; Corvus
   Orbital, in place of Starlink, is a backup line behind the provider's shared address), with these design choices of slice 3, shown to
   the owner in its preview (change any with the owner's word):
   - two tenants, kept apart: Harrowgate Aerial Systems (defence contracts, controlled unclassified information) and Prairie Point
     Systems (AI servers and data-centre hardware). Each half's VLANs are gatewayed by its own pair of layer 3 switches (MSW-3900X) behind
     its own firewall (FW-2110), so neither half's traffic ever crosses the other's gateway, and every conversation in from outside a half
     crosses its firewall from security level 0 to 100, where only what its rules allow gets in;
   - Building 1's two core switches (MSW-3900X) gateway Kedalion's own nine VLANs here (management, the five camera and door networks,
     IT, voice, guest) with standby, even VLANs led by core 1 as in Building 2, and reach Building 2's cores over two single-mode fibre
     runs (1000BASE-LX, OS2) by different ducts; OSPF area 0 across the site, so the data centre and the internet edge are learned;
   - the distribution switch (MSW-4800F), layer 2: a trunk to each core and to each tenant's two switches, and since slice 4 to each of
     the twelve closets' 34 switches (Te0/1 to 34: b1idf.js), and Building 1's wireless controller on Gi0/1;
   - the backup line: Corvus Orbital's satellite kit (OT-450) on the roof of Prairie Point's half, its router in bypass mode (so the
     department's own router holds the address the service hands out, from the shared range 100.64.0.0/10), an edge router (BR-4200)
     translating Building 1's addresses onto it, and a firewall (FW-2110) inside it. The cores' way out to it is a floating static route
     (distance 250): used only if both fibre runs to Building 2 are down, when OSPF's default from Building 2 goes away.
   Every VLAN's number is its subnet's third octet: VLAN 97 is 10.10.97.0/24. Routed links are /30s from 10.10.255.0/24. */
import { newSwitch, session, exec } from "../net/swcli.js";
import { newFirewall } from "../net/fwcli.js";
import { newRouter } from "../net/rtcli.js";
import { MODELS, bindingsOf } from "./b2idf.js";
import { closets1, closetLines1, attachedOf1, distAttached1, DIST1_COPPER, allowedOf1 } from "./b1idf.js";

export const B1 = { b: 10, mask: "255.255.255.0", M30: "255.255.255.252" };
const ip = function (v, h) { return "10." + B1.b + "." + v + "." + h; };
const net24 = function (v) { return "10." + B1.b + "." + v + ".0"; };
const lk = function (h) { return "10." + B1.b + ".255." + h; };

/* the two tenants: each half's block of VLANs (and subnets) and its own DC network (b2net.js DC_VLANS) */
export const TENANTS1 = {
  harrowgate: { id: "harrowgate", short: "HAS", name: "Harrowgate Aerial Systems", half: "the antenna half", block: { net: "10.10.96.0", mask: "255.255.224.0", cidr: "10.10.96.0/19" }, dc: 121, mgmt: 96, links: 40, fw: "fwhas", sw: ["hasw1", "hasw2"] },
  prairiepoint: { id: "prairiepoint", short: "PPS", name: "Prairie Point Systems", half: "the satellite half", block: { net: "10.10.128.0", mask: "255.255.224.0", cidr: "10.10.128.0/19" }, dc: 122, mgmt: 128, links: 48, fw: "fwpps", sw: ["ppsw1", "ppsw2"] }
};
/* the 45 VLANs: Kedalion's nine (on Building 1's cores), then each tenant's eighteen (on its own switches). l2: a network kept apart on
   purpose, with no gateway at all (its own test gear hands out its addresses) */
const K = function (id, name, what, net) { return { id: id, name: name, what: what, net: net, owner: "kedalion" }; };
const T = function (t, id, name, what, extra) { return Object.assign({ id: id, name: name, what: what, net: "tenant", owner: t }, extra || {}); };
export const VLANS1 = [
  K(10, "NET-MGMT", "Building 1's own switches, the closets' switches and the access points: their management addresses", "management"),
  K(50, "CAM-HAS", "Cameras inside Harrowgate's half", "security"),
  K(51, "CAM-EXT", "Cameras outside: the car parks, the loading bays and the fence line", "security"),
  K(52, "DOOR-ACCESS", "Door controllers (AXR-8) and badge readers (PR-300)", "security"),
  K(53, "CAM-PPS", "Cameras inside Prairie Point's half", "security"),
  K(54, "CAM-RANGE", "The drone test range's cameras: PTZ cameras to follow a flight, bullets along the range", "security"),
  K(62, "IT", "Kedalion IT's desks in Building 1", "office"),
  K(70, "VOICE", "KD-210 desk phones, registered to the PX-3200 in Building 2", "office"),
  K(80, "GUEST-WIFI", "Visitors' wireless: the internet only", "guest"),
  T("harrowgate", 96, "HAS-NET-MGMT", "Harrowgate's two switches: their management addresses, behind its firewall"),
  T("harrowgate", 97, "HAS-OFFICE-WIRED", "Office desks"),
  T("harrowgate", 98, "HAS-OFFICE-WIFI", "Office wireless for company devices"),
  T("harrowgate", 99, "HAS-ENGINEERING", "Airframe and avionics engineers' workstations"),
  T("harrowgate", 100, "HAS-CUI", "The enclave for controlled unclassified information: contract drawings and test reports (NIST SP 800-171)"),
  T("harrowgate", 101, "HAS-FLIGHT-OPS", "The ground control stations (GCS-910, GCS-400) running Tetherline"),
  T("harrowgate", 102, "HAS-TELEMETRY", "Flight data recorded from every test flight"),
  T("harrowgate", 103, "HAS-RANGE", "The test range's own gear: its weather station and range-safety displays"),
  T("harrowgate", 104, "HAS-ASSEMBLY", "The drone assembly line's wired benches"),
  T("harrowgate", 105, "HAS-ASSEMBLY-WIFI", "The assembly line's scanners and tablets"),
  T("harrowgate", 106, "HAS-FIRMWARE", "The benches that load signed firmware into each drone"),
  T("harrowgate", 107, "HAS-QUALITY", "Inspection and test records"),
  T("harrowgate", 108, "HAS-STORES", "Stores and shipping"),
  T("harrowgate", 109, "HAS-FINANCE", "Harrowgate's finance team"),
  T("harrowgate", 110, "HAS-HR", "Harrowgate's HR team"),
  T("harrowgate", 111, "HAS-EXECUTIVE", "Harrowgate's executives"),
  T("harrowgate", 112, "HAS-SECURITY", "The facility security officer's desks (the defence contracts' own security office)"),
  T("harrowgate", 113, "HAS-PRINT", "Harrowgate's printers: controlled unclassified information is printed only here"),
  T("prairiepoint", 128, "PPS-NET-MGMT", "Prairie Point's two switches: their management addresses, behind its firewall"),
  T("prairiepoint", 129, "PPS-OFFICE-WIRED", "Office desks and printers"),
  T("prairiepoint", 130, "PPS-OFFICE-WIFI", "Office wireless for company devices"),
  T("prairiepoint", 131, "PPS-ENGINEERING", "Hardware and firmware engineers"),
  T("prairiepoint", 132, "PPS-PROD-WIRED", "The production lines: CTL-420 controllers and Linewright MES terminals"),
  T("prairiepoint", 133, "PPS-PROD-WIFI", "The production floor's scanners and tablets"),
  T("prairiepoint", 134, "PPS-TEST-BAY-1", "Test bay 1's racks: AI servers under test", { l2: true }),
  T("prairiepoint", 135, "PPS-TEST-BAY-2", "Test bay 2's racks: AI servers under test", { l2: true }),
  T("prairiepoint", 136, "PPS-TEST-BAY-3", "Test bay 3's racks: AI servers under test", { l2: true }),
  T("prairiepoint", 137, "PPS-TEST-BAY-4", "Test bay 4's racks: AI servers under test", { l2: true }),
  T("prairiepoint", 138, "PPS-BMC", "The test servers' management controllers (BMC): power, consoles and sensors"),
  T("prairiepoint", 139, "PPS-BURN-IN", "The burn-in room: racks run flat out for 48 hours before they ship", { l2: true }),
  T("prairiepoint", 140, "PPS-IMAGING", "The imaging servers that load each test server's operating system over the network (PXE)"),
  T("prairiepoint", 141, "PPS-QUALITY", "Inspection and test records"),
  T("prairiepoint", 142, "PPS-SHIPPING", "Packing and shipping"),
  T("prairiepoint", 143, "PPS-FINANCE", "Prairie Point's finance team"),
  T("prairiepoint", 144, "PPS-HR", "Prairie Point's HR team"),
  T("prairiepoint", 145, "PPS-EXECUTIVE", "Prairie Point's executives")
];
export const KVLANS1 = VLANS1.filter(function (v) { return v.owner === "kedalion"; });
export const tenantVlans = function (t) { return VLANS1.filter(function (v) { return v.owner === t; }); };

/* the two fibre runs between the buildings (Building 2's cores type their end: b2net.js): each a routed /30, Building 2's end first */
export const UPLINKS = [
  { a: "core1", ap: "26", b: "b1core1", bp: "26", n: 0, duct: "the north duct", length: 380 },
  { a: "core2", ap: "26", b: "b1core2", bp: "26", n: 4, duct: "the south duct", length: 415 }
].map(function (L) { return Object.assign(L, { net: lk(L.n), ia: lk(L.n + 1), ib: lk(L.n + 2), cidr: lk(L.n) + "/30" }); });
/* Building 1's own routed links, each a /30 from 10.10.255.0/24: the end nearer the internet on the first usable address */
export const LINKS1 = [
  { a: "b1core1", ap: "6", b: "fwhas", bp: "Gi0/0", n: 8 }, { a: "b1core2", ap: "6", b: "fwhas", bp: "Gi0/1", n: 12 },
  { a: "b1core1", ap: "7", b: "fwpps", bp: "Gi0/0", n: 16 }, { a: "b1core2", ap: "7", b: "fwpps", bp: "Gi0/1", n: 20 },
  { a: "fwsat", ap: "Gi0/1", b: "b1core1", bp: "8", n: 24 }, { a: "fwsat", ap: "Gi0/2", b: "b1core2", bp: "8", n: 28 },
  { a: "satedge", ap: "Gi0/2", b: "fwsat", bp: "Gi0/0", n: 32 },
  { a: "fwhas", ap: "Gi0/2", b: "hasw1", bp: "23", n: 40 }, { a: "fwhas", ap: "Gi0/3", b: "hasw2", bp: "23", n: 44 },
  { a: "fwpps", ap: "Gi0/2", b: "ppsw1", bp: "23", n: 48 }, { a: "fwpps", ap: "Gi0/3", b: "ppsw2", bp: "23", n: 52 }
].map(function (L) { return Object.assign(L, { net: lk(L.n), ia: lk(L.n + 1), ib: lk(L.n + 2), cidr: lk(L.n) + "/30" }); });
/* the satellite line: Corvus Orbital's service, its router in bypass mode, the address it hands out from the shared range set aside for
   providers (RFC 6598), so the line has no public address of its own: nothing outside can start a conversation in */
export const SAT = { name: "Corvus Orbital", cust: "100.79.208.14", mask: "255.192.0.0", peer: "100.64.0.1", kit: "OT-450", port: "GigabitEthernet0/0" };
export const HOSTS1 = { b1core1: "KD-B1-CORE1", b1core2: "KD-B1-CORE2", b1dist: "KD-B1-DIST", hasw1: "KD-B1-HAS-SW1", hasw2: "KD-B1-HAS-SW2", ppsw1: "KD-B1-PPS-SW1", ppsw2: "KD-B1-PPS-SW2",
  fwhas: "KD-B1-FW-HAS", fwpps: "KD-B1-FW-PPS", fwsat: "KD-B1-FW-SAT", satedge: "KD-B1-SAT-EDGE" };
export const MGMT1 = { b1core1: ip(10, 2), b1core2: ip(10, 3), b1dist: ip(10, 4), hasw1: ip(96, 2), hasw2: ip(96, 3), ppsw1: ip(128, 2), ppsw2: ip(128, 3) };
/* the distribution switch's fibre: the cores on Te0/47 and 48, the tenants' switches on Te0/43 to 46 */
export const DIST1 = { b1core1: "Te0/47", b1core2: "Te0/48", hasw1: "Te0/43", hasw2: "Te0/44", ppsw1: "Te0/45", ppsw2: "Te0/46" };
export const B1_IDS = ["b1core1", "b1core2", "b1dist", "hasw1", "hasw2", "ppsw1", "ppsw2", "fwhas", "fwpps", "fwsat", "satedge", "corvus", "satkit"];
const PAM = "10.20.110.40", NMS = "10.20.110.30", NTP = "10.20.110.10", DHCP = "10.20.110.15", DNS = ["10.20.110.11", "10.20.110.12"];

/* what each tenant's firewall lets through. In from the outside (Building 1's cores): only Strongroom PAM's SSH and Soundings NMS's pings
   to its own switches' management network; anything else is dropped and logged. Out from the inside, from its own block only (an
   address from anywhere else is spoofed): its own virtual servers in the data centre, and Kedalion's services every tenant uses
   (DNS, DHCP through its switches' relay, time); nothing else inside the site (no other tenant, here or in Building 2, nor Kedalion's
   own networks), then the internet */
export function tenantRules(t) {
  const T1 = TENANTS1[t], B = T1.block, mg = net24(T1.mgmt);
  return [
    "access-list OUTSIDE-IN extended permit tcp host " + PAM + " " + mg + " " + B1.mask + " eq ssh",
    "access-list OUTSIDE-IN extended permit icmp host " + NMS + " " + mg + " " + B1.mask,
    "access-list OUTSIDE-IN extended deny ip any any log",
    "access-group OUTSIDE-IN in interface outside", "access-group OUTSIDE-IN in interface outside2",
    /* its own two switches' time and logs, sent from their links to the firewall (the address a switch sends from is the way out's) */
    "access-list INSIDE-OUT extended permit udp " + lk(T1.links) + " 255.255.255.248 host " + NTP + " eq ntp",
    "access-list INSIDE-OUT extended permit udp " + lk(T1.links) + " 255.255.255.248 host " + NTP + " eq syslog",
    "access-list INSIDE-OUT extended permit ip " + B.net + " " + B.mask + " 10.20." + T1.dc + ".0 " + B1.mask,
    "access-list INSIDE-OUT extended permit udp " + B.net + " " + B.mask + " host " + DNS[0] + " eq domain",
    "access-list INSIDE-OUT extended permit udp " + B.net + " " + B.mask + " host " + DNS[1] + " eq domain",
    "access-list INSIDE-OUT extended permit udp " + B.net + " " + B.mask + " host " + DHCP + " eq 67",
    "access-list INSIDE-OUT extended permit udp " + B.net + " " + B.mask + " host " + NTP + " eq ntp",
    "access-list INSIDE-OUT extended deny ip any 10.0.0.0 255.0.0.0 log",
    "access-list INSIDE-OUT extended permit ip " + B.net + " " + B.mask + " any",
    "access-list INSIDE-OUT extended deny ip any any log",
    "access-group INSIDE-OUT in interface inside", "access-group INSIDE-OUT in interface inside2"];
}

/* everything Building 1 adds to the site's network. kit: Building 2's helpers (lock, services, vlanLines, trunk, park, routedPort, run,
   typed, swMac, SECRET) */
export function buildB1(kit) {
  const L = function (a, b) { return LINKS1.find(function (l) { return l.a === a && l.b === b; }); };
  const even = function (v) { return v.id % 2 === 0; };
  const sviLines = function (list, me, lead) {
    const out = [];
    list.filter(function (v) { return !v.l2; }).forEach(function (v) {
      out.push("interface vlan " + v.id, "description " + v.name, "ip address " + ip(v.id, me) + " " + B1.mask, "standby " + v.id + " ip " + ip(v.id, 1));
      if (lead === even(v)) out.push("standby " + v.id + " priority 110", "standby " + v.id + " preempt");
      if (v.net !== "management" && v.net !== "security" && !/NET-MGMT$/.test(v.name)) out.push("ip helper-address " + DHCP);
      out.push("no shutdown", "exit");
    });
    return out;
  };
  const stp = function (ids, first) { const lead = ids.filter(function (v) { return first ? v % 2 === 0 : v % 2 !== 0; }), back = ids.filter(function (v) { return lead.indexOf(v) < 0; });
    return (lead.length ? ["spanning-tree vlan " + lead.join(",") + " priority 24576"] : []).concat(back.length ? ["spanning-tree vlan " + back.join(",") + " priority 28672"] : []); };
  const cost = function (port, c) { return ["interface gi0/" + port, "ip ospf cost " + c, "exit"]; };

  /* Building 1's core switches */
  function core(n) {
    const id = "b1core" + n, me = { 1: 2, 2: 3 }[n], sw = newSwitch({ l3: true, mac: kit.swMac(0x10, n) }), ids = KVLANS1.map(function (v) { return v.id; });
    const lines = kit.lock(HOSTS1[id]).concat(kit.services(), ["ip routing"], kit.vlanLines(KVLANS1), stp(ids, n === 1));
    lines.push.apply(lines, kit.trunk("gi0/21 - 22", ids, HOSTS1[n === 1 ? "b1core2" : "b1core1"]));
    lines.push("interface range gi0/21 - 22", "channel-group 1 mode active", "exit");
    lines.push.apply(lines, kit.trunk("gi0/25", ids, HOSTS1.b1dist));
    const up = UPLINKS.find(function (u) { return u.b === id; });
    lines.push.apply(lines, kit.routedPort(up.bp, n === 1 ? "KD-B2-CORE1" : "KD-B2-CORE2", up.ib));
    LINKS1.filter(function (l) { return l.a === id || l.b === id; }).forEach(function (l) { const a = l.a === id; lines.push.apply(lines, kit.routedPort(a ? l.ap : l.bp, HOSTS1[a ? l.b : l.a], a ? l.ia : l.ib)); });
    lines.push.apply(lines, sviLines(KVLANS1, me, n === 1));
    /* the tenants' firewalls never carry Kedalion's own traffic between the cores: their links cost 100, the cores' own adjacency over
       VLAN 10 costs 1 */
    lines.push.apply(lines, cost("6", 100).concat(cost("7", 100)));
    lines.push("router ospf 1", "router-id " + lk(240 + n), "passive-interface default", "no passive-interface gi0/26", "no passive-interface gi0/6", "no passive-interface gi0/7", "no passive-interface vlan10",
      "network 10." + B1.b + ".0.0 0.0.255.255 area 0", "exit");
    const sat = L("fwsat", id);
    lines.push("ip route 0.0.0.0 0.0.0.0 " + sat.ia + " 250");   /* the backup way out: the satellite, only while OSPF has no default */
    lines.push.apply(lines, kit.park([1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 24]));
    return kit.run(sw, lines);
  }
  /* the distribution switch: layer 2 only, its management address on VLAN 10 */
  function dist() {
    const M = MODELS["MSW-4800F"], sw = newSwitch({ l3: true, mac: kit.swMac(0x10, 0x10), layout: M.layout, model: "MSW-4800F", modelText: M.text, image: M.image });
    const lines = kit.lock(HOSTS1.b1dist).concat(kit.services(), kit.vlanLines(VLANS1));
    lines.push.apply(lines, kit.trunk("te0/47", KVLANS1.map(function (v) { return v.id; }), HOSTS1.b1core1));
    lines.push.apply(lines, kit.trunk("te0/48", KVLANS1.map(function (v) { return v.id; }), HOSTS1.b1core2));
    Object.keys(TENANTS1).forEach(function (t) { TENANTS1[t].sw.forEach(function (s) { lines.push.apply(lines, kit.trunk(DIST1[s].toLowerCase(), tenantVlans(t).map(function (v) { return v.id; }), HOSTS1[s])); }); });
    /* slice 4: each closet switch's run, its trunk carrying only that closet's VLANs; the wireless controller, its clients' VLANs */
    closets1().switches.forEach(function (x) { lines.push.apply(lines, kit.trunk(x.distPort.toLowerCase(), allowedOf1(x.closet), x.host)); });
    lines.push.apply(lines, kit.trunk("gi0/1", DIST1_COPPER["Gi0/1"].trunk, DIST1_COPPER["Gi0/1"].name));
    lines.push("interface vlan 10", "description NET-MGMT", "ip address " + MGMT1.b1dist + " " + B1.mask, "no shutdown", "exit", "ip default-gateway " + ip(10, 1));
    const spare = []; for (let k = closets1().switches.length + 1; k <= 42; k++) spare.push("te0/" + k); for (let k = 2; k <= 4; k++) spare.push("gi0/" + k);
    lines.push.apply(lines, kit.park(spare));
    return kit.run(sw, lines);
  }
  /* a closet switch (b1idf.js), slice 4: its locks and services as every Kedalion switch has them, then its own ports */
  function closetSwitch(x) {
    const M = MODELS[x.model], sw = newSwitch({ l3: M.l3, mac: kit.swMac(0x60 + x.closet.n, x.s), layout: M.layout, model: x.model, modelText: M.text, image: M.image, poeBudget: M.poeBudget });
    kit.run(sw, kit.lock(x.host).concat(kit.services(), closetLines1(x, function (ids) { return kit.vlanLines(VLANS1.filter(function (v) { return ids.indexOf(v.id) >= 0; })); })));
    sw.snoopBind = bindingsOf(x);   /* what its DHCP snooping has seen: the computers' and phones' leases */
    return sw;
  }
  /* a tenant's own layer 3 switch: n is 1 or 2 */
  function tenantSwitch(t, n) {
    const T1 = TENANTS1[t], id = T1.sw[n - 1], me = { 1: 2, 2: 3 }[n], list = tenantVlans(t), ids = list.map(function (v) { return v.id; });
    const sw = newSwitch({ l3: true, mac: kit.swMac(t === "harrowgate" ? 0x11 : 0x12, n) });
    const lines = kit.lock(HOSTS1[id]).concat(kit.services(), ["ip routing"], kit.vlanLines(list), stp(ids, n === 1));
    lines.push.apply(lines, kit.trunk("gi0/21 - 22", ids, HOSTS1[T1.sw[2 - n]]));
    lines.push("interface range gi0/21 - 22", "channel-group 1 mode active", "exit");
    lines.push.apply(lines, kit.trunk("gi0/25", ids, HOSTS1.b1dist));
    const l = L(T1.fw, id);
    lines.push.apply(lines, kit.routedPort("23", HOSTS1[T1.fw], l.ib));
    lines.push.apply(lines, sviLines(list, me, n === 1));
    lines.push("router ospf 1", "router-id " + lk(240 + (t === "harrowgate" ? 2 : 4) + n), "passive-interface default", "no passive-interface gi0/23", "no passive-interface vlan" + T1.mgmt,
      "network " + T1.block.net + " 0.0.31.255 area 0", "network " + l.net + " 0.0.0.3 area 0", "exit");
    lines.push("ip route 0.0.0.0 0.0.0.0 " + l.ia + " 250");   /* if OSPF's default ever goes, still out through its own firewall */
    const spare = []; for (let k = 1; k <= 20; k++) spare.push(k); spare.push(24);
    lines.push.apply(lines, kit.park(spare));
    return kit.run(sw, lines);
  }
  /* a firewall, typed as Building 2's are: names, levels, addresses, routes, time from kd-infra-01, ICMP inspected, then its rules */
  function firewall(id, mac, ifs, routes, extra, ospf) {
    const fw = newFirewall({ mac: mac }), S = session(fw);
    const lines = ["", "enable", "configure terminal", "hostname " + HOSTS1[id], "enable password " + kit.SECRET];
    ifs.forEach(function (f) { lines.push("interface " + f.port, "description " + f.desc, "nameif " + f.name, "security-level " + f.sec, "ip address " + f.ip + " " + f.mask, "no shutdown", "exit"); });
    routes.forEach(function (r) { lines.push("route " + r); });
    if (ospf) lines.push.apply(lines, ospf);
    lines.push("ntp server " + NTP + " source " + ifs.find(function (f) { return f.ntp; }).name);
    lines.push("policy-map global_policy", "class inspection_default", "inspect icmp", "exit", "exit");
    lines.push.apply(lines, extra || []);
    lines.push("end", "write memory", "");
    lines.forEach(function (l) { kit.typed(S, l); });
    return fw;
  }
  function tenantFirewall(t) {
    const T1 = TENANTS1[t], id = T1.fw, o1 = L("b1core1", id), o2 = L("b1core2", id), i1 = L(id, T1.sw[0]), i2 = L(id, T1.sw[1]);
    return firewall(id, "00a0.c9" + (t === "harrowgate" ? "11" : "12") + ".0001", [
      { port: "GigabitEthernet0/0", desc: "KD-B1-CORE1", name: "outside", sec: 0, ip: o1.ib, mask: B1.M30, ntp: true },
      { port: "GigabitEthernet0/1", desc: "KD-B1-CORE2", name: "outside2", sec: 0, ip: o2.ib, mask: B1.M30 },
      { port: "GigabitEthernet0/2", desc: HOSTS1[T1.sw[0]], name: "inside", sec: 100, ip: i1.ia, mask: B1.M30 },
      { port: "GigabitEthernet0/3", desc: HOSTS1[T1.sw[1]], name: "inside2", sec: 100, ip: i2.ia, mask: B1.M30 }
    ], ["outside 0.0.0.0 0.0.0.0 " + o1.ia + " 250", "outside2 0.0.0.0 0.0.0.0 " + o2.ia + " 251"],   /* floating: OSPF's default comes first */
    tenantRules(t), ["router ospf 1", "router-id " + lk(248 + (t === "harrowgate" ? 1 : 2)), "network " + lk(0) + " 255.255.255.0 area 0", "exit"]);
  }
  /* the satellite line's firewall: nothing may start inward but the edge router's own time and logs, to kd-infra-01 */
  function satFirewall() {
    const i1 = L("fwsat", "b1core1"), i2 = L("fwsat", "b1core2"), o = L("satedge", "fwsat");
    return firewall("fwsat", "00a0.c913.0001", [
      { port: "GigabitEthernet0/0", desc: HOSTS1.satedge, name: "outside", sec: 0, ip: o.ib, mask: B1.M30 },
      { port: "GigabitEthernet0/1", desc: "KD-B1-CORE1", name: "inside", sec: 100, ip: i1.ia, mask: B1.M30, ntp: true },
      { port: "GigabitEthernet0/2", desc: "KD-B1-CORE2", name: "inside2", sec: 100, ip: i2.ia, mask: B1.M30 }
    ], ["outside 0.0.0.0 0.0.0.0 " + o.ia, "inside 10.0.0.0 255.0.0.0 " + i1.ib, "inside2 10.0.0.0 255.0.0.0 " + i2.ib + " 2"],
    ["access-list OUTSIDE-IN extended permit udp host " + o.ia + " host " + NTP + " eq ntp", "access-list OUTSIDE-IN extended permit udp host " + o.ia + " host " + NTP + " eq syslog",
      "access-list OUTSIDE-IN extended deny ip any any log", "access-group OUTSIDE-IN in interface outside"]);
  }
  /* the satellite line's edge router (BR-4200): Building 1's addresses translated onto the one the service hands out */
  function satEdge() {
    const rt = newRouter({ mac: kit.swMac(0x41, 1) }), o = L("satedge", "fwsat"), S = session(rt);
    const lines = ["", "enable", "configure terminal"].concat(kit.lock(HOSTS1.satedge, true), [
      "interface " + SAT.port, "description CORVUS-ORBITAL", "ip address " + SAT.cust + " " + SAT.mask, "ip nat outside", "no shutdown", "exit",
      "interface GigabitEthernet0/2", "description KD-B1-FW-SAT", "ip address " + o.ia + " " + B1.M30, "ip nat inside", "no shutdown", "exit",
      "access-list 1 permit 10." + B1.b + ".0.0 0.0.255.255",
      "ip nat inside source list 1 interface " + SAT.port + " overload",
      "ip route 0.0.0.0 0.0.0.0 " + SAT.peer, "ip route 10.0.0.0 255.0.0.0 " + o.ib,
      "ntp server " + NTP, "logging host " + NTP, "end", "copy running-config startup-config", ""]);
    lines.forEach(function (l) { kit.typed(S, l); });
    return rt;
  }

  const SR = "1000BASE-SX", LX = "1000BASE-LX", here = { building: 1 };
  const distSlots = function () { const o = { "Te0/43": SR, "Te0/44": SR, "Te0/45": SR, "Te0/46": SR, "Te0/47": SR, "Te0/48": SR }; closets1().switches.forEach(function (x) { o[x.distPort] = SR; }); return o; };
  const swd = function (id, label, sub, sw, sfp) { return Object.assign({ id: id, kind: "mswitch", label: label, sub: sub, on: true, mac: sw.mac, sw: sw }, here, sfp ? { sfp: sfp } : {}); };
  const devices = {
    b1core1: swd("b1core1", "Building 1 core switch 1", "MSW-3900X", core(1), { SFP1: SR, SFP2: LX, SFP3: null, SFP4: null }),
    b1core2: swd("b1core2", "Building 1 core switch 2", "MSW-3900X", core(2), { SFP1: SR, SFP2: LX, SFP3: null, SFP4: null }),
    b1dist: Object.assign(swd("b1dist", "Building 1 distribution switch", "MSW-4800F", dist(), distSlots()), { attached: distAttached1() }),
    hasw1: swd("hasw1", "Harrowgate's switch 1", "MSW-3900X", tenantSwitch("harrowgate", 1), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }),
    hasw2: swd("hasw2", "Harrowgate's switch 2", "MSW-3900X", tenantSwitch("harrowgate", 2), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }),
    ppsw1: swd("ppsw1", "Prairie Point's switch 1", "MSW-3900X", tenantSwitch("prairiepoint", 1), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }),
    ppsw2: swd("ppsw2", "Prairie Point's switch 2", "MSW-3900X", tenantSwitch("prairiepoint", 2), { SFP1: SR, SFP2: null, SFP3: null, SFP4: null }),
    fwhas: Object.assign({ id: "fwhas", kind: "brouter", fw: true, label: "Harrowgate's firewall", sub: "FW-2110", on: true, sw: tenantFirewall("harrowgate") }, here),
    fwpps: Object.assign({ id: "fwpps", kind: "brouter", fw: true, label: "Prairie Point's firewall", sub: "FW-2110", on: true, sw: tenantFirewall("prairiepoint") }, here),
    fwsat: Object.assign({ id: "fwsat", kind: "brouter", fw: true, label: "Satellite line firewall", sub: "FW-2110", on: true, sw: satFirewall() }, here),
    satedge: Object.assign({ id: "satedge", kind: "brouter", label: "Satellite line edge router", sub: "BR-4200", on: true, sw: satEdge() }, here),
    corvus: Object.assign({ id: "corvus", kind: "ont", isp: "isp3", label: "Corvus Orbital's satellite router (bypass mode)", sub: "Satellite router", on: true }, here),
    satkit: Object.assign({ id: "satkit", kind: "dish", label: "Corvus Orbital's satellite kit", sub: SAT.kit, on: true }, here)
  };
  closets1().switches.forEach(function (x) { devices[x.id] = Object.assign(swd(x.id, "Building 1 " + x.closet.name + " switch " + x.s, x.model, closetSwitch(x), { [x.uplink]: SR }), { attached: attachedOf1(x), closet: x.closet }); });
  const cab = function (id, a, ap, b, bp, kind) { const c = { id: id, kind: kind || "cat6", a: { dev: a, port: ap, seated: true }, b: { dev: b, port: bp, seated: true }, cond: "good", length: 3 };
    if (kind === "fibre") Object.assign(c, { fiber: "MMF", jacket: "OM3 50/125 µm MULTIMODE", polarity: "ab" });
    if (kind === "coax") Object.assign(c, { a: { dev: a, port: ap, seated: true, tight: true }, b: { dev: b, port: bp, seated: true, tight: true }, length: 30 });
    return c; };
  const cables = [cab("c-b1core-21", "b1core1", "21", "b1core2", "21"), cab("c-b1core-22", "b1core1", "22", "b1core2", "22"),
    cab("c-b1core1-dist", "b1core1", "SFP1", "b1dist", DIST1.b1core1, "fibre"), cab("c-b1core2-dist", "b1core2", "SFP1", "b1dist", DIST1.b1core2, "fibre")];
  Object.keys(TENANTS1).forEach(function (t) { const s = TENANTS1[t].sw; cables.push(cab("c-" + s[0] + "-21", s[0], "21", s[1], "21"), cab("c-" + s[0] + "-22", s[0], "22", s[1], "22"));
    s.forEach(function (x) { cables.push(cab("c-" + x + "-dist", x, "SFP1", "b1dist", DIST1[x], "fibre")); }); });
  LINKS1.forEach(function (l, i) { cables.push(cab("c-b1link-" + i, l.a, l.ap, l.b, l.bp)); });
  /* between the buildings: single-mode fibre (OS2) in two ducts, a 1000BASE-LX module at each end */
  UPLINKS.forEach(function (u, i) { const c = cab("c-uplink-" + (i + 1), u.a, "SFP2", u.b, "SFP2", "fibre"); Object.assign(c, { fiber: "SMF", jacket: "OS2 9/125 µm SINGLE-MODE", length: u.length, duct: u.duct }); cables.push(c); });
  /* the roof: the kit's cable down to its router in the MDF, the router's LAN 1 to the edge router */
  cables.push(cab("c-satkit", "satkit", "CABLE", "corvus", "DISH", "coax"), cab("c-corvus", "corvus", "LAN 1", "satedge", "Gi0/0"));
  /* slice 4: each closet switch's own run of OM3 to the distribution switch, 1000BASE-SX at both ends */
  closets1().switches.forEach(function (x) { const c = cab("c-" + x.id, x.id, x.uplink, "b1dist", x.distPort, "fibre"); c.length = 30 + ((x.closet.n * 41 + x.s * 13) % 120); cables.push(c); });
  const rooms = {}, roomNames = { b1mdf: "MDF (Building 1)", b1roof: "Roof (Building 1, Prairie Point's half)" };
  Object.keys(devices).forEach(function (id) { const c = devices[id].closet; rooms[id] = id === "satkit" ? "b1roof" : c ? "b1idf" + c.n : "b1mdf"; if (c) roomNames["b1idf" + c.n] = c.name + " (Building 1)"; });
  return { devices: devices, cables: cables, rooms: rooms, roomNames: roomNames,
    isp3: { name: SAT.name, up: true, outage: false, gw: SAT.peer, core: SAT.peer, peer: SAT.peer, cust: SAT.cust, mask: SAT.mask, dns: [], cgnat: true } };
}
