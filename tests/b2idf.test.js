/* Building 2's twelve closets (slice 2): every check is asked of the running network through the read-only command line, the way a
   student would ask it, and each is shown to fail on a fault planted in a fresh copy (the plants at the end). Run with
   node --test tests/*.test.js */
import test from "node:test";
import assert from "node:assert/strict";
import { makeB2Sim, viewSession, CONFIG_ERRORS, MES, SERVICES } from "../js/kd/b2net.js";
import { closets, allowedOf, OLD, GEAR, CLASS_W, CLOSETS, whereIs, readersOf, MODELS } from "../js/kd/b2idf.js";
import { register, STILL } from "../js/kd/vulns.js";
import { session, exec } from "../js/net/swcli.js";

const C = closets(), SWS = C.switches;
const out = function (sim, id, line) { return viewSession(sim, id).run(line).out.join("\n"); };
const row = function (text, port) { return text.split("\n").find(function (l) { return l.startsWith(port + " "); }) || ""; };
const vlanText = function (list) { const out = []; let a = null, b = null; list.forEach(function (v) { if (a === null) { a = b = v; return; } if (v === b + 1) { b = v; return; } out.push(a === b ? String(a) : a + "-" + b); a = b = v; }); out.push(a === b ? String(a) : a + "-" + b); return out.join(","); };
const pingOk = function (sim, id, to) { return /Success rate is 100 percent/.test(out(sim, id, "ping " + to)); };

