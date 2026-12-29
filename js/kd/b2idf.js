/* Building 2's twelve wiring closets (IDFs), slice 2 (28 December 2026): the 41 access switches and what's plugged into each of their
   ports at the CIO's chair's 10:42 on Monday 28 December 2026. b2net.js builds each switch from its box by typing these lines into its
   own command line, as it builds the cores.

   What's settled (the owner, 28 December 2026: "Start slice 2 now"; names chosen that day: MSW-4800F, MSW-2900P):
   - every closet's switches home-run to the distribution switch in the MDF (an MSW-4800F, mostly fibre), one uplink each, multimode
     fibre at 1 Gb/s (1000BASE-SX; the cores' slots take 1 Gb/s modules);
   - the closets keep the switch count they had at the first scan (41 MSW-1100s: four in IDF-01 to IDF-05, three in IDF-06 to IDF-12),
     each replaced one for one by an MSW-2900P, except the five still waiting (IDF-07 to IDF-11, switch 1: CHG-1184);
   - the register's own names: switches B2-IDF-07-SW1, cameras B2-CAM-001 to 213, recorders B2-NVR-1 to 8, door controllers B2-DOOR-01 to 14
     (badge readers B2-RDR-01 to 36 wired to them over OSDP, the register's closed Wiegand findings' fix, never on the network), printers B2-PRN-01 to 30, the line controllers and
     panels RVM-LINE1-PLC1 and RVM-LINE1-HMI1, computers RVM-PC-0001 to 1200.
   The choices made here are listed in the preview for the owner (CLAUDE.md, "slice 2"). Every address is the VLAN's own /24 (VLAN 40 is
   10.20.40.0/24). MAC addresses are locally administered (02, 06, 0a or 0e in the first byte): none claims a real maker. */

export const MODELS = {
  "MSW-4800F": { l3: true, layout: [{ fam: "TenGigabitEthernet", n: 48, sfp: true, rates: [1000, 10000] }, { fam: "GigabitEthernet", n: 4 }],
    text: "MSW-4800F (48 x SFP+, 4 x 10/100/1000, layer 3)", image: "MSW-4800F Network Operating System, Version 4.2.1", what: "Distribution switch, mostly fibre: 48 SFP+ slots (1 or 10 Gb/s modules) and 4 copper ports" },
  "MSW-2900P": { l3: true, layout: [{ fam: "GigabitEthernet", n: 48, poe: 30 }, { fam: "TenGigabitEthernet", n: 4, sfp: true, rates: [1000, 10000] }], poeBudget: 740,
    text: "MSW-2900P (48 x 10/100/1000 PoE+, 4 x SFP+, layer 3)", image: "MSW-2900P Network Operating System, Version 4.2.1", what: "Access switch: 48 gigabit ports that power what's plugged in (PoE+, up to 30 W a port, 740 W in all) and 4 SFP+ slots" },
  "MSW-1100": { l3: false, layout: [{ fam: "FastEthernet", n: 48, max: 100, mdix: false }, { fam: "GigabitEthernet", n: 2, sfp: true, rates: [1000] }],
    text: "MSW-1100 (48 x 10/100, 2 x SFP)", image: "MSW-1100 Network Operating System, Version 2.0.4", what: "The old access switch, long out of support: 48 ports at 10 or 100 Mb/s, no power over them, 2 SFP slots" }
};
export const UPLINK = { "MSW-2900P": "Te0/1", "MSW-1100": "Gi0/1" };
/* what plugs in: what it is, its model where the lab has named one, the PoE class it asks for, what it says over LLDP, and whether it
   answers a ping */
