/* Building 1's MDF (slice 3): built by typing every device's commands, then checked against the design the lab describes
   (js/kd/b1net.js). Each check is also run against a copy with one fault planted, and must fail there: a check that can't fail
   proves nothing (node --test tests/*.test.js). */
import test from "node:test";
import assert from "node:assert/strict";
import { makeB2Sim, viewSession, CONFIG_ERRORS } from "../js/kd/b2net.js";
import { VLANS1, KVLANS1, TENANTS1, UPLINKS, LINKS1, HOSTS1, SAT, B1_IDS, tenantVlans } from "../js/kd/b1net.js";
import { session, exec } from "../js/net/swcli.js";

const out = function (sim, id, line) { return viewSession(sim, id).run(line).out.join("\n"); };
const ids = function (list) { return list.map(function (v) { return v.id; }); };
/* a VLAN list as the switch prints it ("10,50-54,62") back into numbers */
const expand = function (s) { const o = []; (s || "").split(",").forEach(function (p) { const m = /^(\d+)-(\d+)$/.exec(p); if (m) for (let k = +m[1]; k <= +m[2]; k++) o.push(k); else if (/^\d+$/.test(p)) o.push(+p); }); return o; };
const allowed = function (sim, id, port) { const m = new RegExp("^" + port.replace("/", "\\/") + "\\s+([\\d,-]+)$", "m").exec(out(sim, id, "show interfaces trunk").split("Vlans allowed on trunk")[1] || ""); return m ? expand(m[1]) : null; };
const vlansOn = function (sim, id) { return out(sim, id, "show vlan brief").split("\n").map(function (l) { const m = /^(\d+)\s/.exec(l); return m ? +m[1] : null; }).filter(function (v) { return v && v < 998 && v !== 1; }); };
const trace = function (sim, fw, line) { const o = out(sim, fw, "packet-tracer input " + line); const m = /Action: (allow|drop)/.exec(o); return m ? m[1] : "?"; };
const cut = function (sim, cid) { sim.net.cables.find(function (c) { return c.id === cid; }).a.seated = false; sim.relink({}); };
const T = ["harrowgate", "prairiepoint"];
const other = function (t) { return t === "harrowgate" ? "prairiepoint" : "harrowgate"; };
const third = function (t) { return +TENANTS1[t].block.net.split(".")[2]; };   /* the tenant block's first VLAN */

