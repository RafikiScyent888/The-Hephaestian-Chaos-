/* Building 1's twelve wiring closets (IDFs), slice 4 (29 December 2026): the 34 access switches and what's plugged into each of their
   ports at the CIO's chair's 10:42 on Monday 28 December 2026. b1net.js builds each switch from its box by typing these lines into its
   own command line, as it builds the cores.

   What's settled by the register (js/kd/vulns.js) and the owner's notes:
   - 34 switches, B1-IDF-01-SW1 to B1-IDF-12-SW2: three in IDF-01 to IDF-10, two in IDF-11 and IDF-12; switch 1 in IDF-01 to IDF-06 is
     still an MSW-1100 (each with its sw-eos and sw-edge findings in remediation under CHG-1184), the other 28 MSW-2900Ps;
   - 600 computers (B1-PC-0001 to 0600), 18 printers (B1-PRN-01 to 18), 10 door controllers (B1-DOOR-01 to 10) and their 24 badge
     readers (B1-RDR-01 to 24, OSDP, never on the network); and Kedalion IT's own 6 desks there (KD-IT-PC-061 to 066, after Building 2's);
   - 273 cameras on 6 recorders (the owner's notes). The register names the 140 cameras and 4 recorders that have had a finding
     (B1-CAM-001 to 140, B1-NVR-1 to 4, every finding closed). The other 133 (B1-CAM-141 to 273: the perimeter's and the test range's)
     and the range's two recorders (B1-NVR-5 and 6) came later, on current firmware: they have none.
   The choices made here are in CLAUDE.md ("slice 4"). IDF-01 to IDF-06 serve Harrowgate's half, IDF-07 to IDF-12 Prairie Point's. Every
   address is its VLAN's own /24 in 10.10.0.0/16 (VLAN 99 is 10.10.99.0/24). MAC addresses are locally administered: none claims a real
   maker. */
import { MODELS, UPLINK, GEAR, CLASS_W, attachedOf } from "./b2idf.js";

const h2 = function (n) { return n.toString(16).padStart(2, "0"); };
const pad = function (n, k) { return String(n).padStart(k, "0"); };
const CODE = { pc: 1, mes: 1, phone: 2, ap: 3, dome: 4, ptz: 4, bullet: 4, turret: 4, door: 5, nvr: 6, printer: 7, plc: 8, hmi: 9, gcs910: 14, gcs400: 14, srv: 15, bmc: 16, img: 17, wx: 18, rsd: 18, wlc: 11, wifi: 13 };
const mac = function (kind, a, b, c) { return "0a" + h2(CODE[kind]) + ".10" + h2(a) + "." + h2(b) + h2(c); };
const ip = function (v, h) { return "10.10." + v + "." + h; };

/* the twelve closets: what each serves; its desks (VLAN, how many, desk phones or not, and whether they are Linewright MES terminals
   or Kedalion IT's own); its cameras inside (on the tenant's camera VLAN: Harrowgate's 50, Prairie Point's 53), outside (VLAN 51) and
   over the test range (VLAN 54); its printers; its door; the recorders racked in it; and its own gear */