const CHECKS = {
  "every line typed into the closet switches was taken": function () { assert.deepEqual(CONFIG_ERRORS, []); },
  "the register's switches are where it says, and the right model": function (sim) {
    const names = register().filter(function (f) { return f.cls === "MSW-1100" && f.building === 2; }).map(function (f) { return f.asset; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
    assert.deepEqual(SWS.map(function (x) { return x.asset; }).sort(), names, "41 switches, the register's names");
    CLOSETS.forEach(function (c) { assert.equal(SWS.filter(function (x) { return x.closet === c; }).length, c.n <= 5 ? 4 : 3, c.name); });
    const still = STILL.switches[2].map(function (i) { return "B2-IDF-" + String(1 + (i % 12)).padStart(2, "0") + "-SW" + (1 + Math.floor(i / 12)); });
    SWS.forEach(function (x) {
      const model = (out(sim, x.id, "show version").match(/^Model number: (\S+)/m) || [])[1];
      assert.equal(model, still.indexOf(x.asset) >= 0 ? "MSW-1100" : "MSW-2900P", x.asset);
      assert.match(out(sim, x.id, "show running-config"), new RegExp("^hostname " + x.host + "$", "m"));
    });
  },
  "every closet switch's uplink is a trunk on fibre, up at 1 Gb/s at both ends": function (sim) {
    const D = out(sim, "dist", "show interfaces status");
    SWS.forEach(function (x) {
      assert.match(row(out(sim, x.id, "show interfaces status"), x.uplink), /connected\s+trunk\s+a-full\s+a-1000\s+1000BaseSX/, x.id + " " + x.uplink);
      assert.match(row(D, x.distPort), new RegExp(x.host + "\\s+connected\\s+trunk\\s+a-full\\s+a-1000\\s+1000BaseSX"), "dist " + x.distPort);
    });
  },
  "each closet's trunk carries only its own VLANs, nothing untagged": function (sim) {
    const D = out(sim, "dist", "show interfaces trunk");
    SWS.forEach(function (x) {
      const want = vlanText(allowedOf(x.closet)), T = out(sim, x.id, "show interfaces trunk");
      assert.match(T, new RegExp("^" + x.uplink + "\\s+on \\(no DTP\\)\\s+802\\.1q\\s+trunking\\s+999$", "m"), x.id);
      assert.match(T, new RegExp("^" + x.uplink + "\\s+" + want + "$", "m"), x.id + " allows " + want);
      assert.match(D, new RegExp("^" + x.distPort + "\\s+" + want + "$", "m"), "dist " + x.distPort + " allows " + want);
    });
  },
  "the production VLANs reach the floor's closets and its firewall, never an office closet or a core": function (sim) {
    SWS.forEach(function (x) {
      const V = out(sim, x.id, "show vlan brief"), has = /^30 /m.test(V);
      assert.equal(has, x.closet.kind === "production", x.id + " VLAN 30");
      assert.ok(!/^31 /m.test(V), x.id + " has VLAN 31 (the wireless controller's, never a closet's)");
    });
    for (const c of ["core1", "core2"]) assert.ok(!/^3[01] /m.test(out(sim, c, "show vlan brief")), c);
    assert.match(row(out(sim, "dist", "show interfaces status"), "Gi0/1"), /connected\s+30 /);
    assert.match(row(out(sim, "dist", "show interfaces status"), "Gi0/2"), /connected\s+31 /);
  },
  "the old switches show the register's open finding; the new ones close it on every port in use": function (sim) {
    const R = register().filter(function (f) { return f.building === 2 && f.cls === "MSW-1100"; });
    SWS.forEach(function (x) {
      const old = OLD.indexOf(x.id) >= 0, cfg = out(sim, x.id, "show running-config"), ps = out(sim, x.id, "show port-security");
      const edge = R.find(function (f) { return f.asset === x.asset && f.kind === "sw-edge"; });
      assert.equal(edge.status, old ? "In remediation" : "Closed", x.asset + " sw-edge");
      ["sw-telnet", "sw-snmp", "sw-http"].forEach(function (k) { assert.equal(R.find(function (f) { return f.asset === x.asset && f.kind === k; }).status, "Closed", x.asset + " " + k); });
      assert.ok(!/transport input (telnet|all)/.test(cfg) && /transport input ssh/.test(cfg) && !/snmp-server community public/.test(cfg) && !/ip http server/.test(cfg), x.id + ": telnet, SNMP or HTTP open");
      if (old) { assert.ok(!/port-security|bpduguard/.test(cfg), x.id + " has port security or BPDU guard: the register says it hasn't"); return; }
      Object.keys(x.ports).forEach(function (n) {
        assert.match(ps, new RegExp("^\\s+" + n.replace("/", "\\/") + "\\s+" + (x.ports[n].phone ? 3 : 1) + "\\s+" + (x.ports[n].phone ? 2 : 1) + "\\s+0\\s+Restrict", "m"), x.id + " " + n + " port security");
        const block = cfg.split("\ninterface ").find(function (b) { return b.startsWith("GigabitEthernet" + n.slice(2) + "\n"); }) || "";
        assert.match(block, /spanning-tree bpduguard enable/, x.id + " " + n + " BPDU guard");
      });
    });
  },
  "every device the register lists in Building 2's closets is on the port the switch says": function (sim) {
    /* how many the register's population has in Building 2 (vulns.js), and how many the closets hold */
    const want = { Camera: ["dome", "ptz", "bullet", "turret", "ptzold"], NVR: ["nvr"], "Door controller": ["door"], Printer: ["printer"], PLC: ["plc"], HMI: ["hmi"] }, count = { Camera: 213, NVR: 8, "Door controller": 14, Printer: 30, PLC: 24, HMI: 16 }, names = {};
    Object.keys(want).forEach(function (cls) { let n = 0; SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (p) { if (want[cls].indexOf(x.ports[p].kind) >= 0) n++; }); }); assert.equal(n, count[cls], cls + " plugged in"); });
    register().filter(function (f) { return f.building === 2 && want[f.cls]; }).forEach(function (f) { (names[f.cls] = names[f.cls] || new Set()).add(f.asset); });
    Object.keys(want).forEach(function (cls) {
      assert.ok(names[cls].size > 0, cls);
      names[cls].forEach(function (name) {
        const w = whereIs(name); assert.ok(w && w.port, name + " is plugged in nowhere");
        const st = row(out(sim, w.sw.id, "show interfaces status"), w.port);
        /* the status in its own column, after the name cut at 18 and a space, as a switch prints it (a long name once ran into it:
           "DOOR B2-DOOR-01 (RDconnected", which the closet page read as not seen) */
        assert.match(st, new RegExp("^\\S+\\s+.{18} connected\\s+" + w.p.vlan + " "), name + " on " + w.sw.id + " " + w.port + ": " + st);
        assert.match(out(sim, w.sw.id, "show interfaces " + w.port.toLowerCase()), new RegExp("Description: .*" + name), name + "'s port names it");
        if (GEAR[w.p.kind].caps) assert.match(row(out(sim, w.sw.id, "show lldp neighbors"), name), new RegExp("^" + name + "\\s+" + w.port.replace("/", "\\/") + " "), name + " over LLDP");
      });
    });
    const readers = new Set(); for (let k = 1; k <= 14; k++) readersOf(k).forEach(function (r) { readers.add(r); });
    register().filter(function (f) { return f.building === 2 && f.cls === "Badge reader"; }).forEach(function (f) { assert.ok(readers.has(f.asset) && whereIs(f.asset).p.kind === "door", f.asset + " on no door controller"); });
    assert.equal(readers.size, 36);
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
  "spanning tree: the cores lead the office VLANs, the distribution switch the floor's; every closet's way to the root is its uplink": function (sim) {
    const rootOf = function (id, v) { return (out(sim, id, "show spanning-tree vlan " + v).match(/Root ID\s+Priority\s+\d+\s+Address\s+(\S+)/) || [])[1]; };
    const mac = function (id) { return sim.d[id].sw.mac; };
    SWS.forEach(function (x) {
      allowedOf(x.closet).forEach(function (v) {
        const want = v === 30 ? mac("dist") : v % 2 === 0 ? mac("core1") : mac("core2");
        assert.equal(rootOf(x.id, v), want, x.id + " VLAN " + v);
      });
      const S = out(sim, x.id, "show spanning-tree vlan " + allowedOf(x.closet)[0]), long = { Te: "TenGigabitEthernet", Gi: "GigabitEthernet" }[x.uplink.slice(0, 2)] + x.uplink.slice(2);
      assert.match(S, new RegExp("Port\\s+\\d+ \\(" + long + "\\)"), x.id + " root port");
    });
  },
  "DHCP snooping: every computer and phone on a new switch bound to its own port, the uplink trusted": function (sim) {
    SWS.forEach(function (x) {
      const B = out(sim, x.id, "show ip dhcp snooping binding");
      if (x.model === "MSW-1100") { assert.match(B, /Total number of bindings: 0/, x.id); return; }
      let n = 0;
      Object.keys(x.ports).forEach(function (pn) {
        const p = x.ports[pn], long = "GigabitEthernet" + pn.slice(2), m = function (q) { return q.mac.replace(/\./g, "").replace(/(..)(?!$)/g, "$1:").toUpperCase(); };
        if (p.dhcp) { n++; assert.match(B, new RegExp("^" + m(p) + "\\s+" + p.ip.replace(/\./g, "\\.") + "\\s+\\d+\\s+dhcp-snooping\\s+" + p.vlan + "\\s+" + long + "$", "m"), x.id + " " + pn); }
        if (p.phone) { n++; assert.match(B, new RegExp("^" + m(p.phone) + "\\s+" + p.phone.ip.replace(/\./g, "\\.") + "\\s+\\d+\\s+dhcp-snooping\\s+70\\s+" + long + "$", "m"), x.id + " " + pn + " phone"); }
      });
      assert.match(B, new RegExp("Total number of bindings: " + n + "$"), x.id);
      assert.match(out(sim, x.id, "show running-config"), new RegExp("interface TenGigabitEthernet0/1\\n(?: [^\\n]*\\n)* ip dhcp snooping trust\\n"), x.id + " uplink trusted");
    });
  },
  "pings: what answers does, a desk computer doesn't, and the floor only from its own side": function (sim) {
    const cam = whereIs("B2-CAM-150").p, ap = whereIs("B2-AP-30").p, pc = whereIs("RVM-PC-0500").p, plc = whereIs("RVM-LINE2-PLC1").p;
    assert.ok(pingOk(sim, "core1", cam.ip), "core 1 to a camera");
    assert.ok(pingOk(sim, "core2", ap.ip), "core 2 to an access point");
    assert.ok(pingOk(sim, "i09s1", "10.20.70.20"), "a closet switch to a phone");
    assert.ok(!pingOk(sim, "core1", pc.ip), "a Windows desk computer answered");
    assert.ok(!pingOk(sim, "core1", plc.ip), "the office side reached a line controller");
  },
  "the production firewall: the floor reaches the MES server and the time, nothing else, and every other try is logged": function (sim) {
    const pt = function (line) { return (out(sim, "fwprod", "packet-tracer input " + line).match(/^Action: (\w+)/m) || [])[1]; };
    assert.equal(pt("prodwired tcp 10.20.30.111 1025 " + MES.ip + " 443"), "allow");
    assert.equal(pt("prodwired udp 10.20.30.11 1025 " + SERVICES.ntp + " 123"), "allow");
    assert.equal(pt("prodwifi tcp 10.20.31.40 1025 " + MES.ip + " 443"), "allow");
    for (const to of ["8.8.8.8 443", "203.0.113.200 8443", "10.20.110.11 53", "10.20.60.50 445"]) assert.equal(pt("prodwired tcp 10.20.30.111 1025 " + to), "drop", "the floor to " + to);
    assert.equal(pt("prodwifi tcp 10.20.31.40 1025 8.8.8.8 443"), "drop");
    assert.equal(pt("office tcp " + MES.ip + " 40000 10.20.30.11 502"), "allow");
    assert.equal(pt("office tcp 10.20.60.50 40000 10.20.30.11 502"), "drop");
    const A = out(sim, "fwprod", "show running-config access-list");
    assert.match(A, /^access-list PROD-OUT extended deny ip any any log$/m); assert.match(A, /^access-list WIFI-OUT extended deny ip any any log$/m);
  },
  "the counts add up to the building's": function () {
    assert.equal(SWS.length, 41); assert.equal(C.pcs, 624); assert.equal(C.itPcs, 60); assert.equal(C.phones, 190); assert.equal(C.aps, 48); assert.equal(C.doors, 14);
    const ips = new Set(); SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; for (const a of [p.ip].concat(p.phone ? [p.phone.ip] : [])) { assert.ok(!ips.has(a), "address used twice: " + a); ips.add(a); assert.ok(+a.split(".")[3] >= 10 && +a.split(".")[3] <= 254, a); } }); });
    const macs = new Set(); SWS.forEach(function (x) { Object.keys(x.ports).forEach(function (n) { const p = x.ports[n]; for (const m of [p.mac].concat(p.phone ? [p.phone.mac] : [])) { assert.ok(!macs.has(m), "MAC used twice: " + m); macs.add(m); assert.match(m, /^[0-9a-f][26ae]/, m + " not locally administered"); } }); });
    SWS.forEach(function (x) { assert.ok(Object.keys(x.ports).length <= 47, x.id + " has no spare port"); });
  }
};
let shared = null; const fresh = function () { return makeB2Sim(); };
for (const [name, check] of Object.entries(CHECKS)) test("Building 2's closets: " + name, function () { check(shared || (shared = fresh())); });