const CHECKS = {
  "every line typed was taken": function () { assert.deepEqual(CONFIG_ERRORS, []); },
  "45 VLANs: Kedalion's 9, each tenant's 18, each on the switches it belongs to and no others": function (sim) {
    assert.equal(VLANS1.length, 45); assert.equal(KVLANS1.length, 9); T.forEach(function (t) { assert.equal(tenantVlans(t).length, 18, t); });
    assert.deepEqual(vlansOn(sim, "b1dist").sort(function (a, b) { return a - b; }), ids(VLANS1).sort(function (a, b) { return a - b; }), "the distribution switch carries all 45");
    ["b1core1", "b1core2"].forEach(function (c) { assert.deepEqual(vlansOn(sim, c), ids(KVLANS1), c + " has only Kedalion's"); });
    T.forEach(function (t) { TENANTS1[t].sw.forEach(function (s) { assert.deepEqual(vlansOn(sim, s), ids(tenantVlans(t)), s + " has only " + t + "'s"); }); });
  },
  "each trunk carries only its owner's VLANs": function (sim) {
    ["b1core1", "b1core2"].forEach(function (c, i) { assert.deepEqual(allowed(sim, "b1dist", "Te0/4" + (7 + i)), ids(KVLANS1), "to " + c); assert.deepEqual(allowed(sim, c, "Gi0/25"), ids(KVLANS1), c + "'s uplink"); });
    T.forEach(function (t) { TENANTS1[t].sw.forEach(function (s, i) { const p = "Te0/4" + (t === "harrowgate" ? 3 + i : 5 + i); assert.deepEqual(allowed(sim, "b1dist", p), ids(tenantVlans(t)), "the distribution switch to " + s);
      assert.deepEqual(allowed(sim, s, "Gi0/25"), ids(tenantVlans(t)), s + "'s uplink"); }); });
  },
  "each pair leads its half of the gateways; the test bays and the burn-in room have none": function (sim) {
    const pairs = [[["b1core1", "b1core2"], KVLANS1]].concat(T.map(function (t) { return [TENANTS1[t].sw, tenantVlans(t)]; }));
    pairs.forEach(function (q) { q[1].forEach(function (v) {
      const lead = q[0][v.id % 2 === 0 ? 0 : 1], row = out(sim, lead, "show standby brief").split("\n").find(function (l) { return l.startsWith("Vl" + v.id + " "); });
      if (v.l2) { assert.equal(row, undefined, "VLAN " + v.id + " has a gateway"); q[0].forEach(function (s) { assert.ok(!new RegExp("^Vlan" + v.id + " ", "m").test(out(sim, s, "show ip interface brief")), s + " has an address on VLAN " + v.id); }); return; }
      assert.ok(row && / Active  local /.test(row), "VLAN " + v.id + ": " + lead + " active: " + row);
    }); });
    assert.equal(VLANS1.filter(function (v) { return v.l2; }).length, 5);
  },
  "OSPF: each core with Building 2's core over the fibre, the other core and both tenants' firewalls; each tenant switch with its firewall and its partner": function (sim) {
    const full = function (id, ip, iface) { assert.match(out(sim, id, "show ip ospf neighbor"), new RegExp(ip.replace(/\./g, "\\.") + "\\s+" + iface + "\\b"), id + " neighbour " + ip + " on " + iface); };
    UPLINKS.forEach(function (u) { full(u.b, u.ia, "GigabitEthernet0/26"); full(u.a, u.ib, "GigabitEthernet0/26"); });
    full("b1core1", "10.10.10.3", "Vlan10"); full("b1core2", "10.10.10.2", "Vlan10");
    LINKS1.filter(function (l) { return /^b1core/.test(l.a) && /^fw(has|pps)$/.test(l.b); }).forEach(function (l) { full(l.a, l.ib, "GigabitEthernet0/" + l.ap); });
    T.forEach(function (t) { const S = TENANTS1[t].sw; LINKS1.filter(function (l) { return l.a === TENANTS1[t].fw; }).forEach(function (l) { full(l.b, l.ia, "GigabitEthernet0/23"); });
      full(S[0], "10.10." + TENANTS1[t].mgmt + ".3", "Vlan" + TENANTS1[t].mgmt); });
    assert.match(out(sim, "fwhas", "show ospf neighbor"), /FULL/);
  },
  "routes: the default by OSPF from Building 2, each half's networks through its own firewall": function (sim) {
    ["b1core1", "b1core2"].forEach(function (c, i) { const r = out(sim, c, "show ip route"); assert.match(r, new RegExp("O\\*E2\\s+0\\.0\\.0\\.0/0 \\[110/1\\] via " + UPLINKS[i].ia.replace(/\./g, "\\.")), c + " default");
      T.forEach(function (t) { tenantVlans(t).filter(function (v) { return !v.l2; }).forEach(function (v) { assert.match(r, new RegExp("O\\s+10\\.10\\." + v.id + "\\.0/24 \\[110/\\d+\\] via [\\d.]+, GigabitEthernet0/" + (t === "harrowgate" ? 6 : 7)), c + " " + v.id); }); }); });
    const b2 = out(sim, "core1", "show ip route");
    VLANS1.filter(function (v) { return !v.l2; }).forEach(function (v) { assert.match(b2, new RegExp("O\\s+10\\.10\\." + v.id + "\\.0/24 .* via 10\\.10\\.255\\.2,"), "Building 2's core 1 learns " + v.id); });
    T.forEach(function (t) { TENANTS1[t].sw.forEach(function (s) { assert.match(out(sim, s, "show ip route"), /O\*E2\s+0\.0\.0\.0\/0 \[110\/1\] via 10\.10\.255\.(41|45|49|53), GigabitEthernet0\/23/, s + " default"); }); });
  },
  "the fibre runs to Building 2: single-mode, 1000BASE-LX at each end, both up at 1 Gb/s": function (sim) {
    UPLINKS.forEach(function (u, i) {
      const c = sim.net.cables.find(function (k) { return k.id === "c-uplink-" + (i + 1); }); assert.equal(c.fiber, "SMF"); assert.ok(sim.cableUp(c), "run " + (i + 1) + " up");
      [[u.a, "Gi0/26"], [u.b, "Gi0/26"]].forEach(function (e) { assert.match(out(sim, e[0], "show interfaces status").split("\n").find(function (l) { return l.startsWith(e[1] + " "); }) || "", /connected .* a-1000 1000BaseLX$/, e[0] + " " + e[1]); });
    });
  },
  "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site": function (sim) {
    T.forEach(function (t) {
      const F = TENANTS1[t].fw, me = third(t), you = third(other(t)), desk = "10.10." + (me + 1) + ".25", mg = "10.10." + TENANTS1[t].mgmt + ".2";
      const want = [
        ["inside tcp " + desk + " 50000 10.20." + TENANTS1[t].dc + ".20 443", "allow"], ["inside tcp " + desk + " 50000 10.20." + TENANTS1[other(t)].dc + ".20 443", "drop"],
        ["inside tcp " + desk + " 50000 10.20.124.20 443", "drop"], ["inside tcp " + desk + " 50000 10.10." + (you + 1) + ".15 445", "drop"],
        ["inside tcp " + desk + " 50000 8.8.8.8 443", "allow"], ["inside udp " + desk + " 50000 10.20.110.11 53", "allow"], ["inside tcp 10.20.62.15 50000 8.8.8.8 443", "drop"],
        ["outside tcp 10.20.110.40 40000 " + mg + " 22", "allow"], ["outside2 tcp 10.20.110.40 40000 " + mg + " 22", "allow"], ["outside icmp 10.20.110.30 8 0 " + mg, "allow"],
        ["outside tcp 10.20.62.15 40000 " + mg + " 22", "drop"], ["outside2 tcp 10.20.62.15 40000 " + mg + " 22", "drop"], ["outside tcp 10.20.110.40 40000 " + desk + " 3389", "drop"],
        ["outside2 tcp 10.10." + (you + 1) + ".15 50000 " + desk + " 445", "drop"],
        ["inside tcp " + desk + " 50000 10.20.60.20 445", "drop"], ["inside tcp " + desk + " 50000 10.20.10.2 22", "drop"], ["inside tcp " + desk + " 50000 10.20.110.40 443", "drop"],
        ["inside udp " + desk + " 50000 10.20.110.12 53", "allow"], ["inside udp 10.10." + (me + 1) + ".2 67 10.20.110.15 67", "allow"], ["inside udp " + desk + " 50000 10.20.110.10 123", "allow"]];
      want.forEach(function (w) { assert.equal(trace(sim, F, w[0]), w[1], F + ": " + w[0]); });
    });
  },
  "every Building 1 clock from kd-infra-01, the firewalls and the satellite edge included": function (sim) {
    B1_IDS.filter(function (id) { return sim.d[id].sw; }).forEach(function (id) { assert.match(out(sim, id, "show ntp status"), /Clock is synchronized, stratum 3, reference is 10\.20\.110\.10/, id); });
  },
  "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down": function (sim) {
    const via = function () { return sim.route("b1core1", "1.1.1.1"); };
    let r = via(); assert.ok(r.internet && r.isp === "isp" && r.nat && /^203\.0\.113\./.test(r.nat.global), "both up: " + JSON.stringify(r).slice(0, 200));
    assert.doesNotMatch(out(sim, "b1core1", "show ip route"), /^S\*/m, "the floating static stays out of the table");
    cut(sim, "c-uplink-1"); r = via(); assert.ok(r.internet && r.isp === "isp", "one run cut: " + JSON.stringify(r).slice(0, 200));
    cut(sim, "c-uplink-2"); r = via(); assert.ok(r.internet && r.isp === "isp3" && r.nat && r.nat.global === SAT.cust, "both cut: " + JSON.stringify(r).slice(0, 200));
    assert.match(out(sim, "b1core1", "show ip route"), /^S\*\s+0\.0\.0\.0\/0 \[250\/0\] via 10\.10\.255\.25/m);
    assert.match(out(sim, "satedge", "show ip interface brief"), /GigabitEthernet0\/0\s+100\.79\.208\.14 /);
  },
  "the satellite line: its address from the shared range; from outside, only the edge router's time and logs get in": function (sim) {
    const n = SAT.cust.split(".").map(Number); assert.ok(n[0] === 100 && n[1] >= 64 && n[1] <= 127, "100.64.0.0/10");
    assert.equal(trace(sim, "fwsat", "outside udp 10.10.255.33 123 10.20.110.10 123"), "allow");
    assert.equal(trace(sim, "fwsat", "outside tcp 198.51.100.77 40000 10.10.62.15 443"), "drop");
    assert.equal(trace(sim, "fwsat", "outside udp 10.10.255.33 123 10.10.62.15 123"), "drop");
  },
  "SSH only, and the satellite edge router only from Strongroom PAM": function (sim) {
    B1_IDS.filter(function (id) { const x = sim.d[id]; return x.sw && !x.fw; }).forEach(function (id) { const c = out(sim, id, "show running-config"); assert.match(c, /line vty 0 \d+\n(?: [^\n]*\n)* transport input ssh/, id); });
    assert.match(out(sim, "satedge", "show running-config"), /line vty 0 4\n(?: [^\n]*\n)* access-class 10 in/);
    assert.match(out(sim, "satedge", "show access-lists"), /permit\s+10\.20\.110\.40/);
  }
};
for (const [name, check] of Object.entries(CHECKS)) test("Building 1: " + name, function () { check(makeB2Sim()); });