export const GEAR = {
  pc: { what: "Desk computer", answers: false },
  mes: { what: "Linewright MES terminal", answers: false },
  phone: { what: "Desk phone", model: "KD-210", cls: 2, caps: "B,T", answers: true },
  ap: { what: "Wireless access point", model: "AP-310", cls: 4, caps: "W", answers: true },
  dome: { what: "Ceiling dome camera", model: "IPC-6300D", cls: 3, caps: "O", answers: true },
  ptz: { what: "PTZ camera", model: "IPC-6800P", cls: 4, caps: "O", answers: true },
  bullet: { what: "Outdoor bullet camera", model: "IPC-6200B", cls: 3, caps: "O", answers: true },
  turret: { what: "Outdoor turret camera", model: "IPC-6400T", cls: 3, caps: "O", answers: true },
  ptzold: { what: "PTZ camera (the older kind)", model: "PTZ-680", cls: 4, caps: "O", answers: true },
  door: { what: "Door controller", model: "AXR-8", cls: 4, caps: "O", answers: true },
  nvr: { what: "Video recorder", model: "NVR-6432", caps: "O", answers: true },
  printer: { what: "Network printer", answers: true },
  plc: { what: "Production line controller", model: "CTL-420", answers: true },
  hmi: { what: "Operator touch panel", model: "HMI-700", answers: true },
  wlc: { what: "Wireless LAN controller", model: "AC-5200", caps: "W", answers: true },
  pbx: { what: "Phone system", model: "PX-3200", caps: "T", answers: true },
  /* Building 1's (slice 4: b1idf.js) */
  gcs910: { what: "Ground control station", model: "GCS-910", answers: true },
  gcs400: { what: "Ground control station", model: "GCS-400", answers: true },
  wx: { what: "Range weather station", answers: true },
  rsd: { what: "Range-safety display", answers: true },
  img: { what: "Imaging server", model: "RK-2650", answers: true },
  srv: { what: "AI server under test", answers: true },   /* it answers a ping in its bay: only the bay having no gateway keeps the rest of the site out */
  bmc: { what: "Server management controller (BMC)", answers: true }
};
export const CLASS_W = { 1: 4.0, 2: 7.0, 3: 15.4, 4: 30.0 };   /* what a switch sets aside for each class (IEEE 802.3af/at) */
const CODE = { pc: 1, phone: 2, ap: 3, dome: 4, ptz: 4, bullet: 4, turret: 4, ptzold: 4, door: 5, nvr: 6, printer: 7, plc: 8, hmi: 9, mes: 10, wlc: 11, pbx: 12, wifi: 13 };
const h2 = function (n) { return n.toString(16).padStart(2, "0"); };
const pad = function (n, k) { return String(n).padStart(k, "0"); };
const mac = function (kind, a, b, c) { return "0a" + h2(CODE[kind]) + ".20" + h2(a) + "." + h2(b) + h2(c); };
const ip = function (v, h) { return "10.20." + v + "." + h; };

/* the twelve closets: production closets IDF-01 to IDF-06, one for each Rivermark production line and the line's floor office; office
   closets IDF-07 to IDF-12, one for each part of the office block */
export const CLOSETS = [1, 2, 3, 4, 5, 6].map(function (n) { return { n: n, kind: "production", line: n, serves: "Production line " + n + " and its floor office", desks: [{ vlan: 40, count: 30, phones: false }] }; }).concat([
  { n: 7, kind: "office", serves: "Rivermark's finance team", desks: [{ vlan: 60, count: 60, phones: true }], cams: 16, nvr: 7 },
  { n: 8, kind: "office", serves: "Rivermark's HR team and its executives", desks: [{ vlan: 61, count: 40, phones: true }, { vlan: 63, count: 30, phones: true }], cams: 16, nvr: 8 },
  { n: 9, kind: "office", serves: "Kedalion IT's own desks in Building 2", desks: [{ vlan: 62, count: 60, phones: true }], cams: 16 },
  { n: 10, kind: "office", serves: "Rivermark's network engineers", desks: [{ vlan: 64, count: 90, phones: false }], cams: 15 },
  { n: 11, kind: "office", serves: "Rivermark's customer care centre (west side)", desks: [{ vlan: 65, count: 100, phones: false }], cams: 15 },
  { n: 12, kind: "office", serves: "Rivermark's customer care centre (east side)", desks: [{ vlan: 65, count: 100, phones: false }], cams: 15 }
]).map(function (c) { return Object.assign(c, { name: "IDF-" + pad(c.n, 2), count: c.n <= 5 ? 4 : 3 }); });
/* the five MSW-1100s still in service (the register's STILL list for Building 2: IDF-07 to IDF-11, switch 1) */
export const OLD = ["i07s1", "i08s1", "i09s1", "i10s1", "i11s1"];
export const allowedOf = function (c) {
  if (c.kind === "production") return [10, 30, 40, 50, 52];
  const v = [10, 20, 51, 52]; c.desks.forEach(function (d) { if (v.indexOf(d.vlan) < 0) v.push(d.vlan); if (d.phones && v.indexOf(70) < 0) v.push(70); });
  return v.sort(function (a, b) { return a - b; });
};
const dhcpVlans = function (c) { return allowedOf(c).filter(function (v) { return v === 40 || v === 70 || (v >= 60 && v <= 65); }); };
/* which door controller has which badge readers: the first eight have three each, the rest two (36 in all) */
export function readersOf(k) { const first = k <= 8 ? 3 * (k - 1) + 1 : 24 + 2 * (k - 9) + 1, n = k <= 8 ? 3 : 2; const r = []; for (let i = 0; i < n; i++) r.push("B2-RDR-" + pad(first + i, 2)); return r; }

