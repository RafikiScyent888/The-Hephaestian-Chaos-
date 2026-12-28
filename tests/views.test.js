/* The command lines the CIO's chair opens on each device (js/kd/b2net.js viewSession and viewLinux): every command the page suggests
   answers on its device, and nothing typed changes a device. Each check is also run with a fault planted, and must fail there. */
import test from "node:test";
import assert from "node:assert/strict";
import { makeB2Sim, viewSession, viewLinux, READ_ONLY, READ_ONLY_LX } from "../js/kd/b2net.js";
import { SUGGESTIONS } from "../js/panes/device.js";
import { lxStart, lxExec } from "../js/net/linux.js";

const view = function (sim, id) { return sim.d[id].kind === "server" ? viewLinux(sim, id) : viewSession(sim, id); };
const BAD = /% ?(Invalid|Incomplete|Ambiguous|Unknown)|command not found|No such file|^usage:|^Usage:|^ERROR|Read-only session/i;
/* the device's state as JSON: its configuration, ports, services and files (functions left out) */
const state = function (sim, id) { return JSON.stringify(sim.d[id], function (k, v) { return typeof v === "function" ? undefined : v; }); };

function suggestionsAnswer(sim, list) {
  for (const [id, cmds] of Object.entries(list)) {
    assert.ok(sim.d[id], "no device " + id);
    const V = view(sim, id);
    for (const [cmd, what, expect] of cmds) {
      assert.ok(what && what.length > 10, id + ": " + cmd + " has no explanation");
      const out = V.run(cmd).out;
      assert.ok(out.some(function (l) { return l.trim(); }), id + ": " + cmd + " printed nothing");
      const bad = out.find(function (l) { return BAD.test(l); });
      if (expect === "refused") { assert.ok(bad && /^refused/.test(what), id + ": " + cmd + " was meant to be refused (and to say so)"); continue; }   /* a suggestion that shows what a device can't do */
      assert.ok(!bad, id + ": " + cmd + ": " + bad);
    }
  }
}
test("every suggested command answers on its device", function () {
  assert.ok(Object.keys(SUGGESTIONS).length >= 8);
  suggestionsAnswer(makeB2Sim(), SUGGESTIONS);
});
test("plant caught: a suggestion the device doesn't know", function () {
  assert.throws(function () { suggestionsAnswer(makeB2Sim(), { core1: [["show ip bgp neighbours detail please", "a made-up command"]] }); });
});
test("plant caught: a suggestion marked refused that answers", function () {
  assert.throws(function () { suggestionsAnswer(makeB2Sim(), { i07s2: [["show power inline", "refused: a made-up claim", "refused"]] }); });
});
test("plant caught: a suggestion the chair refuses", function () {
  assert.throws(function () { suggestionsAnswer(makeB2Sim(), { dcinfra: [["sudo systemctl restart chrony", "restart the time service"]] }); });
});

/* changes, each refused and the device left exactly as it was */
const SWITCH_CHANGES = ["configure terminal", "conf t", "write memory", "copy running-config startup-config", "reload", "clear ip bgp *", "clear arp-cache", "debug all", "erase startup-config"];
const LINUX_CHANGES = ["sudo systemctl stop chrony", "systemctl restart rsyslog", "sudo reboot", "sudo nano /etc/chrony/chrony.conf", "sudo -i", "sudo timedatectl set-time 12:00",
  "sudo netplan apply", "sudo ip link set eno1 down", "sudo ip addr add 10.20.110.99/24 dev eno1", "sudo chronyc makestep", "echo x > /etc/hosts", "echo x | sudo tee /etc/hosts",
  "sudo rm -rf /etc/chrony", "sudo service rsyslog stop", "sudo journalctl --vacuum-time=1d", "sudo ethtool -s eno1 speed 100", "sudo apt upgrade", "sudo passwd netops", "su -", "sudo crontab -e"];
function readOnly(sim, id, V, cmds, words) {
  const before = state(sim, id);
  for (const c of cmds) {
    const out = V.run(c).out.join("\n");
    assert.ok(out.includes(words), id + ": " + JSON.stringify(c) + " was not refused: " + out.slice(0, 120));
    assert.equal(state(sim, id), before, id + ": " + c + " changed the device");
  }
}
test("the switches, routers and firewalls refuse every change", function () {
  const sim = makeB2Sim();
  for (const id of ["core1", "core2", "dist", "dc1", "dc2", "edge", "fwedge", "fwprod", "i01s1", "i07s1", "i07s2", "i12s3"]) readOnly(sim, id, viewSession(sim, id), SWITCH_CHANGES, READ_ONLY[0]);
});
test("the infrastructure server refuses every change", function () {
  const sim = makeB2Sim(); readOnly(sim, "dcinfra", viewLinux(sim, "dcinfra"), LINUX_CHANGES, READ_ONLY_LX[0]);
});
test("plant caught: a server session that lets a service be stopped", function () {
  const sim = makeB2Sim(), V = viewLinux(sim, "dcinfra"), st = lxStart("ssh", "netops"); st.sudoOk = true;
  const leaky = { run: function (l) { if (/systemctl stop/.test(l)) { lxExec(sim, "dcinfra", st, l); return { out: [READ_ONLY_LX[0]] }; } return V.run(l); } };   /* says no, but did it */
  assert.throws(function () { readOnly(sim, "dcinfra", leaky, ["sudo systemctl stop chrony"], READ_ONLY_LX[0]); });
});
test("plant caught: a server session that runs a reboot", function () {
  const sim = makeB2Sim(), st = lxStart("ssh", "netops"); st.sudoOk = true;
  const open = { run: function (l) { return lxExec(sim, "dcinfra", st, l); } };
  assert.throws(function () { readOnly(sim, "dcinfra", open, ["sudo reboot"], READ_ONLY_LX[0]); });
});
test("plant caught: a switch session that lets configure through", function () {
  const sim = makeB2Sim(), V = viewSession(sim, "core1");
  const open = { run: function (l) { return /^conf/.test(l) ? { out: ["Enter configuration commands, one per line."] } : V.run(l); } };
  assert.throws(function () { readOnly(sim, "core1", open, ["configure terminal"], READ_ONLY[0]); });
});