/* the plants: one fault each in a fresh network, typed the way a technician's slip would be (or, where nothing typed could do it,
   changed in the network's data), and the check that must catch it */
const typed = function (sim, id, lines) { const x = sim.d[id], S = session(x.sw); S.mode = "priv"; S.pending = null; S.fresh = false;
  ["configure terminal"].concat(lines, ["end"]).forEach(function (l) { const r = exec(S, l); (r.out || []).forEach(function (o) { if (/^% ?(Invalid|Incomplete|Ambiguous)|^ERROR/.test(o)) throw new Error("plant line refused: " + l + " -> " + o); }); }); sim.relink({}); };
const PLANTS = [
  ["an old switch taken for a new one in the records", "the register's switches are where it says, and the right model", function (s) { s.d.i10s1.sw.modelText = "MSW-2900P (48 x 10/100/1000 PoE+, 4 x SFP+, layer 3)"; }],
  ["a closet switch's uplink shut", "every closet switch's uplink is a trunk on fibre, up at 1 Gb/s at both ends", function (s) { typed(s, "i04s3", ["interface te0/1", "shutdown"]); }],
  ["a 10 Gb/s module at one end of a 1 Gb/s run", "every closet switch's uplink is a trunk on fibre, up at 1 Gb/s at both ends", function (s) { s.d.i02s1.sfp["Te0/1"] = "10GBASE-SR"; s.relink({}); }],
  ["finance's VLAN taken off its trunk at the distribution switch", "each closet's trunk carries only its own VLANs, nothing untagged", function (s) { typed(s, "dist", ["interface te0/25", "switchport trunk allowed vlan remove 60"]); }],
  ["a trunk's native VLAN put back to 1", "each closet's trunk carries only its own VLANs, nothing untagged", function (s) { typed(s, "i12s2", ["interface te0/1", "no switchport trunk native vlan"]); }],
  ["production's VLAN let onto an office closet", "the production VLANs reach the floor's closets and its firewall, never an office closet or a core", function (s) { typed(s, "dist", ["interface te0/33", "switchport trunk allowed vlan add 30"]); typed(s, "i10s1", ["vlan 30", "exit", "interface gi0/1", "switchport trunk allowed vlan add 30"]); }],
  ["port security off one desk", "the old switches show the register's open finding; the new ones close it on every port in use", function (s) { typed(s, "i12s1", ["interface gi0/7", "no switchport port-security"]); }],
  ["BPDU guard off one camera", "the old switches show the register's open finding; the new ones close it on every port in use", function (s) { typed(s, "i03s2", ["interface gi0/5", "no spanning-tree bpduguard enable"]); }],
  ["an old switch given BPDU guard the register doesn't know of", "the old switches show the register's open finding; the new ones close it on every port in use", function (s) { typed(s, "i08s1", ["interface fa0/3", "spanning-tree bpduguard enable"]); }],
  ["Telnet let back onto a new switch", "the old switches show the register's open finding; the new ones close it on every port in use", function (s) { typed(s, "i05s4", ["line vty 0 15", "transport input telnet ssh"]); }],
  ["a camera's port moved to the printers' VLAN", "every device the register lists in Building 2's closets is on the port the switch says", function (s) { typed(s, "i09s3", ["interface gi0/15", "switchport access vlan 20"]); }],
  ["a recorder unplugged", "every device the register lists in Building 2's closets is on the port the switch says", function (s) { delete s.d.i07s3.attached["Gi0/44"]; s.relink({}); }],
  ["a switch's power budget overstated by half", "every powered device gets its class, and no switch gives more than it has", function (s) { s.d.i01s2.sw.poeBudget = 300; }],
  ["a desk's voice VLAN taken off", "every desk phone is on the voice VLAN, its computer behind it on the desk's VLAN", function (s) { typed(s, "i09s2", ["interface gi0/4", "no switchport voice vlan"]); }],
  ["a closet switch made the root for VLAN 40", "spanning tree: the cores lead the office VLANs, the distribution switch the floor's; every closet's way to the root is its uplink", function (s) { typed(s, "i02s3", ["spanning-tree vlan 40 priority 4096"]); }],
  ["a floor closet's switch made the root for VLAN 30", "spanning tree: the cores lead the office VLANs, the distribution switch the floor's; every closet's way to the root is its uplink", function (s) { typed(s, "i06s1", ["spanning-tree vlan 30 priority 8192"]); }],
  ["snooping's trust taken off an uplink", "DHCP snooping: every computer and phone on a new switch bound to its own port, the uplink trusted", function (s) { typed(s, "i11s2", ["interface te0/1", "no ip dhcp snooping trust"]); }],
  ["a camera's port shut", "pings: what answers does, a desk computer doesn't, and the floor only from its own side", function (s) { const w = whereIs("B2-CAM-150"); typed(s, w.sw.id, ["interface " + w.port.toLowerCase(), "shutdown"]); }],
  ["the floor's deny rule turned to a permit", "the production firewall: the floor reaches the MES server and the time, nothing else, and every other try is logged", function (s) { typed(s, "fwprod", ["no access-list PROD-OUT extended deny ip any any log", "access-list PROD-OUT extended permit ip any any"]); }],
  ["the office side opened to the line controllers", "the production firewall: the floor reaches the MES server and the time, nothing else, and every other try is logged", function (s) { typed(s, "fwprod", ["access-list OFFICE-IN extended permit tcp any 10.20.30.0 255.255.255.0 eq 502"]); }]
];
for (const [what, name, plant] of PLANTS) test("closets plant caught: " + what, function () {
  const sim = fresh(); plant(sim);
  assert.throws(function () { CHECKS[name](sim); }, undefined, name + " passed with " + what);
});
test("the closets' models: three, each with its own ports", function () {
  assert.deepEqual(Object.keys(MODELS).sort(), ["MSW-1100", "MSW-2900P", "MSW-4800F"]);
});