export const CLOSETS1 = [
  { n: 1, t: "harrowgate", serves: "Harrowgate's airframe and avionics engineers, and its firmware benches", desks: [{ vlan: 99, count: 56 }, { vlan: 106, count: 24 }], cams: 12, perim: 7, prn: 2, door: true, nvr: [1] },
  { n: 2, t: "harrowgate", serves: "Harrowgate's programme office, where its controlled unclassified information (CUI) is handled", desks: [{ vlan: 100, count: 40, phones: true }, { vlan: 97, count: 20, phones: true }], cams: 12, perim: 7, prn: 2, door: true },
  { n: 3, t: "harrowgate", serves: "Harrowgate's flight operations and telemetry, facing the test range", desks: [{ vlan: 101, count: 16 }, { vlan: 102, count: 14 }], cams: 11, perim: 7, range: 50, prn: 1, door: true, gcs: true, nvr: [5, 6] },
  { n: 4, t: "harrowgate", serves: "Harrowgate's drone assembly line and its quality team", desks: [{ vlan: 104, count: 40 }, { vlan: 107, count: 20 }], cams: 12, perim: 7, prn: 2, door: true, nvr: [2] },
  { n: 5, t: "harrowgate", serves: "Harrowgate's stores and its facility security office", desks: [{ vlan: 108, count: 16 }, { vlan: 112, count: 14 }], cams: 12, perim: 7, prn: 1, door: true },
  { n: 6, t: "harrowgate", serves: "Harrowgate's finance, HR and executives", desks: [{ vlan: 109, count: 16, phones: true }, { vlan: 110, count: 12, phones: true }, { vlan: 111, count: 12, phones: true }], cams: 11, perim: 7, prn: 1 },
  { n: 7, t: "prairiepoint", serves: "Prairie Point's hardware and firmware engineers", desks: [{ vlan: 131, count: 70 }], cams: 12, perim: 7, prn: 2, door: true, nvr: [3] },
  { n: 8, t: "prairiepoint", serves: "Prairie Point's production line, where its AI servers are built, and the line's office", desks: [{ vlan: 132, count: 24, kind: "mes" }, { vlan: 129, count: 24 }], cams: 12, perim: 7, prn: 1, door: true, line: true },
  { n: 9, t: "prairiepoint", serves: "Prairie Point's four test bays, its burn-in room and its imaging team", desks: [{ vlan: 131, count: 12 }], cams: 12, perim: 7, prn: 1, door: true, bays: true },
  { n: 10, t: "prairiepoint", serves: "Prairie Point's quality and shipping teams", desks: [{ vlan: 141, count: 30 }, { vlan: 142, count: 30 }], cams: 12, perim: 7, prn: 2, door: true, nvr: [4] },
  { n: 11, t: "prairiepoint", serves: "Prairie Point's offices, and Kedalion IT's desks in Building 1", desks: [{ vlan: 129, count: 52 }, { vlan: 62, count: 6, phones: true, kd: true }], cams: 11, perim: 7, prn: 2, door: true },
  { n: 12, t: "prairiepoint", serves: "Prairie Point's finance, HR and executives", desks: [{ vlan: 143, count: 20, phones: true }, { vlan: 144, count: 16, phones: true }, { vlan: 145, count: 22, phones: true }], cams: 11, perim: 6, prn: 1 }
].map(function (c) { return Object.assign(c, { name: "IDF-" + pad(c.n, 2), count: c.n <= 10 ? 3 : 2, kind: c.t, building: 1 }); });
/* the six MSW-1100s still in service (the register's STILL list for Building 1: switch 1 in IDF-01 to IDF-06) */
export const OLD1 = ["b1i01s1", "b1i02s1", "b1i03s1", "b1i04s1", "b1i05s1", "b1i06s1"];
export const CAMV = { harrowgate: 50, prairiepoint: 53 }, PRNV = { harrowgate: 113, prairiepoint: 129 };
/* the test bays and the burn-in room: layer 2 only, reached by the imaging servers alone (each has a leg in every one) */
export const BAYV = [134, 135, 136, 137, 139];
/* which recorder records which cameras: each half's cameras, inside and out, on the older recorders of its half (NVR-1 IDF-01 to 03,
   NVR-2 IDF-04 to 06, NVR-3 IDF-07 to 09, NVR-4 IDF-10 to 12), the test range's on NVR-5 and NVR-6, 25 each */
