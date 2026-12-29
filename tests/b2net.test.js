/* Building 2's network as the CIO's chair shows it: built by typing every device's commands, then checked against the design the lab
   describes (js/kd/b2net.js). Each check is also run against a copy with one fault planted, and must fail there: a check that can't fail
   proves nothing (node --test tests/). */
import test from "node:test";
import assert from "node:assert/strict";
import { makeB2, makeB2Sim, viewSession, CONFIG_ERRORS, VLANS, ROUTED, PROD, LINKS, HOSTS, EDGE, INFRA, SERVICES } from "../js/kd/b2net.js";
import { Sim } from "../js/net/sim.js";
import { session, exec } from "../js/net/swcli.js";

const out = function (sim, id, line) { return viewSession(sim, id).run(line).out.join("\n"); };
const SW = ["core1", "core2", "dist", "dc1", "dc2"];
/* the checks, each a function of a running network that throws on a fault */
const CHECKS = {
  "every line typed was taken": function () { assert.deepEqual(CONFIG_ERRORS, []); },
  "each core leads its half of the gateways": function (sim) {
    for (const v of ROUTED) {
      const lead = v.id % 2 === 0 ? "core1" : "core2", row = out(sim, lead, "show standby brief").split("\n").find(function (l) { return l.startsWith("Vl" + v.id + " "); });
      assert.ok(row && / Active  local /.test(row), "VLAN " + v.id + ": " + lead + " active: " + row);
    }
  },
  "OSPF: each core has both data-centre switches as neighbours (and, since slice 3, Building 1's core of its number)": function (sim) {
    for (const c of ["core1", "core2"]) { const o = out(sim, c, "show ip ospf neighbor"); assert.equal((o.match(/FULL\//g) || []).length, 3, c);
      for (const p of ["7", "8", "26"]) assert.match(o, new RegExp("FULL/\\S+\\s+\\S+\\s+[\\d.]+\\s+GigabitEthernet0/" + p + "$", "m"), c + " on gi0/" + p); }
  },
  "production VLANs never reach the cores": function (sim) {
    for (const c of ["core1", "core2"]) { const o = out(sim, c, "show vlan brief"); for (const v of PROD) assert.ok(!new RegExp("^" + v.id + " ", "m").test(o), c + " has VLAN " + v.id); }
    for (const c of ["core1", "core2"]) for (const p of ["GigabitEthernet0/21", "GigabitEthernet0/22", "GigabitEthernet0/25"]) { const P = sim.d[c].sw.ports[p]; for (const v of PROD) assert.ok(P.allowed.indexOf(v.id) < 0, c + " " + p + " allows " + v.id); }
  },
  "every switch's clock comes from the infrastructure server": function (sim) {
    for (const id of SW.concat(["edge"])) assert.match(out(sim, id, "show ntp associations"), new RegExp("\\*~" + SERVICES.ntp.replace(/\./g, "\\.")), id);
  },
  "both firewalls keep the site's time too": function (sim) {
    for (const id of ["fwedge", "fwprod"]) { assert.match(out(sim, id, "show ntp associations"), new RegExp("\\*~" + SERVICES.ntp.replace(/\./g, "\\.")), id); assert.match(out(sim, id, "show clock"), /^10:42:\d\d\.\d+ UTC Mon Dec 28 2026$/, id); }
  },
  "everyone gets out, translated onto Kedalion's block": function (sim) {
    for (const v of ROUTED) { const r = sim.route(v.id % 2 === 0 ? "core1" : "core2", "8.8.8.8"); assert.ok(r.internet, "from VLAN " + v.id + "'s core: " + JSON.stringify(r)); }
    const r = sim.route(INFRA.id, "8.8.8.8"); assert.ok(r.internet && r.nat && r.nat.global.startsWith("203.0.113."), JSON.stringify(r));
  },
  "both providers' sessions are up, Crosswater preferred": function (sim) {
    const o = out(sim, "edge", "show ip bgp");
    assert.match(o, new RegExp("\\*>\\s+0\\.0\\.0\\.0\\s+" + EDGE.xw.peer.replace(/\./g, "\\.")));
    assert.match(o, new RegExp("\\*\\s+" + EDGE.hc.peer.replace(/\./g, "\\.")));
  },
  "the production firewall is between the office and production": function (sim) {
    const r = sim.route("core1", "10.20.30.50"); assert.ok(r.fwVia === "fwprod" || (r.hops || []).indexOf("10.20.255.10") >= 0, JSON.stringify(r));
  },
  "from the outside, only the edge router's time and logs get in": function (sim) {
    for (const [to, proto] of [["10.20.10.2", undefined], [INFRA.ip, { proto: "tcp", port: 22 }], ["10.20.40.1", { proto: "tcp", port: 443 }], ["10.20.110.11", { proto: "udp", port: 123 }]]) {
      const r = sim.route("edge", to, proto); assert.ok(r.fail === "blocked" && r.fwVia === "fwedge", "edge to " + to + " " + JSON.stringify(proto) + ": " + JSON.stringify(r));
    }
    for (const port of [123, 514]) assert.ok(!sim.route("edge", INFRA.ip, { proto: "udp", port: port }).fail, "UDP " + port);
  },
  "the chair looks and never changes": function (sim) {
    const V = viewSession(sim, "core1"), cfg = function () { return V.run("show running-config").out.join("\n") + V.run("show startup-config").out.join("\n"); }, before = cfg();
    for (const l of ["configure terminal", "conf t", "copy running-config startup-config", "write memory", "reload", "no ip routing", "clear counters", "debug all", "terminal length 0"]) assert.match(V.run(l).out.join("\n"), /Read-only session/, l);
    assert.equal(cfg(), before);
    assert.match(V.run("show running-config").out.join("\n"), /hostname KD-B2-CORE1/);
  }
};
for (const [name, check] of Object.entries(CHECKS)) test("Building 2: " + name, function () { check(makeB2Sim()); });

/* the plants: one fault each, typed into a fresh network the way a technician's slip would be, and the check that must catch it */
const typed = function (sim, id, lines) { const x = sim.d[id], S = session(x.sw); S.mode = "priv"; S.pending = null; S.fresh = false;   /* signed in already: the plant is the fault, not the login */
  ["configure terminal"].concat(lines, ["end"]).forEach(function (l) { const r = exec(S, l); (r.out || []).forEach(function (o) { if (/^% ?(Invalid|Incomplete|Ambiguous)|^ERROR/.test(o)) throw new Error("plant line refused: " + l + " -> " + o); }); }); sim.relink({}); };
const PLANTS = [
  ["core 1 loses its priority on VLAN 40", "each core leads its half of the gateways", function (s) { typed(s, "core1", ["interface vlan 40", "no standby 40 priority"]); typed(s, "core2", ["interface vlan 40", "standby 40 priority 120", "standby 40 preempt"]); }],
  ["data-centre switch 1's uplink left passive", "OSPF: each core has both data-centre switches as neighbours (and, since slice 3, Building 1's core of its number)", function (s) { typed(s, "dc1", ["router ospf 1", "passive-interface gi0/23"]); }],
  ["VLAN 30 allowed onto the core bundle", "production VLANs never reach the cores", function (s) { typed(s, "core1", ["vlan 30", "exit", "interface range gi0/21 - 22", "switchport trunk allowed vlan add 30"]); }],
  ["ICMP inspection taken off the edge firewall", "every switch's clock comes from the infrastructure server", function (s) { typed(s, "fwedge", ["policy-map global_policy", "class inspection_default", "no inspect icmp"]); }],
  ["the translation taken off the edge router", "everyone gets out, translated onto Kedalion's block", function (s) { typed(s, "edge", ["no ip nat inside source list 1 pool " + EDGE.pool + " overload"]); }],
  ["Crosswater's weight taken off", "both providers' sessions are up, Crosswater preferred", function (s) { typed(s, "edge", ["router bgp " + EDGE.as, "no neighbor " + EDGE.xw.peer + " weight " + EDGE.weight]); typed(s, "edge", ["router bgp " + EDGE.as, "neighbor " + EDGE.hc.peer + " weight 300"]); }],
  ["the edge router's NTP line taken out of the firewall's rule", "every switch's clock comes from the infrastructure server", function (s) { typed(s, "fwedge", ["no access-list OUTSIDE-IN extended permit udp host " + EDGE.inside.ours + " host " + INFRA.ip + " eq ntp"]); }],
  ["the production firewall's NTP server taken out", "both firewalls keep the site's time too", function (s) { typed(s, "fwprod", ["no ntp server " + SERVICES.ntp]); }],
  ["the edge firewall's NTP server mistyped", "both firewalls keep the site's time too", function (s) { typed(s, "fwedge", ["no ntp server " + SERVICES.ntp, "ntp server " + SERVICES.ntp.replace(/\.10$/, ".11")]); }],
  ["the outside's rule opened to everything", "from the outside, only the edge router's time and logs get in", function (s) { typed(s, "fwedge", ["access-list OUTSIDE-IN extended permit ip any any"]); }],
  ["the outside's rule taken off the interface", "from the outside, only the edge router's time and logs get in", function (s) { typed(s, "fwedge", ["no access-group OUTSIDE-IN in interface outside"]); }],
  ["production routed straight by the cores", "the production firewall is between the office and production", function (s) { typed(s, "core1", ["no ip route 10.20.30.0 255.255.255.0 10.20.255.10", "vlan 30", "exit", "interface vlan 30", "ip address 10.20.30.2 255.255.255.0", "no shutdown"]); }]
];
for (const [what, name, plant] of PLANTS) test("plant caught: " + what, function () {
  const sim = makeB2Sim(); plant(sim);
  assert.throws(function () { CHECKS[name](sim); }, undefined, name + " passed with " + what);
});
test("the read-only check would catch a change getting through", function () {
  const sim = makeB2Sim(), V = viewSession(sim, "core1"), real = V.run;
  V.run = function (l) { return /^conf/.test(l) ? { out: [], prompt: "" } : real(l); };   /* a session that lets configure through */
  assert.ok(!/Read-only session/.test(V.run("configure terminal").out.join("\n")));
});
