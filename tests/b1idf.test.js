/* Building 1's twelve closets (slice 4): every check is asked of the running network through the read-only command line, the way a
   student would ask it, and each is shown to fail on a fault planted in a fresh copy (the plants at the end). Run with
   node --test tests/*.test.js */
import test from "node:test";
import assert from "node:assert/strict";
import { makeB2Sim, viewSession, CONFIG_ERRORS } from "../js/kd/b2net.js";
import { closets1, allowedOf1, OLD1, CLOSETS1, whereIs1, readersOf1, CAMV, BAYV, idfs1 } from "../js/kd/b1idf.js";
import { GEAR, CLASS_W } from "../js/kd/b2idf.js";
import { VLANS1 } from "../js/kd/b1net.js";
import { register, STILL } from "../js/kd/vulns.js";
import { session, exec } from "../js/net/swcli.js";

const C = closets1(), SWS = C.switches;
const out = function (sim, id, line) { return viewSession(sim, id).run(line).out.join("\n"); };
const row = function (text, port) { return text.split("\n").find(function (l) { return l.startsWith(port + " "); }) || ""; };
const vlanText = function (list) { const o = []; let a = null, b = null; list.slice().sort(function (x, y) { return x - y; }).forEach(function (v) { if (a === null) { a = b = v; return; } if (v === b + 1) { b = v; return; } o.push(a === b ? String(a) : a + "-" + b); a = b = v; }); o.push(a === b ? String(a) : a + "-" + b); return o.join(","); };
const pingOk = function (sim, id, to) { return /Success rate is 100 percent/.test(out(sim, id, "ping " + to)); };
const longName = function (pn) { return { Fa: "FastEthernet", Gi: "GigabitEthernet", Te: "TenGigabitEthernet" }[pn.slice(0, 2)] + pn.slice(2); };
const blockOf = function (cfg, pn) { return cfg.split("\ninterface ").find(function (b) { return b.startsWith(longName(pn) + "\n"); }) || ""; };
const ownerOf = function (v) { const V = VLANS1.find(function (q) { return q.id === v; }); return V ? V.owner : null; };