export const nvrFor = function (c, range, k) { return range ? (k <= 25 ? 5 : 6) : c.n <= 3 ? 1 : c.n <= 6 ? 2 : c.n <= 9 ? 3 : 4; };
export const allowedOf1 = function (c) {
  const v = [10, CAMV[c.t], 51, 52, PRNV[c.t]]; if (c.range) v.push(54, 103);
  c.desks.forEach(function (d) { v.push(d.vlan); if (d.phones) v.push(70); });
  if (c.gcs) v.push(101);
  if (c.bays) v.push.apply(v, BAYV.concat([138, 140]));
  return Array.from(new Set(v)).sort(function (a, b) { return a - b; });
};
/* DHCP snooping on the VLANs whose computers and phones get their addresses from the DHCP server */
export const dhcpVlans1 = function (c) { const v = []; c.desks.forEach(function (d) { if (d.kind !== "mes") v.push(d.vlan); if (d.phones) v.push(70); }); return Array.from(new Set(v)).sort(function (a, b) { return a - b; }); };
/* which door controller has which badge readers: the first four have three each, the rest two (24 in all) */
export function readersOf1(k) { const first = k <= 4 ? 3 * (k - 1) + 1 : 12 + 2 * (k - 5) + 1, n = k <= 4 ? 3 : 2; const r = []; for (let i = 0; i < n; i++) r.push("B1-RDR-" + pad(first + i, 2)); return r; }