/* every switch in every closet, and what's on each of its ports: { id, host, asset, closet, s, model, mgmt, distPort, uplink, ports:
   { "Gi0/5": { kind, name, vlan, voice, ip, mac, phone: {...}, readers, desk } } } */
let MEMO = null;
export function closets() {
  if (MEMO) return MEMO;
  const sws = [], next = {}, takeIp = function (v) { next[v] = next[v] || 20; return ip(v, next[v]++); };
  let pcN = 24, itN = 0, phoneN = 0, apN = 0, doorN = 0;   /* Rivermark's computers go on from its 24 MES terminals; Kedalion IT's own (VLAN 62) are named apart */
  CLOSETS.forEach(function (c) {
    for (let s = 1; s <= c.count; s++) {
      const id = "i" + pad(c.n, 2) + "s" + s, model = OLD.indexOf(id) >= 0 ? "MSW-1100" : "MSW-2900P";
      sws.push({ id: id, host: "KD-B2-IDF" + pad(c.n, 2) + "-SW" + s, asset: "B2-IDF-" + pad(c.n, 2) + "-SW" + s, closet: c, s: s, model: model, mgmt: ip(10, 10 + sws.length + 1), distPort: "Te0/" + (sws.length + 1), uplink: UPLINK[model], ports: {} });
    }
  });
  const sw = function (c, s) { return sws.find(function (x) { return x.closet === c && x.s === s; }); };
  const put = function (x, port, d) { const fam = x.model === "MSW-1100" ? "Fa0/" : "Gi0/"; x.ports[fam + port] = Object.assign({ mac: mac(d.kind, x.closet.n, x.s, port) }, d); };
  const desk = function (x, port, d, jack) {
    const pcName = d.vlan === 62 ? "KD-IT-PC-" + pad(++itN, 3) : "RVM-PC-" + pad(++pcN, 4), rec = { kind: "pc", name: pcName, vlan: d.vlan, desk: x.closet.name.slice(4) + "-" + pad(jack, 3), dhcp: true, ip: takeIp(d.vlan) };
    if (d.phones) { phoneN++; rec.voice = 70; rec.phone = { name: "KD210-X" + (4000 + phoneN), ext: String(4000 + phoneN), ip: takeIp(70), mac: mac("phone", x.closet.n, x.s, port) }; }
    put(x, port, rec);
  };
  CLOSETS.forEach(function (c) {
    if (c.kind === "production") {
      const L = c.line, s1 = sw(c, 1), s2 = sw(c, 2);
      for (let k = 1; k <= 4; k++) put(s1, k, { kind: "plc", name: "RVM-LINE" + L + "-PLC" + k, vlan: 30, ip: ip(30, 10 * L + k) });
      for (let i = 0; i < 16; i++) if (1 + Math.floor(i / 3) === L) put(s1, 5 + (i % 3), { kind: "hmi", name: "RVM-LINE" + L + "-HMI" + (1 + (i % 3)), vlan: 30, ip: ip(30, 10 * L + 5 + (i % 3)) });
      for (let k = 1; k <= 4; k++) put(s1, 8 + k, { kind: "mes", name: "RVM-PC-" + pad(4 * (L - 1) + k, 4), vlan: 30, ip: ip(30, 100 + 10 * L + k) });
      for (let k = 1; k <= 4; k++) { apN++; put(s1, 44 + k, { kind: "ap", name: "B2-AP-" + pad(apN, 2), vlan: 10, ip: ip(10, 100 + apN) }); }
      for (let k = 1; k <= 20; k++) { const n = 20 * (L - 1) + k; put(s2, k, { kind: k === 1 || k === 11 ? "ptz" : "dome", name: "B2-CAM-" + pad(n, 3), vlan: 50, ip: ip(50, 19 + n) }); }
      (c.n === 1 ? [40, 41] : [40]).forEach(function (p) { doorN++; put(s2, p, { kind: "door", name: "B2-DOOR-" + pad(doorN, 2), vlan: 52, ip: ip(52, 19 + doorN), readers: readersOf(doorN) }); });
      put(s2, 44, { kind: "nvr", name: "B2-NVR-" + L, vlan: 50, ip: ip(50, 9 + L) });
      const D = c.desks[0], spread = c.count === 4 ? [[3, 15], [4, 15]] : [[3, 30]];
      let jack = 0; spread.forEach(function (sp) { for (let k = 1; k <= sp[1]; k++) desk(sw(c, sp[0]), k, D, ++jack); });
    } else {
      const flat = []; c.desks.forEach(function (d) { for (let k = 0; k < d.count; k++) flat.push(d); });
      const n1 = flat.length <= 90 ? Math.ceil(flat.length / 2) : 45, n2 = Math.min(flat.length - n1, 45), split = [[1, 0, n1], [2, n1, n2], [3, n1 + n2, flat.length - n1 - n2]];
      split.forEach(function (sp) { for (let k = 0; k < sp[2]; k++) desk(sw(c, sp[0]), k + 1, flat[sp[1] + k], sp[1] + k + 1); });
      const s3 = sw(c, 3), first = 121 + [16, 16, 16, 15, 15, 15].slice(0, c.n - 7).reduce(function (a, b) { return a + b; }, 0);
      for (let k = 1; k <= c.cams; k++) { const n = first + k - 1; put(s3, 12 + k, { kind: k % 8 === 0 ? "ptzold" : k % 2 ? "bullet" : "turret", name: "B2-CAM-" + pad(n, 3), vlan: 51, ip: ip(51, n - 101) }); }
      for (let k = 1; k <= 5; k++) { const n = 5 * (c.n - 7) + k; put(s3, 32 + k, { kind: "printer", name: "B2-PRN-" + pad(n, 2), vlan: 20, ip: ip(20, 100 + n) }); }
      (c.n === 7 ? [39, 40] : [39]).forEach(function (p) { doorN++; put(s3, p, { kind: "door", name: "B2-DOOR-" + pad(doorN, 2), vlan: 52, ip: ip(52, 19 + doorN), readers: readersOf(doorN) }); });
      if (c.nvr) put(s3, 44, { kind: "nvr", name: "B2-NVR-" + c.nvr, vlan: 51, ip: ip(51, 3 + c.nvr) });
      for (let k = 1; k <= 4; k++) { apN++; put(s3, 44 + k, { kind: "ap", name: "B2-AP-" + pad(apN, 2), vlan: 10, ip: ip(10, 100 + apN) }); }
    }
  });
  MEMO = { switches: sws, pcs: pcN, itPcs: itN, phones: phoneN, aps: apN, doors: doorN };
  return MEMO;
}
/* the distribution switch's own copper ports: the production firewall's two networks, the phone system, the wireless controller (its
   access points tunnel to it, so their clients' VLANs come out here) */