const CHECKS = {
  "every line typed into the closet switches was taken": function () { assert.deepEqual(CONFIG_ERRORS, []); },
  "the register's 34 switches are where it says, and the right model": function (sim) {
    const names = register().filter(function (f) { return f.cls === "MSW-1100" && f.building === 1; }).map(function (f) { return f.asset; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
    assert.deepEqual(SWS.map(function (x) { return x.asset; }).sort(), names, "34 switches, the register's names");
    CLOSETS1.forEach(function (c) { assert.equal(SWS.filter(function (x) { return x.closet === c; }).length, c.n <= 10 ? 3 : 2, c.name); });
    const still = STILL.switches[1].map(function (i) { return "B1-IDF-" + String(1 + (i % 12)).padStart(2, "0") + "-SW" + (1 + Math.floor(i / 12)); });
    assert.deepEqual(SWS.filter(function (x) { return OLD1.indexOf(x.id) >= 0; }).map(function (x) { return x.asset; }).sort(), still.slice().sort(), "the old ones are the register's still in service");
    SWS.forEach(function (x) {
      const model = (out(sim, x.id, "show version").match(/^Model number: (\S+)/m) || [])[1];
      assert.equal(model, still.indexOf(x.asset) >= 0 ? "MSW-1100" : "MSW-2900P", x.asset);
      assert.match(out(sim, x.id, "show running-config"), new RegExp("^hostname " + x.host + "$", "m"));
    });
  },
  "every closet switch's uplink is a trunk on fibre to the MDF, up at 1 Gb/s at both ends": function (sim) {
    const D = out(sim, "b1dist", "show interfaces status");
    SWS.forEach(function (x) {
      assert.match(row(out(sim, x.id, "show interfaces status"), x.uplink), /^\S+\s+.{18} connected\s+trunk\s+a-full\s+a-1000\s+1000BaseSX/, x.id + " " + x.uplink);
      assert.match(row(D, x.distPort), new RegExp("^\\S+\\s+" + x.host + "\\s+connected\\s+trunk\\s+a-full\\s+a-1000\\s+1000BaseSX"), "b1dist " + x.distPort);
    });
  },
  "each closet's trunk carries only its own VLANs, nothing untagged, and never the other tenant's": function (sim) {
    const D = out(sim, "b1dist", "show interfaces trunk");
    SWS.forEach(function (x) {
      const allowed = allowedOf1(x.closet), want = vlanText(allowed), T = out(sim, x.id, "show interfaces trunk");
      assert.match(T, new RegExp("^" + x.uplink + "\\s+on \\(no DTP\\)\\s+802\\.1q\\s+trunking\\s+999$", "m"), x.id);
      assert.match(T, new RegExp("^" + x.uplink + "\\s+" + want + "$", "m"), x.id + " allows " + want);
      assert.match(D, new RegExp("^" + x.distPort + "\\s+" + want + "$", "m"), "b1dist " + x.distPort + " allows " + want);
      const other = x.closet.t === "harrowgate" ? "prairiepoint" : "harrowgate";
      const V = out(sim, x.id, "show vlan brief").split("\n").map(function (l) { return +(l.match(/^(\d+) /) || [])[1]; }).filter(Boolean);
      V.forEach(function (v) { assert.notEqual(ownerOf(v), other, x.id + " has " + other + "'s VLAN " + v); });
    });
  },
  "a closet switch routes nothing: its one address is on VLAN 10": function (sim) {
    SWS.forEach(function (x) {
      const up = out(sim, x.id, "show ip interface brief").split("\n").filter(function (l) { return /^\S+\s+\d+\.\d+\.\d+\.\d+/.test(l); });
      assert.deepEqual(up.map(function (l) { return l.split(/\s+/).slice(0, 2).join(" "); }), ["Vlan10 " + x.mgmt], x.id);
      assert.ok(!/^ip routing$/m.test(out(sim, x.id, "show running-config")), x.id + " routes");
    });
  },
  "the old switches show the register's open finding; the new ones close it": function (sim) {
    const R = register().filter(function (f) { return f.building === 1 && f.cls === "MSW-1100"; });
    SWS.forEach(function (x) {
      const old = OLD1.indexOf(x.id) >= 0, cfg = out(sim, x.id, "show running-config"), ps = out(sim, x.id, "show port-security");
      const edge = R.find(function (f) { return f.asset === x.asset && f.kind === "sw-edge"; });
      assert.equal(edge.status, old ? "In remediation" : "Closed", x.asset + " sw-edge");
      assert.ok(!/transport input (telnet|all)/.test(cfg) && /transport input ssh/.test(cfg) && !/snmp-server community public/.test(cfg) && !/ip http server/.test(cfg), x.id + ": telnet, SNMP or HTTP open");
      if (old) { assert.ok(!/port-security|bpduguard/.test(cfg), x.id + " has port security or BPDU guard: the register says it hasn't"); return; }
      Object.keys(x.ports).forEach(function (n) {
        const p = x.ports[n], block = blockOf(cfg, n);
        assert.match(block, /spanning-tree bpduguard enable/, x.id + " " + n + " BPDU guard");
        if (p.trunk) { assert.match(block, /switchport mode trunk/, x.id + " " + n + " the imaging server's trunk"); return; }
        assert.match(ps, new RegExp("^\\s+" + n.replace("/", "\\/") + "\\s+" + (p.phone ? 3 : 1) + "\\s+" + (p.phone ? 2 : 1) + "\\s+0\\s+Restrict", "m"), x.id + " " + n + " port security");
      });
    });
  },
  "every device the register lists in Building 1's closets is on the port the switch says": function (sim) {
    /* the register (vulns.js) names the 600 tenant computers, the 140 cameras and 4 recorders that have had a finding, 18 printers,
       10 door controllers and their 24 readers; the closets hold those, Kedalion IT's 6 desks, and 133 cameras and 2 recorders on
       current firmware, which have none */
    const want = { Camera: ["dome", "ptz", "bullet", "turret"], NVR: ["nvr"], "Door controller": ["door"], Printer: ["printer"] }, count = { Camera: 273, NVR: 6, "Door controller": 10, Printer: 18 }, names = {};
    Object.keys(want).forEach(function (cls) { let k = 0; SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (p) { if (want[cls].indexOf(x.ports[p].kind) >= 0) k++; }); }); assert.equal(k, count[cls], cls + " plugged in"); });
    register().filter(function (f) { return f.building === 1 && (want[f.cls] || f.cls === "Workstation" || /^B1-PC-/.test(f.asset)); }).forEach(function (f) { (names[f.cls] = names[f.cls] || new Set()).add(f.asset); });
    Object.keys(want).forEach(function (cls) { assert.ok(names[cls] && names[cls].size > 0, cls + " in the register"); });
    Object.keys(names).forEach(function (cls) {
      names[cls].forEach(function (name) {
        const w = whereIs1(name); assert.ok(w && w.port, name + " is plugged in nowhere");
        const st = row(out(sim, w.sw.id, "show interfaces status"), w.port);
        assert.match(st, new RegExp("^\\S+\\s+.{18} connected\\s+" + w.p.vlan + " "), name + " on " + w.sw.id + " " + w.port + ": " + st);
        if (w.p.kind === "pc") assert.match(out(sim, w.sw.id, "show mac address-table"), new RegExp("^\\s+" + w.p.vlan + "\\s+" + w.p.mac.replace(/\./g, "\\.") + "\\s+DYNAMIC\\s+" + w.port.replace("/", "\\/") + "$", "m"), name + " heard on its port");
        else assert.match(out(sim, w.sw.id, "show interfaces " + w.port.toLowerCase()), new RegExp("Description: .*" + name.slice(0, 12)), name + "'s port names it");
        if (GEAR[w.p.kind].caps) assert.match(row(out(sim, w.sw.id, "show lldp neighbors"), name.slice(0, 20)), new RegExp("\\s" + w.port.replace("/", "\\/") + " "), name + " over LLDP");
      });
    });
    const readers = new Set(); for (let k = 1; k <= 10; k++) readersOf1(k).forEach(function (r) { readers.add(r); });
    register().filter(function (f) { return f.building === 1 && f.cls === "Badge reader"; }).forEach(function (f) { assert.ok(readers.has(f.asset) && whereIs1(f.asset).p.kind === "door", f.asset + " on no door controller"); });
    assert.equal(readers.size, 24);
  },
  "every port in use reads connected in its own column": function (sim) {
    SWS.forEach(function (x) {
      const S = out(sim, x.id, "show interfaces status");
      Object.keys(x.ports).forEach(function (n) { assert.match(row(S, n), /^\S+\s+.{18} connected /, x.id + " " + n + ": " + row(S, n)); });
    });
  },
  "every powered device gets its class, and no switch gives more than it has": function (sim) {
    SWS.forEach(function (x) {
      const P = out(sim, x.id, "show power inline");
      if (x.model === "MSW-1100") { assert.match(P, /gives no power/, x.id); return; }
      const m = P.match(/^1\s+([\d.]+)\s+([\d.]+)\s+(-?[\d.]+)$/m); assert.ok(m, x.id + ": " + P.slice(0, 200));
      let sum = 0;
      Object.keys(x.ports).forEach(function (n) {
        const p = x.ports[n], cls = p.phone ? 2 : GEAR[p.kind].cls, r = row(P, n);
        if (!cls) { assert.match(r, /\soff\s/, x.id + " " + n + " powers a " + p.kind); return; }
        sum += CLASS_W[cls]; assert.match(r, new RegExp("\\son\\s+" + CLASS_W[cls].toFixed(1) + "\\s+\\S+\\s+" + cls + "\\s"), x.id + " " + n + ": " + r);
      });
      assert.equal(+m[2], +sum.toFixed(1), x.id + " used"); assert.ok(+m[2] <= +m[1], x.id + " over its budget: " + m[0]);
    });
    SWS.forEach(function (x) { if (x.model !== "MSW-1100") return; Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; assert.ok(!GEAR[p.kind].cls || p.kind === "pc", x.id + " " + n + ": a " + p.kind + " on a switch that gives no power"); }); });
  },
  "every desk phone is on the voice VLAN, its computer behind it on the desk's VLAN": function (sim) {
    let phones = 0;
    SWS.forEach(function (x) {
      const T = out(sim, x.id, "show mac address-table");
      Object.keys(x.ports).forEach(function (n) {
        const p = x.ports[n]; if (p.kind !== "pc") return;
        assert.match(T, new RegExp("^\\s+" + p.vlan + "\\s+" + p.mac.replace(/\./g, "\\.") + "\\s+DYNAMIC\\s+" + n.replace("/", "\\/") + "$", "m"), x.id + " " + n + " computer");
        if (!p.phone) return; phones++;
        assert.match(T, new RegExp("^\\s+70\\s+" + p.phone.mac.replace(/\./g, "\\.") + "\\s+DYNAMIC\\s+" + n.replace("/", "\\/") + "$", "m"), x.id + " " + n + " phone");
        assert.match(out(sim, x.id, "show interfaces " + n.toLowerCase() + " switchport"), /^Voice VLAN: 70 \(VOICE\)$/m, x.id + " " + n);
      });
    });
    assert.equal(phones, C.phones);
  },
  "spanning tree: each tenant's switches lead its VLANs, the cores Kedalion's; every closet's way to the root is its uplink": function (sim) {
    const rootOf = function (id, v) { return (out(sim, id, "show spanning-tree vlan " + v).match(/Root ID\s+Priority\s+\d+\s+Address\s+(\S+)/) || [])[1]; };
    const mac = function (id) { return sim.d[id].sw.mac; };
    SWS.forEach(function (x) {
      allowedOf1(x.closet).forEach(function (v) {
        const o = ownerOf(v), lead = o === "kedalion" ? (v % 2 ? "b1core2" : "b1core1") : o === "harrowgate" ? (v % 2 ? "hasw2" : "hasw1") : (v % 2 ? "ppsw2" : "ppsw1");
        assert.equal(rootOf(x.id, v), mac(lead), x.id + " VLAN " + v);
      });
      assert.match(out(sim, x.id, "show spanning-tree vlan " + allowedOf1(x.closet)[0]), new RegExp("Port\\s+\\d+ \\(" + longName(x.uplink) + "\\)"), x.id + " root port");
    });
  },
  "DHCP snooping: every computer and phone on a new switch bound to its own port, the uplink trusted": function (sim) {
    SWS.forEach(function (x) {
      const B = out(sim, x.id, "show ip dhcp snooping binding");
      if (x.model === "MSW-1100") { assert.match(B, /Total number of bindings: 0/, x.id); return; }
      let k = 0;
      Object.keys(x.ports).forEach(function (pn) {
        const p = x.ports[pn], long = longName(pn), m = function (q) { return q.mac.replace(/\./g, "").replace(/(..)(?!$)/g, "$1:").toUpperCase(); };
        if (p.dhcp) { k++; assert.match(B, new RegExp("^" + m(p) + "\\s+" + p.ip.replace(/\./g, "\\.") + "\\s+\\d+\\s+dhcp-snooping\\s+" + p.vlan + "\\s+" + long + "$", "m"), x.id + " " + pn); }
        if (p.phone) { k++; assert.match(B, new RegExp("^" + m(p.phone) + "\\s+" + p.phone.ip.replace(/\./g, "\\.") + "\\s+\\d+\\s+dhcp-snooping\\s+70\\s+" + long + "$", "m"), x.id + " " + pn + " phone"); }
      });
      assert.match(B, new RegExp("Total number of bindings: " + k + "$"), x.id);
      assert.match(out(sim, x.id, "show running-config"), new RegExp("interface " + longName(x.uplink) + "\\n(?: [^\\n]*\\n)* ip dhcp snooping trust\\n"), x.id + " uplink trusted");
    });
  },
  "pings: Kedalion's gear answers its own side, a tenant's its own, a desk computer doesn't, and the test bays nobody": function (sim) {
    const at = function (n) { const w = whereIs1(n); assert.ok(w, n); return w.p.ip; };
    assert.ok(pingOk(sim, "b1core1", at("B1-CAM-010")), "core 1 to a camera inside");
    assert.ok(pingOk(sim, "core1", at("B1-CAM-250")), "Building 2's core 1 to a range camera");
    assert.ok(pingOk(sim, "b1core2", at("B1-AP-30")), "core 2 to an access point");
    assert.ok(pingOk(sim, "b1core1", at("B1-DOOR-03")), "core 1 to a door controller");
    assert.ok(pingOk(sim, "b1core1", "10.10.10.60"), "core 1 to the wireless controller");
    assert.ok(pingOk(sim, "hasw1", at("HAS-GCS-01")), "Harrowgate's switch to its ground control station");
    assert.ok(pingOk(sim, "ppsw1", at("PPS-IMG-01")), "Prairie Point's switch to an imaging server");
    assert.ok(pingOk(sim, "ppsw1", at("PPS-TB1-SRV1-BMC")), "Prairie Point's switch to a BMC");
    assert.ok(!pingOk(sim, "hasw1", at("B1-PC-0100")), "a Windows desk computer answered");
    assert.ok(!pingOk(sim, "b1core1", at("HAS-GCS-01")), "Kedalion's core reached into Harrowgate's half");
    assert.ok(!pingOk(sim, "ppsw1", at("PPS-TB1-SRV1")), "a test-bay server answered from outside its bay");
    assert.ok(!pingOk(sim, "ppsw2", at("PPS-BURN-SRV01")), "a burn-in server answered from outside the room");
  },
  "the test bays: each only on IDF-09's switches, the tenant's switches and the distribution switch, gatewayed nowhere": function (sim) {
    const bays = SWS.filter(function (x) { return Object.keys(x.ports).some(function (k) { return BAYV.indexOf(x.ports[k].vlan) >= 0; }); });
    assert.ok(bays.length && bays.every(function (x) { return x.closet.n === 9; }), "a test bay's server outside IDF-09");
    SWS.forEach(function (x) { const V = out(sim, x.id, "show vlan brief"); BAYV.forEach(function (v) { assert.equal(new RegExp("^" + v + " ", "m").test(V), x.closet.n === 9, x.id + " VLAN " + v); }); });
    ["ppsw1", "ppsw2", "b1core1", "b1core2", "fwpps"].forEach(function (id) { const I = out(sim, id, id === "fwpps" ? "show interface ip brief" : "show ip interface brief"); BAYV.forEach(function (v) { assert.ok(!new RegExp("10\\.10\\." + v + "\\.").test(I), id + " has an address in VLAN " + v); }); });
    const img = SWS.reduce(function (a, x) { return a.concat(Object.keys(x.ports).filter(function (k) { return x.ports[k].kind === "img"; }).map(function (k) { return [x, k]; })); }, []);
    assert.equal(img.length, 2, "two imaging servers");
    img.forEach(function (q) { assert.match(out(sim, q[0].id, "show interfaces trunk"), new RegExp("^" + q[1].replace("/", "\\/") + "\\s+" + vlanText(BAYV.concat([140])) + "$", "m"), q[0].id + " " + q[1]); });
  },
  "the counts add up to the building's": function () {
    assert.equal(SWS.length, 34); assert.equal(C.pcs, 600); assert.equal(C.itDesks, 6); assert.equal(C.phones, 164); assert.equal(C.aps, 48); assert.equal(C.doors, 10); assert.equal(C.printers, 18); assert.equal(C.cameras, 273);
    assert.equal(idfs1().length, 12);
    const cams = function (v) { let k = 0; SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; if (/dome|ptz|bullet|turret/.test(p.kind) && p.vlan === v) k++; }); }); return k; };
    assert.equal(cams(CAMV.harrowgate) + cams(CAMV.prairiepoint), 140, "inside"); assert.equal(cams(51), 83, "outside"); assert.equal(cams(54), 50, "the range");
    const ips = new Set(); SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; for (const a of [p.ip].concat(p.phone ? [p.phone.ip] : [])) { assert.ok(!ips.has(a), "address used twice: " + a); ips.add(a); assert.match(a, /^10\.10\.\d+\.\d+$/, a); assert.ok(+a.split(".")[3] >= 10 && +a.split(".")[3] < 255, a); } }); });
    const macs = new Set(); SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; for (const m of [p.mac].concat(p.phone ? [p.phone.mac] : [])) { assert.ok(!macs.has(m), "MAC used twice: " + m); macs.add(m); assert.match(m, /^[0-9a-f][26ae]/, m + " not locally administered"); } }); });
    SWS.forEach(function (x) { assert.ok(Object.keys(x.ports).length <= 48, x.id + " has more than its 48 ports"); });
  }
};
let shared = null; const fresh = function () { return makeB2Sim(); };
for (const [name, check] of Object.entries(CHECKS)) test("Building 1's closets: " + name, function () { check(shared || (shared = fresh())); });