/* every switch in every closet, and what's on each of its ports (the same shape as Building 2's: b2idf.js) */
let MEMO = null;
export function closets1() {
  if (MEMO) return MEMO;
  const sws = [], next = {}, takeIp = function (v) { next[v] = next[v] || 20; return ip(v, next[v]++); };
  let pcN = 0, kdN = 60, phoneN = 0, apN = 0, doorN = 0, prnN = 0, camOld = 0, camNew = 140;
  CLOSETS1.forEach(function (c) {
    for (let s = 1; s <= c.count; s++) {
      const id = "b1i" + pad(c.n, 2) + "s" + s, model = OLD1.indexOf(id) >= 0 ? "MSW-1100" : "MSW-2900P";
      sws.push({ id: id, host: "KD-B1-IDF" + pad(c.n, 2) + "-SW" + s, asset: "B1-IDF-" + pad(c.n, 2) + "-SW" + s, closet: c, s: s, model: model, building: 1,
        mgmt: ip(10, 10 + sws.length + 1), distPort: "Te0/" + (sws.length + 1), uplink: UPLINK[model], ports: {}, next: 1, watts: 0 });
    }
  });
  /* desks fill the closet's switches from switch 1 up; everything that takes power from its port goes on a newer switch, the one drawing
     least, so no switch runs past its budget; each newer switch keeps at least 4 ports free (an old one has none to spare) */
  const fam = function (x) { return x.model === "MSW-1100" ? "Fa0/" : "Gi0/"; };
  const put = function (x, d) { if (x.next > 48) throw new Error(x.host + " is full"); const port = x.next++; x.ports[fam(x) + port] = Object.assign({ mac: mac(d.kind, x.closet.n, x.s, port) }, d); return x.ports[fam(x) + port]; };
  const powerOf = function (d) { const cls = (GEAR[d.kind] || {}).cls; return cls ? CLASS_W[cls] : 0; };
  CLOSETS1.forEach(function (c) {
    const mine = sws.filter(function (x) { return x.closet === c; }), poeSws = mine.filter(function (x) { return x.model !== "MSW-1100"; }), last = poeSws[poeSws.length - 1];
    const deskOn = function () { const x = mine.find(function (k) { return k.next <= 48 - (k.model === "MSW-1100" ? 0 : 4); }); if (!x) throw new Error(c.name + " has no room for its desks"); return x; };
    const poe = function (d) { const w = powerOf(d), free = poeSws.filter(function (k) { return k.next <= 44 && k.watts + w <= MODELS[k.model].poeBudget; });
      if (!free.length) throw new Error(c.name + ": no newer switch with a port and the power for " + d.name);
      const x = free.slice().sort(function (a, b) { return (a.watts - b.watts) || (a.s - b.s); })[0]; x.watts += w; return put(x, d); };
    let jack = 0;
    c.desks.forEach(function (d) { for (let k = 0; k < d.count; k++) {
      const x = deskOn(), rec = { kind: d.kind || "pc", name: d.kd ? "KD-IT-PC-" + pad(++kdN, 3) : "B1-PC-" + pad(++pcN, 4), vlan: d.vlan, desk: c.name.slice(4) + "-" + pad(++jack, 3), ip: takeIp(d.vlan) };
      if (d.kind === "mes") rec.desk = null; else rec.dhcp = true;
      if (d.phones) { phoneN++; rec.voice = 70; rec.phone = { name: "KD210-X" + (5000 + phoneN), ext: String(5000 + phoneN), ip: takeIp(70), mac: mac("phone", c.n, x.s, x.next) }; if (x.model !== "MSW-1100") x.watts += CLASS_W[2]; }
      put(x, rec); } });
    if (c.line) for (let l = 1; l <= 2; l++) { for (let k = 1; k <= 4; k++) put(last, { kind: "plc", name: "PPS-LINE" + l + "-PLC" + k, vlan: 132, ip: ip(132, 200 + 10 * l + k) });
      for (let k = 1; k <= 2; k++) put(last, { kind: "hmi", name: "PPS-LINE" + l + "-HMI" + k, vlan: 132, ip: ip(132, 205 + 10 * l + k) }); }
    if (c.gcs) [["gcs910", 1, "the DLA-480 on the roof"], ["gcs910", 2, "the DLA-250 on the roof"], ["gcs400", 3, null], ["gcs400", 4, null]].forEach(function (g) {
      put(poeSws[0], { kind: g[0], name: "HAS-GCS-" + pad(g[1], 2), vlan: 101, ip: ip(101, 50 + g[1]), antenna: g[2] }); });
    if (c.range) { put(poeSws[0], { kind: "wx", name: "HAS-RANGE-WX", vlan: 103, ip: ip(103, 20) });
      for (let k = 1; k <= 2; k++) put(poeSws[0], { kind: "rsd", name: "HAS-RANGE-RSD" + k, vlan: 103, ip: ip(103, 20 + k) }); }
    if (c.bays) {
      for (let k = 1; k <= 2; k++) put(poeSws[1], { kind: "img", name: "PPS-IMG-0" + k, vlan: 140, ip: ip(140, 9 + k), trunk: BAYV.concat([140]) });
      for (let b = 1; b <= 4; b++) for (let k = 1; k <= 4; k++) { const nm = "PPS-TB" + b + "-SRV" + k, x = poeSws[b <= 2 ? 0 : 1];
        put(x, { kind: "srv", name: nm, vlan: 133 + b, ip: ip(133 + b, 100 + k) }); put(x, { kind: "bmc", name: nm + "-BMC", vlan: 138, ip: ip(138, 10 * b + k) }); }
      for (let k = 1; k <= 8; k++) { const nm = "PPS-BURN-SRV" + pad(k, 2);
        put(last, { kind: "srv", name: nm, vlan: 139, ip: ip(139, 100 + k) }); put(last, { kind: "bmc", name: nm + "-BMC", vlan: 138, ip: ip(138, 100 + k) }); }
    }
    for (let k = 1; k <= c.cams; k++) { const n = ++camOld; poe({ kind: k % 6 === 1 ? "ptz" : "dome", name: "B1-CAM-" + pad(n, 3), vlan: CAMV[c.t], ip: ip(CAMV[c.t], 19 + n), nvr: "B1-NVR-" + nvrFor(c) }); }
    for (let k = 1; k <= c.perim; k++) { const n = ++camNew; poe({ kind: k % 2 ? "bullet" : "turret", name: "B1-CAM-" + pad(n, 3), vlan: 51, ip: ip(51, n - 120), nvr: "B1-NVR-" + nvrFor(c) }); }
    for (let k = 1; k <= (c.range || 0); k++) { const n = 223 + k; poe({ kind: k % 5 === 1 ? "ptz" : "bullet", name: "B1-CAM-" + pad(n, 3), vlan: 54, ip: ip(54, 19 + k), nvr: "B1-NVR-" + nvrFor(c, true, k) }); }
    for (let k = 1; k <= c.prn; k++) { prnN++; put(last, { kind: "printer", name: "B1-PRN-" + pad(prnN, 2), vlan: PRNV[c.t], ip: ip(PRNV[c.t], 100 + prnN) }); }
    if (c.door) { doorN++; poe({ kind: "door", name: "B1-DOOR-" + pad(doorN, 2), vlan: 52, ip: ip(52, 19 + doorN), readers: readersOf1(doorN) }); }
    (c.nvr || []).forEach(function (k) { const v = k <= 2 ? 50 : k <= 4 ? 53 : 54; put(last, { kind: "nvr", name: "B1-NVR-" + k, vlan: v, ip: ip(v, 9 + k) }); });
    for (let k = 1; k <= 4; k++) { apN++; poe({ kind: "ap", name: "B1-AP-" + pad(apN, 2), vlan: 10, ip: ip(10, 100 + apN) }); }
  });
  sws.forEach(function (x) { delete x.next; delete x.watts; });
  MEMO = { switches: sws, pcs: pcN, itDesks: kdN - 60, phones: phoneN, aps: apN, doors: doorN, printers: prnN, cameras: camOld + (camNew - 140) + 50 };
  return MEMO;
}
/* the distribution switch's copper port 1: Building 1's own wireless controller. Its access points tunnel to it, so their clients'
   VLANs come out here, onto the distribution switch, and so to each tenant's own switches; they never cross a closet trunk */