/* the plants: one fault each, typed into a fresh network the way a technician's slip would be, and the check that must catch it */
const typed = function (sim, id, lines) { const x = sim.d[id], S = session(x.sw); S.mode = "priv"; S.pending = null; S.fresh = false;
  ["configure terminal"].concat(lines, ["end"]).forEach(function (l) { const r = exec(S, l); (r.out || []).forEach(function (o) { if (/^% ?(Invalid|Incomplete|Ambiguous)|^ERROR/.test(o)) throw new Error("plant line refused: " + l + " -> " + o); }); }); sim.relink({}); };
const PLANTS = [
  ["Harrowgate's switch 1 loses its priority on VLAN 98", "each pair leads its half of the gateways; the test bays and the burn-in room have none", function (s) { typed(s, "hasw1", ["interface vlan 98", "no standby 98 priority"]); typed(s, "hasw2", ["interface vlan 98", "standby 98 priority 120", "standby 98 preempt"]); }],
  ["a gateway on test bay 2", "each pair leads its half of the gateways; the test bays and the burn-in room have none", function (s) { typed(s, "ppsw1", ["interface vlan 135", "ip address 10.10.135.2 255.255.255.0", "standby 135 ip 10.10.135.1", "no shutdown"]); }],
  ["a Prairie Point VLAN allowed onto Harrowgate's trunk", "each trunk carries only its owner's VLANs", function (s) { typed(s, "b1dist", ["interface te0/43", "switchport trunk allowed vlan add 129"]); }],
  ["a Harrowgate VLAN made on a core", "45 VLANs: Kedalion's 9, each tenant's 18, each on the switches it belongs to and no others", function (s) { typed(s, "b1core1", ["vlan 100", "name HAS-CUI", "exit"]); }],
  ["the fibre run left passive on Building 1's core 1", "OSPF: each core with Building 2's core over the fibre, the other core and both tenants' firewalls; each tenant switch with its firewall and its partner", function (s) { typed(s, "b1core1", ["router ospf 1", "passive-interface gi0/26"]); }],
  ["Harrowgate's firewall out of OSPF", "routes: the default by OSPF from Building 2, each half's networks through its own firewall", function (s) { typed(s, "fwhas", ["router ospf 1", "no network 10.10.255.0 255.255.255.0 area 0"]); }],
  ["a multimode SX module in the north run's far end", "the fibre runs to Building 2: single-mode, 1000BASE-LX at each end, both up at 1 Gb/s", function (s) { s.d.b1core1.sfp.SFP2 = "1000BASE-SX"; s.relink({}); }],
  ["Harrowgate's desks let into the rest of the site", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwhas", ["no access-list INSIDE-OUT extended deny ip any 10.0.0.0 255.0.0.0 log"]); }],
  ["Prairie Point's desks let into the rest of the site", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwpps", ["no access-list INSIDE-OUT extended deny ip any 10.0.0.0 255.0.0.0 log"]); }],
  ["Harrowgate's desks cut off from DNS", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwhas", ["no access-list INSIDE-OUT extended permit udp 10.10.96.0 255.255.224.0 host 10.20.110.12 eq domain"]); }],
  ["Prairie Point's DHCP relay left out of its rules", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwpps", ["no access-list INSIDE-OUT extended permit udp 10.10.128.0 255.255.224.0 host 10.20.110.15 eq 67"]); }],
  ["Harrowgate's outside opened to everything", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwhas", ["access-list OUTSIDE-IN line 1 extended permit ip any any"]); }],
  ["the rule left off Prairie Point's second outside", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwpps", ["no access-group OUTSIDE-IN in interface outside2"]); }],
  ["Harrowgate's way out open to any source", "the tenants' firewalls: in, only PAM and the NMS to the switches; out, its own data-centre network and the shared services, nothing else inside the site", function (s) { typed(s, "fwhas", ["access-list INSIDE-OUT line 4 extended permit ip any any"]); }],
  ["the tenant switches' time and logs left out of Harrowgate's rules", "every Building 1 clock from kd-infra-01, the firewalls and the satellite edge included", function (s) { typed(s, "fwhas", ["no access-list INSIDE-OUT extended permit udp 10.10.255.40 255.255.255.248 host 10.20.110.10 eq ntp"]); }],
  ["Prairie Point's firewall's NTP server taken out", "every Building 1 clock from kd-infra-01, the firewalls and the satellite edge included", function (s) { typed(s, "fwpps", ["no ntp server 10.20.110.10"]); }],
  ["Building 2's edge router not translating Building 1", "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down", function (s) { typed(s, "edge", ["no access-list 1", "access-list 1 permit 10.20.0.0 0.0.255.255"]); }],
  ["the edge firewall with no route back to Building 1", "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down", function (s) { typed(s, "fwedge", ["no route inside 10.10.0.0 255.255.0.0 10.20.255.2", "no route inside2 10.10.0.0 255.255.0.0 10.20.255.6 2"]); }],
  ["the satellite default typed at distance 100 (beating OSPF)", "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down", function (s) { ["b1core1", "b1core2"].forEach(function (c) { typed(s, c, ["no ip route 0.0.0.0 0.0.0.0 10.10.255." + (c === "b1core1" ? 25 : 29) + " 250", "ip route 0.0.0.0 0.0.0.0 10.10.255." + (c === "b1core1" ? 25 : 29) + " 100"]); }); }],
  ["the floating static left off core 1", "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down", function (s) { typed(s, "b1core1", ["no ip route 0.0.0.0 0.0.0.0 10.10.255.25 250"]); }],
  ["the satellite edge router not translating", "out through Building 2 while a fibre run is up; through the satellite, translated onto its shared address, only when both are down", function (s) { typed(s, "satedge", ["no ip nat inside source list 1 interface GigabitEthernet0/0 overload"]); }],
  ["the satellite firewall's outside opened", "the satellite line: its address from the shared range; from outside, only the edge router's time and logs get in", function (s) { typed(s, "fwsat", ["access-list OUTSIDE-IN line 1 extended permit ip any any"]); }],
  ["telnet let onto Prairie Point's switch 2", "SSH only, and the satellite edge router only from Strongroom PAM", function (s) { typed(s, "ppsw2", ["line vty 0 15", "transport input telnet"]); }]
];
for (const [what, name, plant] of PLANTS) test("plant caught: " + what, function () {
  const sim = makeB2Sim(); plant(sim);
  assert.throws(function () { CHECKS[name](sim); }, undefined, name + " passed with " + what);
});