/* the plants: one fault each in a fresh network, typed the way a technician's slip would be (or, where nothing typed could do it,
   changed in the network's data), and the check that must catch it */
const typed = function (sim, id, lines) { const x = sim.d[id], S = session(x.sw); S.mode = "priv"; S.pending = null; S.fresh = false;
  ["configure terminal"].concat(lines, ["end"]).forEach(function (l) { const r = exec(S, l); (r.out || []).forEach(function (o) { if (/^% ?(Invalid|Incomplete|Ambiguous)|^ERROR/.test(o)) throw new Error("plant line refused: " + l + " -> " + o); }); }); sim.relink({}); };
const PLANTS = [
  ["an old switch taken for a new one in the records", "the register's 34 switches are where it says, and the right model", function (s) { s.d.b1i04s1.sw.modelText = "MSW-2900P (48 x 10/100/1000 PoE+, 4 x SFP+, layer 3)"; }],
  ["a closet switch's uplink shut", "every closet switch's uplink is a trunk on fibre to the MDF, up at 1 Gb/s at both ends", function (s) { typed(s, "b1i08s2", ["interface te0/1", "shutdown"]); }],
  ["a 10 Gb/s module at one end of a 1 Gb/s run", "every closet switch's uplink is a trunk on fibre to the MDF, up at 1 Gb/s at both ends", function (s) { s.d.b1i11s1.sfp["Te0/1"] = "10GBASE-SR"; s.relink({}); }],
  ["a desk VLAN taken off a closet's trunk at the distribution switch", "each closet's trunk carries only its own VLANs, nothing untagged, and never the other tenant's", function (s) { typed(s, "b1dist", ["interface te0/19", "switchport trunk allowed vlan remove 131"]); }],
  ["Prairie Point's VLAN let onto a Harrowgate closet", "each closet's trunk carries only its own VLANs, nothing untagged, and never the other tenant's", function (s) { typed(s, "b1i02s2", ["vlan 131", "exit"]); }],
  ["a trunk's native VLAN put back to 1", "each closet's trunk carries only its own VLANs, nothing untagged, and never the other tenant's", function (s) { typed(s, "b1i12s2", ["interface te0/1", "no switchport trunk native vlan"]); }],
  ["a closet switch given an address on a tenant's VLAN", "a closet switch routes nothing: its one address is on VLAN 10", function (s) { typed(s, "b1i07s2", ["interface vlan 131", "ip address 10.10.131.250 255.255.255.0", "no shutdown"]); }],
  ["port security off one desk", "the old switches show the register's open finding; the new ones close it", function (s) { typed(s, "b1i10s2", ["interface gi0/7", "no switchport port-security"]); }],
  ["BPDU guard off an imaging server's trunk", "the old switches show the register's open finding; the new ones close it", function (s) { typed(s, "b1i09s2", ["interface gi0/1", "no spanning-tree bpduguard enable"]); }],
  ["an old switch given BPDU guard the register doesn't know of", "the old switches show the register's open finding; the new ones close it", function (s) { typed(s, "b1i05s1", ["interface fa0/3", "spanning-tree bpduguard enable"]); }],
  ["a camera's port moved to the printers' VLAN", "every device the register lists in Building 1's closets is on the port the switch says", function (s) { const w = whereIs1("B1-CAM-020"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "switchport access vlan 113"]); }],
  ["a recorder unplugged", "every device the register lists in Building 1's closets is on the port the switch says", function (s) { const w = whereIs1("B1-NVR-2"); delete s.d[w.sw.id].attached[w.port]; s.relink({}); }],
  ["a desk's port shut", "every port in use reads connected in its own column", function (s) { const w = whereIs1("B1-PC-0333"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "shutdown"]); }],
  ["a switch's power budget overstated by half", "every powered device gets its class, and no switch gives more than it has", function (s) { s.d.b1i03s2.sw.poeBudget = 400; }],
  ["a desk's voice VLAN taken off", "every desk phone is on the voice VLAN, its computer behind it on the desk's VLAN", function (s) { const w = whereIs1("KD210-X5001"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "no switchport voice vlan"]); }],
  ["a closet switch made the root for a Harrowgate VLAN", "spanning tree: each tenant's switches lead its VLANs, the cores Kedalion's; every closet's way to the root is its uplink", function (s) { typed(s, "b1i01s3", ["spanning-tree vlan 99 priority 4096"]); }],
  ["the distribution switch made the root for a Prairie Point VLAN", "spanning tree: each tenant's switches lead its VLANs, the cores Kedalion's; every closet's way to the root is its uplink", function (s) { typed(s, "b1dist", ["spanning-tree vlan 131 priority 0"]); }],
  ["snooping's trust taken off an uplink", "DHCP snooping: every computer and phone on a new switch bound to its own port, the uplink trusted", function (s) { typed(s, "b1i11s2", ["interface te0/1", "no ip dhcp snooping trust"]); }],
  ["a ground control station's port shut", "pings: Kedalion's gear answers its own side, a tenant's its own, a desk computer doesn't, and the test bays nobody", function (s) { const w = whereIs1("HAS-GCS-01"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "shutdown"]); }],
  ["a gateway given to a test bay", "pings: Kedalion's gear answers its own side, a tenant's its own, a desk computer doesn't, and the test bays nobody", function (s) { typed(s, "ppsw1", ["interface vlan 134", "ip address 10.10.134.1 255.255.255.0", "no shutdown"]); }],
  ["a test bay let onto another closet", "the test bays: each only on IDF-09's switches, the tenant's switches and the distribution switch, gatewayed nowhere", function (s) { typed(s, "b1i08s1", ["vlan 135", "exit"]); }],
  ["an imaging server's trunk missing a bay", "the test bays: each only on IDF-09's switches, the tenant's switches and the distribution switch, gatewayed nowhere", function (s) { const w = whereIs1("PPS-IMG-02"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "switchport trunk allowed vlan remove 137"]); }]
];
for (const [what, name, plant] of PLANTS) test("Building 1's closets plant caught: " + what, function () {
  const sim = fresh(); plant(sim);
  assert.throws(function () { CHECKS[name](sim); }, undefined, name + " passed with " + what);
});