export const DIST1_COPPER = { "Gi0/1": { kind: "wlc", name: "KD-B1-WLC", trunk: [10, 80, 98, 105, 130, 133], vlan: 10, ip: ip(10, 60), mac: mac("wlc", 0, 0, 1) } };
/* who is on Building 1's wireless at 10:42: Harrowgate's laptops and the assembly line's tablets, Prairie Point's laptops and its line's
   scanners, a few visitors */
export const WIRELESS1 = { 98: 140, 105: 30, 130: 120, 133: 25, 80: 7 };

const rangeText = function (f, nums) { const out = []; let a = null, b = null; nums.slice().sort(function (x, y) { return x - y; }).forEach(function (n) { if (a === null) { a = b = n; return; } if (n === b + 1) { b = n; return; } out.push(a === b ? f + a : f + a + " - " + b); a = b = n; }); if (a !== null) out.push(a === b ? f + a : f + a + " - " + b); return out.join(" , "); };
const descOf = function (p) {
  if (p.kind === "pc") return "DESK " + p.desk + (p.phone ? " X" + p.phone.ext : "");
  if (p.kind === "door") return "DOOR " + p.name + " (" + p.readers[0].slice(3) + (p.readers.length > 1 ? " TO " + p.readers[p.readers.length - 1].slice(7) : "") + ")";
  return ({ mes: "MES", plc: "PLC", hmi: "HMI", ap: "AP", nvr: "NVR", printer: "PRN", gcs910: "GCS", gcs400: "GCS", srv: "SRV", bmc: "BMC", img: "IMG", wx: "WX", rsd: "RSD" }[p.kind] || "CAM") + " " + p.name;
};
/* the lines typed into a closet switch (after its locks and services, which b1net.js adds) */
export function closetLines1(x, vlanLines) {
  const c = x.closet, old = x.model === "MSW-1100", allowed = allowedOf1(c), L = [];
  L.push.apply(L, vlanLines(allowed));
  if (!old) L.push("ip dhcp snooping", "ip dhcp snooping vlan " + dhcpVlans1(c).join(","));
  L.push("interface " + x.uplink.toLowerCase(), "description KD-B1-DIST " + x.distPort, "switchport trunk native vlan 999", "switchport trunk allowed vlan " + allowed.join(","), "switchport mode trunk", "switchport nonegotiate");
  if (!old) L.push("ip dhcp snooping trust");
  L.push("exit");
  /* the access ports, grouped by how they're set: VLAN, voice VLAN, how many addresses port security allows */
  const f = old ? "fa0/" : "gi0/", groups = {};
  Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; if (p.trunk) return; const key = p.vlan + "|" + (p.voice || "") + "|" + (p.phone ? 3 : 1); (groups[key] = groups[key] || []).push(+n.split("/")[1]); });
  Object.keys(groups).forEach(function (k) {
    const g = k.split("|"); L.push("interface range " + rangeText(f, groups[k]), "switchport mode access", "switchport access vlan " + g[0]);
    if (g[1]) L.push("switchport voice vlan " + g[1]);
    L.push("switchport nonegotiate");
    /* the six old switches keep their gap (the register's sw-edge finding, in remediation with CHG-1184): no port security, no BPDU guard */
    if (!old) L.push("switchport port-security maximum " + g[2], "switchport port-security violation restrict", "switchport port-security", "spanning-tree portfast", "spanning-tree bpduguard enable");
    L.push("no shutdown", "exit");
  });
  /* the imaging servers: a trunk each, untagged on the imaging network, tagged into every test bay and the burn-in room */
  Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; if (!p.trunk) return;
    L.push("interface " + n.toLowerCase(), "switchport trunk native vlan " + p.vlan, "switchport trunk allowed vlan " + p.trunk.join(","), "switchport mode trunk", "switchport nonegotiate", "spanning-tree bpduguard enable", "no shutdown", "exit"); });
  Object.keys(x.ports).forEach(function (n) { L.push("interface " + n.toLowerCase(), "description " + descOf(x.ports[n]), "exit"); });
  /* every port not in use parked: the access ports and the slots with no module */
  const used = Object.keys(x.ports).map(function (n) { return n.toLowerCase(); }).concat([x.uplink.toLowerCase()]), spare = { fa: [], gi: [], te: [] };
  MODELS[x.model].layout.forEach(function (g) { const k = g.fam.slice(0, 2).toLowerCase() === "fa" ? "fa" : g.fam.indexOf("Ten") === 0 ? "te" : "gi"; for (let i = 1; i <= g.n; i++) if (used.indexOf(k + "0/" + i) < 0) spare[k].push(i); });
  Object.keys(spare).forEach(function (k) { if (spare[k].length) L.push("interface range " + rangeText(k + "0/", spare[k]), "switchport mode access", "switchport access vlan 998", "shutdown", "exit"); });
  L.push("interface vlan 10", "description NET-MGMT", "ip address " + x.mgmt + " 255.255.255.0", "no shutdown", "exit", "ip default-gateway " + ip(10, 1));
  return L;
}
/* what each port of a closet switch has plugged in, as the engine reads it: Building 2's reading, plus each imaging server's own
   addresses in the test bays it has a leg in */