export const DIST_COPPER = {
  "Gi0/1": { kind: "fw", vlan: 30, desc: "FW-PROD PROD-WIRED" }, "Gi0/2": { kind: "fw", vlan: 31, desc: "FW-PROD PROD-WIFI" },
  "Gi0/3": { kind: "pbx", name: "B2-PX3200", vlan: 70, ip: ip(70, 10), mac: mac("pbx", 0, 0, 3) },
  "Gi0/4": { kind: "wlc", name: "KD-B2-WLC", trunk: [10, 31, 41, 80], vlan: 10, ip: ip(10, 60), mac: mac("wlc", 0, 0, 4) }
};
/* who is on the wireless at 10:42 (heard on the controller's port): the floor's scanners and tablets, laptops, a few visitors. The rest
   of Rivermark's 1,200 computers are laptops off the site or switched off */
export const WIRELESS = { 31: 36, 41: 214, 80: 9 };

/* the lines typed into a closet switch (after its locks and services, which b2net.js adds) */
const rangeText = function (fam, nums) { const out = []; let a = null, b = null; nums.slice().sort(function (x, y) { return x - y; }).forEach(function (n) { if (a === null) { a = b = n; return; } if (n === b + 1) { b = n; return; } out.push(a === b ? fam + a : fam + a + " - " + b); a = b = n; }); if (a !== null) out.push(a === b ? fam + a : fam + a + " - " + b); return out.join(" , "); };
const descOf = function (p) {
  if (p.kind === "pc") return "DESK " + p.desk + (p.phone ? " X" + p.phone.ext : "");
  if (p.kind === "door") return "DOOR " + p.name + " (" + p.readers[0].slice(3) + (p.readers.length > 1 ? " TO " + p.readers[p.readers.length - 1].slice(7) : "") + ")";
  return ({ mes: "MES", plc: "PLC", hmi: "HMI", ap: "AP", nvr: "NVR", printer: "PRN" }[p.kind] || "CAM") + " " + p.name;
};
export function closetLines(x, vlanLines) {
  const c = x.closet, old = x.model === "MSW-1100", allowed = allowedOf(c), L = [];
  L.push.apply(L, vlanLines(allowed));
  if (!old) L.push("ip dhcp snooping", "ip dhcp snooping vlan " + dhcpVlans(c).join(","));
  /* the uplink to the distribution switch */
  L.push("interface " + x.uplink.toLowerCase(), "description KD-B2-DIST " + x.distPort, "switchport trunk native vlan 999", "switchport trunk allowed vlan " + allowed.join(","), "switchport mode trunk", "switchport nonegotiate");
  if (!old) L.push("ip dhcp snooping trust");
  L.push("exit");
  /* the access ports, grouped by how they're set: VLAN, voice VLAN, how many addresses port security allows */
  const fam = old ? "fa0/" : "gi0/", groups = {};
  Object.keys(x.ports).forEach(function (n) { const p = x.ports[n], key = p.vlan + "|" + (p.voice || "") + "|" + (p.phone ? 3 : 1); (groups[key] = groups[key] || []).push(+n.split("/")[1]); });
  Object.keys(groups).forEach(function (k) {
    const g = k.split("|"); L.push("interface range " + rangeText(fam, groups[k]), "switchport mode access", "switchport access vlan " + g[0]);
    if (g[1]) L.push("switchport voice vlan " + g[1]);
    L.push("switchport nonegotiate");
    /* the five old switches keep their gap (the register's sw-edge finding, in remediation with CHG-1184): no port security, no BPDU guard */
    if (!old) L.push("switchport port-security maximum " + g[2], "switchport port-security violation restrict", "switchport port-security", "spanning-tree portfast", "spanning-tree bpduguard enable");
    L.push("no shutdown", "exit");
  });
  Object.keys(x.ports).forEach(function (n) { L.push("interface " + n.toLowerCase(), "description " + descOf(x.ports[n]), "exit"); });
  /* every port not in use parked: the access ports and the slots with no module */
  const used = Object.keys(x.ports).map(function (n) { return n.toLowerCase(); }).concat([x.uplink.toLowerCase()]), spare = { fa: [], gi: [], te: [] };
  MODELS[x.model].layout.forEach(function (g) { const f = g.fam.slice(0, 2).toLowerCase() === "fa" ? "fa" : g.fam.indexOf("Ten") === 0 ? "te" : "gi"; for (let k = 1; k <= g.n; k++) if (used.indexOf(f + "0/" + k) < 0) spare[f].push(k); });
  Object.keys(spare).forEach(function (f) { if (spare[f].length) L.push("interface range " + rangeText(f + "0/", spare[f]), "switchport mode access", "switchport access vlan 998", "shutdown", "exit"); });
  L.push("interface vlan 10", "description NET-MGMT", "ip address " + x.mgmt + " 255.255.255.0", "no shutdown", "exit", "ip default-gateway " + ip(10, 1));
  return L;
}
/* what each port of a closet switch has plugged in, as the engine reads it (sim.js: x.attached) */
export function attachedOf(x) {
  const A = {}, old = x.model === "MSW-1100";
  Object.keys(x.ports).forEach(function (n) {
    const p = x.ports[n], G = GEAR[p.kind], macs = [{ vlan: p.vlan, mac: p.mac }];
    let lldp = G.caps ? { id: p.name, port: "eth0", caps: G.caps, model: G.model + " " + G.what.toLowerCase(), addr: p.ip } : null, poe = !old && G.cls ? { cls: G.cls, w: CLASS_W[G.cls], dev: G.model } : null;
    if (p.phone) { macs.unshift({ vlan: 70, mac: p.phone.mac }); lldp = { id: p.phone.name, port: "LAN", caps: "B,T", model: "KD-210 desk phone, extension " + p.phone.ext, addr: p.phone.ip }; poe = old ? null : { cls: 2, w: CLASS_W[2], dev: "KD-210" }; }
    A[n] = { kind: p.kind, macs: macs, lldp: lldp, poe: poe, max: old ? 100 : 1000 };
  });
  return A;
}
/* the distribution switch's copper ports, as the engine reads them */
export function distAttached() {
  const A = {}, w = function (v, i) { return "0e" + h2(CODE.wifi) + "." + h2(v) + "00." + pad(i.toString(16), 4); };
  ["Gi0/3", "Gi0/4"].forEach(function (n) {
    const p = DIST_COPPER[n], G = GEAR[p.kind], macs = [{ vlan: p.vlan, mac: p.mac }];
    if (p.kind === "wlc") Object.keys(WIRELESS).forEach(function (v) { for (let i = 1; i <= WIRELESS[v]; i++) macs.push({ vlan: +v, mac: w(+v, i) }); });
    A[n] = { kind: p.kind, macs: macs, lldp: { id: p.name, port: "eth0", caps: G.caps, model: G.model + " " + G.what.toLowerCase(), addr: p.ip }, poe: null, max: 1000 };
  });
  return A;
}
/* the DHCP snooping table each new switch has built (computers and phones get their addresses from the DHCP server; everything else is
   set by hand): eight-day leases, part used */
export function bindingsOf(x) {
  if (x.model === "MSW-1100") return [];
  const out = [], long = function (n) { return "GigabitEthernet0/" + n.split("/")[1]; };
  Object.keys(x.ports).forEach(function (n, i) {
    const p = x.ports[n], left = function (k) { return 691200 - ((x.closet.n * 7919 + x.s * 3571 + k * 104729) % 640000); };
    if (p.phone) out.push({ mac: p.phone.mac, ip: p.phone.ip, vlan: 70, port: long(n), lease: left(2 * i + 1) });
    if (p.dhcp) out.push({ mac: p.mac, ip: p.ip, vlan: p.vlan, port: long(n), lease: left(2 * i) });
  });
  return out;
}
/* every device plugged into a closet, found by name: the switch, its port, and what it is (the register's assets link here) */
export function whereIs(name) {
  const C = closets();
  for (const x of C.switches) {
    if (x.asset === name || x.host === name) return { sw: x, port: null, p: null };
    for (const n in x.ports) { const p = x.ports[n]; if (p.name === name || (p.readers && p.readers.indexOf(name) >= 0) || (p.phone && p.phone.name === name)) return { sw: x, port: n, p: p }; }
  }
  return null;
}