export function attachedOf1(x) {
  const A = attachedOf(x);
  Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; if (p.trunk) p.trunk.filter(function (v) { return v !== p.vlan; }).forEach(function (v, i) { A[n].macs.push({ vlan: v, mac: p.mac.slice(0, -2) + h2(0x80 + i) }); }); });
  return A;
}
/* the distribution switch's copper port, as the engine reads it */
export function distAttached1() {
  const p = DIST1_COPPER["Gi0/1"], G = GEAR.wlc, macs = [{ vlan: p.vlan, mac: p.mac }], w = function (v, i) { return "0e" + h2(CODE.wifi) + "." + h2(v) + "01." + pad(i.toString(16), 4); };
  Object.keys(WIRELESS1).forEach(function (v) { for (let i = 1; i <= WIRELESS1[v]; i++) macs.push({ vlan: +v, mac: w(+v, i) }); });
  return { "Gi0/1": { kind: "wlc", macs: macs, lldp: { id: p.name, port: "eth0", caps: G.caps, model: G.model + " " + G.what.toLowerCase(), addr: p.ip }, poe: null, max: 1000 } };
}
/* every device plugged into one of Building 1's closets, found by name (the register's assets link here) */
export function whereIs1(name) {
  for (const x of closets1().switches) {
    if (x.asset === name || x.host === name) return { sw: x, port: null, p: null };
    for (const n in x.ports) { const p = x.ports[n]; if (p.name === name || (p.readers && p.readers.indexOf(name) >= 0) || (p.phone && p.phone.name === name)) return { sw: x, port: n, p: p }; }
  }
  return null;
}
/* the twelve closets, each with its own switches (as Building 2's IDFS) */
let IDFS1 = null;
export function idfs1() {
  if (!IDFS1) IDFS1 = CLOSETS1.map(function (c) { return { n: c.n, name: c.name, kind: c.kind, t: c.t, building: 1, serves: c.serves, rec: c, switches: closets1().switches.filter(function (x) { return x.closet === c; }) }; });
  return IDFS1;
}
