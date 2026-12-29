/* =====================================================================
   The Hephaestian Chaos: Kedalion's gear, from the owner's photographs of
   29 December 2026: the old 10/100 access switch (MSW-1100), the 48-port
   PoE+ access switch (MSW-2900P), the mostly-fibre distribution switch
   (MSW-4800F), the production lines' controller (CTL-420) and operator
   panel (HMI-700). Built with E4's parts (parts.js, office-gear.js), as
   E4's rack gear is: real millimetres; front faces +Z; sits on y = 0.
   Where a photograph and the lab differ, the lab wins (as E4's models
   did): the port counts and names are the ones the switch reports, and
   the print says what this lab's equipment is (each difference is on
   the slice 2 preview page). Brand names and logos are left off; serial
   numbers and MAC addresses are covered. Every port is a named group
   ("port:Gi0/7") whose link light the viewer reads back (view3d.js).
   ===================================================================== */
import * as THREE from "three";
import { COL, mat, rbox, box, cyl, at, named, text, COVERED, led, ledPipe, rj45Jack, rj11Jack, screw, usbA, usbC, db9, iecInlet, fanGrille, dcJack, pinhole, button } from "./parts.js";
import { rj45Plug, plugInto, cableFrom } from "./cables.js";
import { perforated, printLines, label, paintedSteel, rubber, plastic } from "./surface.js";
import { slotHole, sfpCage, sfpModule } from "./office-gear.js";

const BACK = Math.PI, OM3 = 0x2ec4d6, CORD = 0xa4a8ad;
const inkOn = function (color) { return function (s, w, h, o) { return text(s, w, h, Object.assign({ color: color, weight: "600" }, o || {})); }; };
const light = inkOn("#eceee9"), dark = inkOn("#26282c");
/* rack ears: an L of painted steel each side, two slots in the face, two screws into the side */
function ears(g, W, H, D, Y0, finish) {
  [-1, 1].forEach(function (sd) {
    g.add(at(box(21.3, H, 2, finish), sd * (W / 2 + 10.65), Y0 + H / 2, D / 2 + 1));
    g.add(at(box(2, H, 32, finish), sd * (W / 2 + 1), Y0 + H / 2, D / 2 - 15));
    [11, 33].forEach(function (y) { g.add(at(slotHole(10, 6.4), sd * (W / 2 + 12), Y0 + y, D / 2 + 2.05)); });
    [-6, -24].forEach(function (z) { const s = screw(2.4, 0x9a9da2); s.rotation.y = sd * Math.PI / 2; s.position.set(sd * (W / 2 + 2.05), Y0 + H / 2, D / 2 + z); g.add(s); });
  });
}
function feet(g, W, D, Y0) { [[-W / 2 + 30, D / 2 - 30], [W / 2 - 30, D / 2 - 30], [-W / 2 + 30, -D / 2 + 30], [W / 2 - 30, -D / 2 + 30]].forEach(function (p) { g.add(at(cyl(5, Y0, rubber(0x18191b), 20), p[0], Y0 / 2, p[1])); }); }
/* a 1U chassis: body, lid seam, front plate, feet, ears; returns the front panel group (its y = 0 is the chassis's base) */
function chassis(g, W, H, D, Y0, body, face, lid) {
  g.add(at(rbox(W, H, D, 1.2, body), 0, Y0 + H / 2, 0));
  g.add(at(box(W - 1, 0.6, D - 3, lid), 0, Y0 + H + 0.05, -1));
  g.add(at(rbox(W, H, 2.4, 0.8, face), 0, Y0 + H / 2, D / 2 + 1.2));
  feet(g, W, D, Y0); ears(g, W, H, D, Y0, body);
  const front = new THREE.Group(); front.name = "panel:Front"; at(front, 0, Y0, D / 2 + 2.45); g.add(front);
  return front;
}
/* vent holes down a side, as in the photographs (the right side of each switch) */
function sideVents(g, W, H, D, Y0, color, x0) {
  [-1, 1].forEach(function (sd) {
    const pf = perforated(110, H - 14, { pitch: 3, d: 1.8, shape: "slot", material: paintedSteel(color, { rough: 0.5 }) });
    pf.rotation.y = sd * Math.PI / 2; pf.position.set(sd * (W / 2 + 0.06), Y0 + H / 2, x0 || -D / 4); g.add(pf);
  });
}
/* a ganged jack: E4's shielded RJ45, narrowed to a 48-port switch's 14 mm pitch */
const PITCH = 14, NARROW = PITCH / 15.8;
function jack(name, lit, flip, metal) {
  const j = rj45Jack({ name: name, metal: metal !== false, on: [lit, lit], actColor: COL.ledGreen });
  j.scale.x = NARROW; if (flip) j.rotation.z = Math.PI; return j;
}
/* a patch cord out of a jack, down to the bench and away, each column's cords in their own lane */
function cord(g, j, x, Y0, D, k, color) {
  const p = plugInto(j, rj45Plug({ standard: "T568B", boot: color || CORD, jacket: color || CORD }));
  cableFrom(g, p, [[x + k, Y0 + 4, D / 2 + 55], [x * 1.04 + k, 3.05, D / 2 + 115], [x * 1.18 + k, 3.05, D / 2 + 250]], { straight: 22 });
}
/* an SFP module with its OM3 cord, the cord laid like the copper ones */
function fibre(g, cage, x, Y0, D, k, type) {
  const m = plugInto(cage, sfpModule({ cable: OM3, type: type }), { y: 0, z: 0.4 });
  cableFrom(g, m, [[x + k, Y0 + 6, D / 2 + 60], [x * 1.04 + k, 1.6, D / 2 + 120], [x * 1.18 + k, 1.6, D / 2 + 240]], { straight: 16, r: 1.6 });
}
/* the rear: the model's name, the inlet and its rating, fans, the regulatory label (serial covered) */
function rear(g, D, Y0, name, model, rating, fans, inkFn, labelBg) {
  const back = new THREE.Group(); back.name = "panel:Rear"; at(back, 0, Y0, -D / 2 - 0.02, 0, BACK, 0); g.add(back);
  back.add(at(inkFn(name + "\n" + model, 60, 7.4, { weight: "700" }), -160, 37.4, 0.05));
  const ac = iecInlet("AC IN"); at(ac, -168, 20.6, 0.05); back.add(ac);
  back.add(at(inkFn("AC INPUT  " + rating, 58, 2.8, { weight: "600" }), -168, 4.4, 0.05));
  for (let k = 0; k < fans; k++) {
    const x = -104 + k * 48, fan = fanGrille(36, 0x2b2e33); at(fan, x, 22, 0.05); back.add(fan);
    [[-15, 15], [15, 15], [-15, -15], [15, -15]].forEach(function (q) { const s = screw(1.8, 0x8a8d92); s.rotation.x = -Math.PI / 2; s.position.set(x + q[0], 22 + q[1], 0.05); back.add(s); });
  }
  back.add(at(label([name + " · MODEL: " + model, rating + " · CLASS A", "S/N: " + COVERED], { w: 66, h: 15, marks: true, bg: labelBg || "#eceae4" }), 148, 31, 0.05));
  back.add(at(label(["MAC: ██:██:██:██:██:██"], { w: 66, h: 11, barcode: model + "-mac", boldFirst: false, bg: "#f2f1ec" }), 148, 12.6, 0.05));
  return back;
}
const has = function (live, p) { return !!live && live.has(p); };

/* ------------------------------------------------ the old 10/100 access switch */
/* MSW-1100, 1U, as photographed: the beige chassis and ears, POWER, SYS, STATUS and COL lights, the DB9 console, the
   jacks in blocks of eight (four over four), odd numbers on top, green lights in their corners, vents down the side.
   The photo has 24 ports and a second console port at the right; the lab's MSW-1100 reports 48 (Fa0/1 to Fa0/48) and two
   SFP slots (Gi0/1 and Gi0/2, the uplink in Gi0/1), so it has six blocks of eight and the two slots where the second console
   port was, with the photo's LNK/ACT and 100 key above them. o.live: the ports with a link; o.sfp: a module type per slot */
export function oldAccessSwitch(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 230, Y0 = 1.4, live = o.live || new Set(), sfp = o.sfp || {};
  const beige = paintedSteel(0xd6d1c4, { rough: 0.56 }), face = paintedSteel(0xdcd8cd, { rough: 0.6 }), lid = paintedSteel(0xcfcabd, { rough: 0.55 });
  const front = chassis(g, W, H, D, Y0, beige, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(dark(s, w, h, oo), x, y, F)); };
  /* left: the four lights in a column, each word to its right; the console under them */
  [["POWER", 40], ["SYS", 36.6], ["STATUS", 33.2], ["COL", 29.8]].forEach(function (r, i) {
    const l = led(i === 3 ? COL.ledAmber : COL.ledGreen, i < 3, 0.9); l.userData.role = r[0]; front.add(at(l, -213, r[1], 0.4));
    put(r[0], 13, 2.2, -201.5, r[1], { align: "left" });
  });
  const con = db9("CONSOLE"); at(con, -201, 18, 0.2); front.add(con);
  put("CONSOLE", 18, 2.4, -201, 8.4, { weight: "700" });
  /* the 48 jacks: 24 columns in six blocks of four, odd above even */
  const colX = function (c) { return -176 + 7 + c * PITCH + Math.floor(c / 4) * 4.4; }, TOP = 29.4, BOT = 15.2;
  for (let c = 0; c < 24; c++) {
    [[2 * c + 1, TOP, false], [2 * c + 2, BOT, true]].forEach(function (pp) {
      const name = "Fa0/" + pp[0], lit = has(live, name), j = jack(name, lit, pp[2], false);
      at(j, colX(c), pp[1], 0.8); front.add(j);
      put(String(pp[0]), 6, 2.4, colX(c), pp[2] ? 5.4 : 38.8, { weight: "600" });
      if (lit) cord(g, j, colX(c), Y0, D, pp[2] ? 3 : 0);
    });
  }
  /* right: the LNK/ACT and 100 key, the two fibre slots under it, each named under it */
  put("MSW-1100", 30, 2.6, 201, 40.6, { weight: "700" });
  [["LNK/ACT", 36.2], ["100", 32.4]].forEach(function (r) { const l = led(COL.ledGreen, false, 0.8); front.add(at(l, 187, r[1], 0.4)); put(r[0], 14, 2.0, 197.5, r[1], { align: "left" }); });
  [["Gi0/1", 191], ["Gi0/2", 208]].forEach(function (s) {
    const lit = has(live, s[0]), cg = sfpCage(s[0], { on: [lit, lit] }); cg.scale.x = 0.95; at(cg, s[1], 17, 0.1); front.add(cg);
    put(s[0] === "Gi0/1" ? "G1" : "G2", 8, 2.4, s[1], 6.2, { weight: "700" });
    if (sfp[s[0]]) fibre(g, cg, s[1], Y0, D, 0, [sfp[s[0]] + " SFP", "850 nm · MMF · LC DUPLEX"]);
  });
  sideVents(g, W, H, D, Y0, 0xcfcabd);
  rear(g, D, Y0, "48-PORT 10/100 SWITCH", "MSW-1100", "100-240V~ 50/60Hz 0.8A", 0, dark, "#f4f2ec");
  return named(g, "device:Access switch", { type: "access-switch", model: "MSW-1100", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the 48-port PoE+ access switch */
/* MSW-2900P, 1U, as photographed: the charcoal chassis and ears, the print over the first block, PWR, SYS and PoE lights, the
   USB port and the RJ45 console under them, 48 jacks in four blocks of twelve (six over six), odd numbers on top, the four SFP+
   slots two by two at the right, SFP+ 1 and 2 named above, 3 and 4 below, vents down the side. As photographed; the print is the
   lab's (the photo's is garbled): 48 x 10/100/1000 PoE+ (Gi0/1 to Gi0/48), 4 x SFP+ (Te0/1 to Te0/4, the uplink in Te0/1) */
export function poeSwitch(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 300, Y0 = 1.4, live = o.live || new Set(), sfp = o.sfp || {};
  const body = paintedSteel(0x34373c, { rough: 0.5 }), face = paintedSteel(0x2b2e32, { rough: 0.52 }), lid = paintedSteel(0x3a3d42, { rough: 0.46 });
  const front = chassis(g, W, H, D, Y0, body, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(light(s, w, h, oo), x, y, F)); };
  put("MSW-2900P  ·  48-PORT GIGABIT PoE+ LAYER 3 SWITCH WITH 4 x 10G SFP+", 150, 2.1, -96, 42.4, { align: "left", weight: "700" });
  [["PWR", -213, 38.4], ["SYS", -213, 34.2], ["PoE", -213, 30]].forEach(function (r) {
    const l = led(COL.ledGreen, true, 0.85); l.userData.role = r[0]; front.add(at(l, r[1], r[2], 0.4));
    put(r[0], 8, 2.1, r[1] + 6, r[2], { align: "left" });
  });
  const u = usbA("USB", false); u.rotation.z = Math.PI / 2; at(u, -207, 14, 0.2); front.add(u);
  const con = rj45Jack({ name: "CONSOLE", metal: true, leds: false }); con.scale.x = NARROW; at(con, -192, 14, 0.8); front.add(con);
  put("CONSOLE", 16, 2.2, -192, 4.6, { weight: "600" });
  const colX = function (c) { return -178 + 7 + c * PITCH + Math.floor(c / 6) * 5; }, TOP = 29.4, BOT = 15.2;
  [0, 6, 12, 18].forEach(function (c0) { const x0 = colX(c0) - 7.6, x1 = colX(c0 + 5) + 7.6; front.add(at(rbox(x1 - x0, 30.6, 0.6, 0.5, mat(0x9ea3a9, { metal: 0.5, rough: 0.42 })), (x0 + x1) / 2, (TOP + BOT) / 2, 0.3)); });
  for (let c = 0; c < 24; c++) {
    [[2 * c + 1, TOP, false], [2 * c + 2, BOT, true]].forEach(function (pp) {
      const name = "Gi0/" + pp[0], lit = has(live, name), j = jack(name, lit, pp[2]);
      at(j, colX(c), pp[1], 0.8); front.add(j);
      put(String(pp[0]), 6, 2.3, colX(c), pp[2] ? 5.2 : 38.6, { weight: "500" });
      if (lit) cord(g, j, colX(c), Y0, D, pp[2] ? 3 : 0);
    });
  }
  [["Te0/1", 189, 29, "SFP+ 1", 41.6], ["Te0/2", 207, 29, "SFP+ 2", 41.6], ["Te0/3", 189, 12, "SFP+ 3", 3.4], ["Te0/4", 207, 12, "SFP+ 4", 3.4]].forEach(function (s) {
    const lit = has(live, s[0]), cg = sfpCage(s[0], { on: [lit, lit] }); at(cg, s[1], s[2], 0.1); front.add(cg);
    put(s[3], 14, 2.3, s[1], s[4], { weight: "700" });
    if (sfp[s[0]]) fibre(g, cg, s[1], Y0, D, 0, [sfp[s[0]] + " SFP", "850 nm · MMF · LC DUPLEX"]);
  });
  sideVents(g, W, H, D, Y0, 0x30333a);
  rear(g, D, Y0, "48-PORT GIGABIT PoE+ LAYER 3 SWITCH", "MSW-2900P", "100-240V~ 50/60Hz 10A · PoE BUDGET 740W", 2, light, "#eceae4");
  return named(g, "device:Access switch", { type: "access-switch", model: "MSW-2900P", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the mostly-fibre distribution switch */
/* MSW-4800F, 1U, as photographed: the charcoal chassis, the print over the slots, the lights at the left, MGMT and CONSOLE under
   them, the SFP+ cages two high, their numbers over and under them, the copper ports in a printed box at the right, vents down
   the side. The photo has 24 SFP+ cages and 4 QSFP28 slots; the lab's MSW-4800F reports 48 SFP+ (Te0/1 to Te0/48: the 41
   closets' runs, then the two cores in 47 and 48) and 4 copper ports (Gi0/1 to Gi0/4: the production firewall's two networks,
   the phone system, the wireless controller), so it has 24 columns of two cages and the four copper jacks in the photo's box */
export function fibreSwitch(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 360, Y0 = 1.4, live = o.live || new Set(), sfp = o.sfp || {};
  const body = paintedSteel(0x2e3135, { rough: 0.5 }), face = paintedSteel(0x26292d, { rough: 0.52 }), lid = paintedSteel(0x34373b, { rough: 0.46 });
  const front = chassis(g, W, H, D, Y0, body, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(light(s, w, h, oo), x, y, F)); };
  put("MSW-4800F  ·  48-PORT SFP+ AND 4-PORT GIGABIT LAYER 3 DISTRIBUTION SWITCH", 170, 2.1, -86, 42.6, { align: "left", weight: "700" });
  [["PWR", 38.6], ["SYS", 34.6], ["FAN", 30.6], ["PSU", 26.6]].forEach(function (r) {
    const l = led(COL.ledGreen, true, 0.8); l.userData.role = r[0]; front.add(at(l, -214, r[1], 0.4));
    put(r[0], 8, 2.0, -208, r[1], { align: "left" });
  });
  const mg = rj45Jack({ name: "MGMT", metal: true, on: [false, false] }); mg.scale.x = NARROW; at(mg, -196, 13.6, 0.8); front.add(mg);
  put("MGMT", 12, 2.2, -196, 4.4, { weight: "600" });
  const c = usbC("CONSOLE"); c.rotation.z = Math.PI / 2; at(c, -183.5, 14, 0.2); front.add(c);
  put("CONSOLE", 14, 2.0, -183.5, 24.6, { weight: "600" });
  const colX = function (k) { return -170 + 7 + k * 13.9 + Math.floor(k / 2) * 1.2; }, TOP = 28.6, BOT = 14.2;
  const cages = [];
  for (let k = 0; k < 24; k++) {
    [[2 * k + 1, TOP, 39.6], [2 * k + 2, BOT, 5.0]].forEach(function (pp) {
      const name = "Te0/" + pp[0], lit = has(live, name), cg = sfpCage(name, { on: [lit, lit] }); cg.scale.x = 0.88; at(cg, colX(k), pp[1], 0.1); front.add(cg);
      put(String(pp[0]), 6, 2.2, colX(k), pp[2], { weight: "600" });
      cages.push([cg, colX(k), name, pp[1] === BOT]);
    });
  }
  /* the copper ports in their printed box, GE 1 to 4 named over it */
  front.add(at(printLines(32, 34, [[0, 0, 30, 32, 1.1]], { color: "#cfd3d8", width: 0.35 }), 200, 21.6, F));
  put("GE 1-4", 14, 2.2, 200, 40.4, { weight: "700", bg: "#26292d" });
  const cj = [];
  [["Gi0/1", 193, 28.6, false], ["Gi0/2", 207, 28.6, false], ["Gi0/3", 193, 14.6, true], ["Gi0/4", 207, 14.6, true]].forEach(function (s) {
    const lit = has(live, s[0]), j = jack(s[0], lit, s[3]); at(j, s[1], s[2], 0.8); front.add(j); cj.push([j, s[1], lit, s[3]]);
  });
  cages.forEach(function (q) { if (sfp[q[2]] && has(live, q[2])) fibre(g, q[0], q[1], Y0, D, q[3] ? 2.4 : 0, [sfp[q[2]] + " SFP", "850 nm · MMF · LC DUPLEX"]); });
  cj.forEach(function (q) { if (q[2]) cord(g, q[0], q[1], Y0, D, q[3] ? 3 : 0); });
  sideVents(g, W, H, D, Y0, 0x2c2f33);
  rear(g, D, Y0, "LAYER 3 DISTRIBUTION SWITCH", "MSW-4800F", "100-240V~ 50/60Hz 3A x2", 3, light, "#eceae4");
  return named(g, "device:Distribution switch", { type: "distribution-switch", model: "MSW-4800F", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the line controller */
/* CTL-420, as photographed: on its DIN rail, the CPU module (mode switch RUN, STOP, TERM; its lights; the Ethernet port; the
   USB-C port under its flap; screw terminals top and bottom) and three input and output modules beside it, each with its lights
   numbered 0 to 15 and its spring terminals (green, grey, black). The photo's CPU-200 is the lab's CTL-420, and its Ethernet port
   is marked for Modbus TCP, the protocol the production firewall lets the MES server use (the photo says PROFINET). o.lit: its
   Ethernet port has a link; o.name: the port's name */
function terminals(n, w, color, screws) {
  const g = new THREE.Group(), pitch = w / n, m = plastic(color, { rough: 0.55 }), sm = mat(0xc9ccd0, { metal: 0.85, rough: 0.3 });
  g.add(at(rbox(w, 9, 10, 0.6, m), 0, 0, 5));
  for (let k = 0; k < n; k++) {
    const x = -w / 2 + pitch * (k + 0.5);
    if (screws) { const s = cyl(1.4, 0.6, sm, 16); s.rotation.x = Math.PI / 2; g.add(at(s, x, 1.4, 10.4)); g.add(at(box(2.2, 0.35, 0.3, mat(0x2a2c30)), x, 1.4, 10.8)); }
    else g.add(at(box(pitch * 0.62, 1.6, 0.3, mat(0xf2a33a, { rough: 0.5 })), x, 2.6, 10.2));   /* a spring terminal's release */
    g.add(at(box(pitch * 0.55, 2.6, 0.2, mat(COL.hole, { rough: 1 })), x, -2.4, 10.1));          /* the wire's way in */
  }
  return g;
}
function ioModule(title, color, lit, rows, kind) {
  const g = new THREE.Group(), W = 38, H = 112, D = 72, body = plastic(0x4b4f55, { rough: 0.5 }), face = plastic(0x575b61, { rough: 0.52 });
  g.add(at(rbox(W, H, D, 1, body), 0, H / 2, 0));
  g.add(at(rbox(W - 2, H - 22, 1.2, 0.6, face), 0, H / 2, D / 2 + 0.6));
  const pf = perforated(W - 6, 16, { pitch: 2.6, d: 1.4, shape: "slot", material: plastic(0x3e4247) }); pf.rotation.x = -Math.PI / 2; pf.position.set(0, H + 0.06, -10); g.add(pf);
  g.add(at(light(title, W - 6, 3.2, { weight: "700" }), 0, H - 16, D / 2 + 1.3));
  rows.forEach(function (n, k) {
    const l = led(COL.ledGreen, lit.indexOf(n) >= 0, 0.75); g.add(at(l, -W / 2 + 6, H - 24 - k * 4.4, D / 2 + 1.4));
    g.add(at(light(String(n), 4, 2.2, { weight: "600" }), -W / 2 + 10.5, H - 24 - k * 4.4, D / 2 + 1.3));
  });
  if (kind === "spring") { const t = terminals(16, 72, color, false); t.rotation.z = Math.PI / 2; at(t, 6, H / 2 - 2, D / 2 - 4); g.add(t); }   /* under the module's title */
  else { [H / 2 + 19, H / 2 - 15].forEach(function (y) { const t = terminals(8, 30, color, false); t.rotation.z = Math.PI / 2; at(t, 6, y, D / 2 - 4); g.add(t); }); }
  const b = terminals(5, 30, 0x2a2c30, true); at(b, 0, 6, D / 2 - 4); g.add(b);
  return g;
}
export function lineController(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  /* the DIN rail behind: 35 mm top hat, its slots */
  const rail = new THREE.Group(), rm = mat(0xc7cacd, { metal: 0.85, rough: 0.32 });
  rail.add(at(box(260, 25, 1, rm), 0, 0, 0)); rail.add(at(box(260, 2, 6, rm), 0, 12.5, 3)); rail.add(at(box(260, 2, 6, rm), 0, -12.5, 3));
  rail.add(at(box(260, 5, 1, rm), 0, 16, 6)); rail.add(at(box(260, 5, 1, rm), 0, -16, 6));
  for (let k = 0; k < 10; k++) rail.add(at(slotHole(14, 5.2), -117 + k * 26, 0, 0.6));
  at(rail, -20, 62, -37); kit.add(rail);
  /* the CPU module */
  const cpu = new THREE.Group(), W = 70, H = 116, D = 72, body = plastic(0x4b4f55, { rough: 0.5 }), face = plastic(0x585c62, { rough: 0.52 });
  cpu.add(at(rbox(W, H, D, 1.2, body), 0, H / 2, 0));
  cpu.add(at(rbox(W - 2, H - 24, 1.2, 0.6, face), 0, H / 2, D / 2 + 0.6));
  const pf = perforated(W - 10, 18, { pitch: 2.6, d: 1.4, shape: "slot", material: plastic(0x3e4247) }); pf.rotation.x = -Math.PI / 2; pf.position.set(0, H + 0.06, -10); cpu.add(pf);
  const Z = D / 2 + 1.3, put = function (s, w, h, x, y, oo) { cpu.add(at(light(s, w, h, oo), x, y, Z)); };
  put("CTL-420", 34, 5.4, -14, H - 20, { weight: "700", align: "left" });
  put("LINE CONTROLLER", 34, 2.8, -14, H - 25.6, { weight: "600", align: "left" });
  /* the mode switch, at RUN */
  cpu.add(at(rbox(6, 14, 1.4, 1, mat(0x2a2c30, { rough: 0.6 })), 14, H - 36, Z - 0.4));
  cpu.add(at(rbox(4.2, 4.4, 2.2, 0.8, mat(0x1b1c1f, { rough: 0.5 })), 14, H - 31.5, Z + 0.4));
  [["RUN", -31.5], ["STOP", -36], ["TERM", -40.5]].forEach(function (r) { put(r[0], 9, 2.4, 23, H + r[1], { align: "left" }); });
  /* its lights: PWR, RUN, ERR, BAT on the left; STOP, TERM, BAT, COM on the right */
  [["PWR", -30, 48, COL.ledGreen, true], ["RUN", -30, 43.6, COL.ledGreen, true], ["ERR", -30, 39.2, COL.ledRed, false], ["BAT", -30, 34.8, COL.ledGreen, true],
    ["STOP", -9, 48, COL.ledAmber, false], ["TERM", -9, 43.6, COL.ledAmber, false], ["BAT", -9, 39.2, COL.ledAmber, false], ["COM", -9, 34.8, COL.ledGreen, true]].forEach(function (r) {
    const l = led(r[3], r[4], 0.8); l.userData.role = r[0]; cpu.add(at(l, r[1], r[2] + 13, Z + 0.1)); put(r[0], 9, 2.2, r[1] + 6.6, r[2] + 13, { align: "left" });   /* PWR and STOP at the top */
  });
  const eth = rj45Jack({ name: o.name || "ETH 1", metal: true, on: [!!o.lit, !!o.lit], actColor: COL.ledGreen }); at(eth, -16, 30, Z - 1.3); cpu.add(eth);
  put("ETH 1 · MODBUS TCP", 30, 2.4, -16, 20.6, { weight: "700" });
  const uc = usbC("USB-C"); uc.rotation.z = Math.PI / 2; at(uc, 12, 30, Z - 1); cpu.add(uc);
  const flap = rbox(9, 17, 1.4, 1.2, plastic(0x3e4247, { rough: 0.5 })); flap.position.set(19, 30, Z + 3); flap.rotation.y = -1.1; cpu.add(flap);   /* the flap, open */
  const tt = terminals(5, 34, 0xc9ccd0, true); at(tt, 14, H - 9, D / 2 - 6); cpu.add(tt);
  const tb = terminals(6, 50, 0xc9ccd0, true); at(tb, 0, 6, D / 2 - 4); cpu.add(tb);
  put("24V DC   −  GND  +     −  GND  +", 50, 2.2, 0, 14.6, { weight: "600" });
  at(cpu, -82, 0, 0); kit.add(cpu);
  /* the three input and output modules */
  const rows16 = Array.from({ length: 16 }, function (_, i) { return i; });
  [["DI 16 x 24VDC", 0x3f9d5a, [1, 2, 10], rows16, "spring", -27.5], ["DQ 16 x 24VDC", 0xb7babd, [0, 1, 2, 9, 10, 11], rows16, "spring", 11.5], ["AI/AQ 4 x U/I", 0x2a2c30, [], [0, 1, 2, 3], "pair", 50.5]].forEach(function (m) {
    const io = ioModule(m[0], m[1], m[2], m[3], m[4]); at(io, m[5], 0, 0); kit.add(io);
  });
  named(kit, "device:Line controller", { type: "plc", model: "CTL-420" });
  return named(g, "device:Line controller", { type: "plc", model: "CTL-420", w: 240, h: 116, d: 80 });
}

/* ------------------------------------------------ the operator panel */
/* HMI-700, as photographed: the dark housing with its six panel clips, the glass bezel, the green power light, the model under
   the screen; on the screen, the line at work. The photo's screen shows tanks and a mixer (another trade); this one shows the
   lab's: Rivermark's line N building telecommunications boards, station by station, with the photo's controls (START, STOP,
   PAUSE, AUTO / MANUAL, ALARM RESET, RECIPES, DIAGNOSTICS, SETTINGS), the time the lab's "now". The rear (not in the photo):
   its Ethernet port, lit when it has a link, and its 24 V terminal. o.line: the line's number; o.lit; o.name */
function screenTex(line) {
  const c = document.createElement("canvas"); c.width = 1600; c.height = 960;
  const x = c.getContext("2d"), F = "Arial, Helvetica, sans-serif";
  const R = function (px, py, w, h, fill, r) { x.fillStyle = fill; x.beginPath(); x.roundRect(px, py, w, h, r || 10); x.fill(); };
  const T = function (s, px, py, size, color, weight, align) { x.fillStyle = color; x.font = (weight || "700") + " " + size + "px " + F; x.textAlign = align || "left"; x.textBaseline = "middle"; x.fillText(s, px, py); };
  x.fillStyle = "#e8ecf0"; x.fillRect(0, 0, 1600, 960);
  R(0, 0, 1600, 96, "#23303c", 0);
  T("PRODUCTION LINE 0" + line + "  ·  RIVERMARK", 36, 48, 44, "#ffffff");
  T("SYSTEM OK", 1020, 48, 38, "#7ee2a0", "700", "center");
  T("2026-12-28  10:42", 1290, 48, 30, "#ffffff", "600", "center");
  T("Operator", 1520, 48, 30, "#ffffff", "600", "center");
  /* left: boards an hour, on a gauge; AUTO / MANUAL */
  R(24, 120, 300, 460, "#ffffff", 14);
  x.strokeStyle = "#c5ccd3"; x.lineWidth = 26; x.beginPath(); x.arc(174, 300, 100, Math.PI * 0.8, Math.PI * 2.2); x.stroke();
  x.strokeStyle = "#1f6fd1"; x.beginPath(); x.arc(174, 300, 100, Math.PI * 0.8, Math.PI * 1.75); x.stroke();
  T("48", 174, 300, 60, "#1b2530", "700", "center"); T("BOARDS / HOUR", 174, 430, 28, "#1b2530", "700", "center");
  R(54, 480, 240, 70, "#ffffff", 10); x.strokeStyle = "#5b6672"; x.lineWidth = 4; x.strokeRect(54, 480, 240, 70);
  T("AUTO / MANUAL", 174, 515, 28, "#1b2530", "700", "center");
  /* the middle: the line's stations, left to right */
  R(348, 120, 904, 600, "#ffffff", 14);
  T("TELECOMMUNICATIONS BOARDS: STATION BY STATION", 380, 160, 28, "#1b2530");
  const st = ["SOLDER PASTE", "PLACEMENT", "REFLOW", "INSPECTION", "TEST", "PACK"];
  st.forEach(function (s, i) {
    const px = 380 + (i % 3) * 290, py = 210 + Math.floor(i / 3) * 210;
    R(px, py, 250, 150, i === 4 ? "#dbe9fb" : "#eef1f4", 12); x.strokeStyle = i === 4 ? "#1f6fd1" : "#8b96a1"; x.lineWidth = 4; x.strokeRect(px, py, 250, 150);
    T(s, px + 125, py + 50, 28, "#1b2530", "700", "center");
    T(i === 4 ? "BOARD 0" + line + "-0312" : "RUNNING", px + 125, py + 105, 22, i === 4 ? "#0b3f86" : "#14532d", "700", "center");
    if (i % 3 < 2) { x.fillStyle = "#5b6672"; x.beginPath(); x.moveTo(px + 256, py + 60); x.lineTo(px + 282, py + 75); x.lineTo(px + 256, py + 90); x.fill(); }
  });
  T("BOARDS TODAY  312", 380, 680, 30, "#1b2530"); T("FIRST-PASS YIELD  98.6%", 800, 680, 30, "#1b2530");
  /* right: the MES, ALARM RESET */
  R(1276, 120, 300, 460, "#ffffff", 14);
  T("LINEWRIGHT MES", 1426, 170, 28, "#1b2530", "700", "center"); T("CONNECTED", 1426, 215, 30, "#14532d", "700", "center");
  T("WORK ORDER", 1426, 300, 24, "#1b2530", "600", "center"); T("RVM-WO-" + (88140 + line), 1426, 340, 30, "#1b2530", "700", "center");
  R(1306, 470, 240, 80, "#a3161a", 10); T("ALARM RESET", 1426, 510, 30, "#ffffff", "700", "center");
  /* the bottom: START, STOP, PAUSE; RECIPES, DIAGNOSTICS, SETTINGS */
  [["START", "#14532d"], ["STOP", "#a3161a"], ["PAUSE", "#3d4852"]].forEach(function (b, i) { R(24, 610 + i * 110, 300, 96, b[1], 10); T(b[0], 174, 658 + i * 110, 34, "#ffffff", "700", "center"); });
  [["RECIPES"], ["DIAGNOSTICS"], ["SETTINGS"]].forEach(function (b, i) { R(1276, 610 + i * 110, 300, 96, "#3d4852", 10); T(b[0], 1426, 658 + i * 110, 32, "#ffffff", "700", "center"); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
export function operatorPanel(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = 270, H = 200, D = 48, Y = 10, housing = plastic(0x34373c, { rough: 0.5 }), bez = new THREE.MeshPhysicalMaterial({ color: 0x0e0f11, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  kit.add(at(rbox(W, H, D, 10, housing), 0, Y + H / 2, 0));
  kit.add(at(rbox(W - 12, H - 12, 1.6, 8, bez), 0, Y + H / 2, D / 2 + 0.6));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(222, 133), new THREE.MeshBasicMaterial({ map: screenTex(o.line || 1), toneMapped: false }));
  scr.name = "screen"; at(scr, 0, Y + H / 2 + 6, D / 2 + 1.5); kit.add(scr);
  const pl = led(COL.ledGreen, true, 1.2); pl.userData.role = "POWER"; kit.add(at(pl, -W / 2 + 18, Y + 16, D / 2 + 1.6));
  kit.add(at(light("HMI-700  OPERATOR PANEL", 64, 4.4, { weight: "700", color: "#c5cbd1" }), W / 2 - 46, Y + 16, D / 2 + 1.5));
  /* the six panel clips: two along the top, one on each side, two along the bottom */
  const clip = function () { const c = new THREE.Group(), m = plastic(0x18191c, { rough: 0.55 }); c.add(at(box(16, 9, 22, m), 0, 0, 0)); const s = screw(2.6, 0x9a9da2); s.rotation.x = -Math.PI / 2; c.add(at(s, 0, 4.6, 0)); return c; };
  [[-70, Y + H + 4, 0], [70, Y + H + 4, 0], [-70, Y - 4, Math.PI], [70, Y - 4, Math.PI], [-W / 2 - 4, Y + H / 2, Math.PI / 2], [W / 2 + 4, Y + H / 2, -Math.PI / 2]].forEach(function (p) {
    const c = clip(); c.rotation.z = p[2]; c.position.set(p[0], p[1], -4); kit.add(c);
  });
  /* the rear: the Ethernet port and the 24 V terminal, its label */
  const back = new THREE.Group(); back.name = "panel:Rear"; at(back, 0, Y, -D / 2 - 0.02, 0, BACK, 0); kit.add(back);
  const eth = rj45Jack({ name: o.name || "ETH", metal: true, on: [!!o.lit, !!o.lit], actColor: COL.ledGreen }); at(eth, -60, 40, 0); back.add(eth);
  back.add(at(light("ETH", 14, 3, { weight: "700" }), -60, 27, 0.05));
  const t = terminals(3, 18, 0x2a2c30, true); at(t, -20, 40, -4); back.add(t);
  back.add(at(light("24V DC  +  −  GND", 30, 3, { weight: "600" }), -20, 27, 0.05));
  back.add(at(label(["HMI-700 OPERATOR PANEL", "24V DC · 0.8A · IP65 FRONT", "S/N: " + COVERED], { w: 70, h: 18, marks: true, bg: "#eceae4" }), 60, 120, 0.05));
  named(kit, "device:Operator panel", { type: "hmi", model: "HMI-700" });
  return named(g, "device:Operator panel", { type: "hmi", model: "HMI-700", w: W, h: H + Y, d: D });
}

/* ------------------------------------------------ a line's controller and panel together */
/* the production closets' page shows one line's controller and operator panel side by side, as an engineer lays them out on the
   bench: o.line; o.plc and o.hmi, each { lit, name } for its Ethernet port */
export function lineKit(o = {}) {
  const g = new THREE.Group(), both = new THREE.Group(); g.add(both);
  const p = lineController(Object.assign({}, o.plc || {})), h = operatorPanel(Object.assign({ line: o.line }, o.hmi || {}));
  at(p, -150, 0, 0); at(h, 150, 0, 12); both.add(p); both.add(h);
  return named(g, "device:Line " + (o.line || 1) + " controller and panel", { type: "line-kit", w: 600, h: 200, d: 80 });
}

/* =====================================================================
   From the owner's second set of photographs, 29 December 2026: the
   phone system (PX-3200) with a desk phone (KD-210), the wireless LAN
   controller (AC-5200) and the load balancer (LB-4100). Same rules: the
   lab's names and addresses on the print, brands left off, serials covered.
   ===================================================================== */
/* a small backlit character display, the lab's own words on it */
function lcd(lines, w, h) {
  const g = new THREE.Group();
  g.add(at(rbox(w + 3, h + 3, 0.8, 0.6, mat(0x111214, { rough: 0.6 })), 0, 0, 0.1));
  g.add(at(text(lines.join("\n"), w, h, { screen: true, bg: "#9fc4d8", color: "#0d2230", weight: "600", font: "IBM Plex Mono, Consolas, monospace", align: "left" }), 0, 0, 0.6));
  return g;
}
/* a group's bracket over its ports, as printed on the photographed fronts: a line, its word in a gap in the middle, the ends
   ticking down. y is the line's height; the word sits on it */
function bracket(front, cx, y, w, word, inkFn) {
  const m = mat(0xcfd3d8, { rough: 0.6 }), gap = word.length * 1.5 + 4, side = (w - gap) / 2;
  [-1, 1].forEach(function (sd) {
    front.add(at(box(side, 0.35, 0.05, m), cx + sd * (gap / 2 + side / 2), y, 0.06));
    front.add(at(box(0.35, 2.2, 0.05, m), cx + sd * w / 2, y - 1.1, 0.06));
  });
  front.add(at(inkFn(word, gap, 2.3, { weight: "700" }), cx, y, 0.06));
}
/* a light with its word to its right */
function lit(front, x, y, word, color, on, inkFn) {
  const l = led(color, on, 0.8); l.userData.role = word; front.add(at(l, x, y, 0.4));
  front.add(at(inkFn(word, 12, 2.0, { align: "left" }), x + 7.4, y, 0.05));
}

/* ------------------------------------------------ the phone system */
/* PX-3200, 1U, as photographed: the lights, the two-line display, USB and the DB9 console, WAN, two LAN and OPT, then four FXO
   ports (lines from a provider) over a red strip and four FXS ports (analogue phones and fax) over a green one. The photo reads
   PX-2200 IP PBX APPLIANCE; this is the lab's PX-3200, its display the lab's name and address. o.live: the ports with a link
   (the lab's: LAN 1, to the distribution switch's Gi0/3); o.prefix names its ports apart in a rack of two */
export function phoneSystem(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 250, Y0 = 1.4, live = o.live || new Set(), pre = o.prefix || "";
  const body = paintedSteel(0x313439, { rough: 0.5 }), face = paintedSteel(0x292c30, { rough: 0.52 }), lid = paintedSteel(0x383b40, { rough: 0.46 });
  const front = chassis(g, W, H, D, Y0, body, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(light(s, w, h, oo), x, y, F)); };
  put("PX-3200  IP PHONE SYSTEM", 64, 2.6, -168, 40.4, { align: "left", weight: "700" });
  [["PWR", 34.4, true], ["RUN", 29.6, true], ["NET", 24.8, true], ["ALM", 20, false]].forEach(function (r) { lit(front, -212, r[1], r[0], r[0] === "ALM" ? COL.ledRed : COL.ledGreen, r[2], light); });
  const d = lcd([o.name || "B2-PX3200", (o.ip || "10.20.70.10") + "  " + (o.phones || 190) + " PHONES"], 40, 9); at(d, -168, 23, 0.4); front.add(d);
  const u = usbA("USB", false); u.rotation.z = Math.PI / 2; at(u, -134, 22, 0.2); front.add(u); put("USB", 8, 2.2, -134, 33.4, { weight: "600" });
  const con = db9(pre + "CONSOLE"); at(con, -110, 22, 0.2); front.add(con); put("CONSOLE", 18, 2.2, -110, 32.6, { weight: "600" });
  const jacks = [["WAN", -76], ["LAN 1", -60], ["LAN 2", -44], ["OPT", -28]];
  jacks.forEach(function (q) {
    const name = pre + q[0], on = has(live, q[0]), j = rj45Jack({ name: name, metal: true, on: [on, on], actColor: COL.ledGreen }); at(j, q[1], 21, 0.8); front.add(j);
    if (on) cord(g, j, q[1], Y0, D, 0);
  });
  put("WAN", 12, 2.3, -76, 32.6, { weight: "700" }); put("LAN", 12, 2.3, -52, 32.6, { weight: "700" }); put("OPT", 12, 2.3, -28, 32.6, { weight: "700" });
  /* FXO and FXS: RJ11 ports in their groups, the group's name over a bracket, its colour strip under */
  [["FXO", 40, 0x9b1b1b], ["FXS", 122, 0x1c6b37]].forEach(function (grp) {
    for (let k = 0; k < 4; k++) { const x = grp[1] + k * 15, j = rj11Jack({ name: pre + grp[0] + " " + (k + 1) }); at(j, x, 21, 0.6); front.add(j); front.add(at(box(12, 2.2, 0.4, mat(grp[2], { rough: 0.5 })), x, 12.4, 0.25)); }
    bracket(front, grp[1] + 22.5, 31.4, 58, grp[0] + " 1-4", light);
  });
  sideVents(g, W, H, D, Y0, 0x2f3237);
  rear(g, D, Y0, "IP PHONE SYSTEM", "PX-3200", "100-240V~ 50/60Hz 1A", 1, light, "#eceae4");
  return named(g, "device:Phone system", { type: "pbx", model: "PX-3200", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the wireless LAN controller */
/* AC-5200, 1U, as photographed: six lights (PWR, ACT, SYS, WLAN, ALM, CAPWAP), the three-line display and its two buttons, the RJ45
   console, a USB 3 port, RESET, LAN 1 to 8 in two blocks of four, four SFP+ slots. The photo heads the slots "SFP+ 1-4" over the
   numbers 9 to 12; here they are SFP+ 9 to 12 throughout. Its display is the lab's: its name, the access points that tunnel to it, the
   clients at 10:42, its address. o.live: the lab's LAN 1, a trunk to the distribution switch's Gi0/4 */
export function wirelessController(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 300, Y0 = 1.4, live = o.live || new Set(), pre = o.prefix || "";
  const body = paintedSteel(0x313439, { rough: 0.5 }), face = paintedSteel(0x292c30, { rough: 0.52 }), lid = paintedSteel(0x383b40, { rough: 0.46 });
  const front = chassis(g, W, H, D, Y0, body, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(light(s, w, h, oo), x, y, F)); };
  put("AC-5200  WIRELESS LAN CONTROLLER", 92, 2.8, -150, 40.2, { align: "left", weight: "700" });
  [["PWR", -213, 32, true], ["ACT", -196, 32, true], ["SYS", -213, 26.4, true], ["WLAN", -196, 26.4, true], ["ALM", -213, 20.8, false], ["CAPWAP", -196, 20.8, true]].forEach(function (r) {
    lit(front, r[1], r[2], r[0], r[0] === "ALM" ? COL.ledRed : COL.ledGreen, r[3], light);
  });
  const d = lcd([o.name || "KD-B2-WLC", "APS: " + (o.aps || 48) + "  CLIENTS: " + (o.clients || 259), "IP " + (o.ip || "10.20.10.60")], 44, 12); at(d, -140, 24, 0.4); front.add(d);
  [28.6, 19.4].forEach(function (y, i) { const b = button("display " + (i ? "down" : "up"), 6, 6, 0x1d1f22); at(b, -110, y, 0.2); front.add(b); put(i ? "▼" : "▲", 4, 3, -104.5, y, { weight: "700" }); });
  const con = rj45Jack({ name: pre + "CONSOLE", metal: true, leds: false }); at(con, -84, 22, 0.8); front.add(con); put("CONSOLE", 16, 2.2, -84, 32.6, { weight: "600" });
  const u = usbA("USB", true); u.rotation.z = Math.PI / 2; at(u, -66, 22, 0.2); front.add(u);
  const rs = pinhole("RESET"); at(rs, -56, 18, 0.2); front.add(rs); put("RESET", 10, 2.0, -56, 13, { weight: "600" });
  for (let k = 0; k < 8; k++) {
    const x = -36 + k * 15.8 + Math.floor(k / 4) * 4, name = "LAN " + (k + 1), on = has(live, name), j = rj45Jack({ name: pre + name, metal: true, on: [on, on], actColor: COL.ledGreen });
    at(j, x, 21, 0.8); front.add(j);
    if (on && !o.drop) cord(g, j, x, Y0, D, 0);
    /* racked over the phone system (o.drop: how far below its base the bench is), its cord jogs to the blank stretch of the
       phone system's front, between OPT and the FXO ports, and drops there, so neither unit's ports are hidden */
    else if (on) { const pl = plugInto(j, rj45Plug({ standard: "T568B", boot: CORD, jacket: CORD })); cableFrom(g, pl, [[x + 4, Y0 + 2, D / 2 + 30], [6, Y0 - 12, D / 2 + 38], [6, 20 - o.drop, D / 2 + 46], [10, 3.05 - o.drop, D / 2 + 120], [14, 3.05 - o.drop, D / 2 + 250]], { straight: 14 }); }
  }
  bracket(front, 21.3, 32, 132, "LAN 1-8", light);
  for (let k = 0; k < 4; k++) {
    const x = 116 + k * 17, name = "SFP+ " + (9 + k), cg = sfpCage(pre + name, { on: [false, false] }); at(cg, x, 19, 0.1); front.add(cg);
    put(String(9 + k), 6, 2.3, x, 31.4, { weight: "600" });
  }
  bracket(front, 141.5, 35.4, 70, "SFP+ 9-12", light);
  sideVents(g, W, H, D, Y0, 0x2f3237);
  rear(g, D, Y0, "WIRELESS LAN CONTROLLER", "AC-5200", "100-240V~ 50/60Hz 2A", 2, light, "#eceae4");
  return named(g, "device:Wireless LAN controller", { type: "wlc", model: "AC-5200", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the load balancer */
/* LB-4100, 1U, as photographed: the print APPLICATION DELIVERY CONTROLLER / LOAD BALANCER, six lights (PWR, HB, SYS, ACT, ALM, FAN),
   the three-line display and its four buttons, MGMT and CONSOLE, USB 3, RESET, the vent band, LAN/WAN 1 to 8, the four 10G SFP+
   slots 9 to 12 marked UPLINK 1-4. The photo's display reads LB-4190; this one reads LB-4100. Kept for the web tier: nothing in the lab
   uses it yet. o.live: ports with a link; o.lines: its display */
export function loadBalancer(o = {}) {
  const g = new THREE.Group(), W = 440, H = 44, D = 420, Y0 = 1.4, live = o.live || new Set();
  const body = paintedSteel(0x2e3135, { rough: 0.5 }), face = paintedSteel(0x26292d, { rough: 0.52 }), lid = paintedSteel(0x34373b, { rough: 0.46 });
  const front = chassis(g, W, H, D, Y0, body, face, lid), F = 0.05;
  const put = function (s, w, h, x, y, oo) { front.add(at(light(s, w, h, oo), x, y, F)); };
  put("LB-4100  APPLICATION DELIVERY CONTROLLER / LOAD BALANCER", 132, 2.6, -150, 40.4, { align: "left", weight: "700" });
  [["PWR", -213, 32, COL.ledGreen, true], ["HB", -196, 32, COL.ledGreen, true], ["SYS", -213, 26.4, COL.ledGreen, true], ["ACT", -196, 26.4, COL.ledGreen, true], ["ALM", -213, 20.8, COL.ledRed, false], ["FAN", -196, 20.8, COL.ledGreen, true]].forEach(function (r) {
    lit(front, r[1], r[2], r[0], r[3], r[4], light);
  });
  const d = lcd(o.lines || ["LB-4100 // ACTIVE", "HA: OK  CPU: 12%", "THRUPUT: 4.2 Gbps"], 44, 12); at(d, -140, 24, 0.4); front.add(d);
  [["▲", -112, 30], ["≡", -112, 23], ["▶", -104, 23], ["▼", -112, 16]].forEach(function (b) { const k = button("display " + b[0], 5, 5, 0x1d1f22); at(k, b[1], b[2], 0.2); front.add(k); });
  [["MGMT", -86], ["CONSOLE", -68]].forEach(function (q) { const on = has(live, q[0]), j = rj45Jack({ name: q[0], metal: true, on: [on, on], leds: q[0] === "MGMT" }); at(j, q[1], 21, 0.8); front.add(j); put(q[0], 16, 2.2, q[1], 32.6, { weight: "600" }); });
  const u = usbA("USB", true); u.rotation.z = Math.PI / 2; at(u, -52, 22, 0.2); front.add(u);
  const rs = pinhole("RESET"); at(rs, -43, 17, 0.2); front.add(rs); put("RESET", 10, 2.0, -43, 12, { weight: "600" });
  const vent = perforated(240, 3, { pitch: 2.2, d: 1.2, shape: "slot", material: paintedSteel(0x1b1d20) }); at(vent, 64, 39.4, F); front.add(vent);
  for (let k = 0; k < 8; k++) {
    const x = -24 + k * 15.8, name = "LAN/WAN " + (k + 1), on = has(live, name), j = rj45Jack({ name: name, metal: true, on: [on, on], actColor: COL.ledGreen });
    at(j, x, 20, 0.8); front.add(j); if (on) cord(g, j, x, Y0, D, 0);
  }
  bracket(front, 31.3, 31, 130, "LAN / WAN 1-8", light);
  for (let k = 0; k < 4; k++) {
    const x = 128 + k * 17, name = "SFP+ " + (9 + k), on = has(live, name), cg = sfpCage(name, { on: [on, on] }); at(cg, x, 21, 0.1); front.add(cg);
  }
  put("10G SFP+ 9-12", 28, 2.2, 153.5, 31.6, { weight: "700" }); put("UPLINK 1-4", 24, 2.2, 153.5, 9.2, { weight: "700" });
  sideVents(g, W, H, D, Y0, 0x2c2f33);
  rear(g, D, Y0, "APPLICATION DELIVERY CONTROLLER", "LB-4100", "100-240V~ 50/60Hz 4A x2", 3, light, "#eceae4");
  return named(g, "device:Load balancer", { type: "load-balancer", model: "LB-4100", w: W + 42.6, h: H + Y0, d: D });
}

/* ------------------------------------------------ the phone system and the controller in the MDF's rack */
/* stacked as they sit in the rack beside the distribution switch, each one's link lit: o.px and o.ac, each { live, name, ip, ... } */
export function voiceWireless(o = {}) {
  const g = new THREE.Group(), both = new THREE.Group(); g.add(both);
  const px = phoneSystem(Object.assign({ prefix: "PX-3200 " }, o.px || {})), ac = wirelessController(Object.assign({ prefix: "AC-5200 ", drop: 44.45 + 2 }, o.ac || {}));
  at(px, 0, 0, 0); at(ac, 0, 44.45 + 2, -25); both.add(px); both.add(ac);
  return named(g, "device:Phone system and wireless controller", { type: "rack-pair", w: 483, h: 92, d: 300 });
}

/* ------------------------------------------------ the desk phone */
/* KD-210, as photographed: the dark body on its stand, the handset on the left in its cradle on a coiled cord, the backlit screen,
   four line keys with their lights, four soft keys, the keypad, the arrow keys round OK, MUTE, HEADSET, TRANSFER, HOLD and VOLUME, KD-210
   under the screen. The screen is the lab's phone: its extension, its own name, the time at the lab's "now". The back (not in the photo):
   LAN to the switch, PC to the computer behind it (the voice VLAN: the phone tags its own calls and passes the computer's traffic
   untagged), the handset's jack, a 5 V power jack for a switch without PoE. o.ext, o.name, o.ip; o.lan, o.pc: a link on each */
function phoneScreen(o) {
  const c = document.createElement("canvas"); c.width = 1100; c.height = 560;
  const x = c.getContext("2d"), F = "Arial, Helvetica, sans-serif";
  const T = function (s, px, py, size, color, weight, align) { x.fillStyle = color; x.font = (weight || "700") + " " + size + "px " + F; x.textAlign = align || "left"; x.textBaseline = "middle"; x.fillText(s, px, py); };
  x.fillStyle = "#c3d3dd"; x.fillRect(0, 0, 1100, 560);
  x.fillStyle = "#13222d"; x.fillRect(0, 0, 1100, 84);
  T("Mon 28 Dec   10:42", 30, 42, 40, "#ffffff", "600"); T("REGISTERED", 1070, 42, 38, "#ffffff", "700", "right");
  T("EXT " + (o.ext || "4031"), 40, 200, 110, "#0d1b24");
  T(o.name || "KD210-X4031", 44, 312, 46, "#0d1b24", "600");
  T(o.ip || "10.20.70.50", 44, 372, 40, "#0d1b24", "600");
  x.fillStyle = "#13222d"; x.fillRect(0, 456, 1100, 104);
  ["Redial", "Directory", "History", "Menu"].forEach(function (s, i) { T(s, 137 + i * 275, 508, 40, "#ffffff", "700", "center"); if (i) { x.fillStyle = "#6f8796"; x.fillRect(i * 275, 470, 3, 76); } });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
}
export function deskPhone(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = 222, L = 196, T = 28, tilt = -0.72, black = plastic(0x1f2124, { rough: 0.55 }), keyM = plastic(0x2c2f33, { rough: 0.5 });
  /* the body, a slab leaning back on its stand; its face is the slab's +z, y running up the face from its bottom edge */
  const slab = new THREE.Group(); slab.rotation.x = tilt; slab.position.set(0, T * Math.sin(-tilt) + 2, 60); kit.add(slab);
  slab.add(at(rbox(W, L, T, 8, black), 0, L / 2, -T / 2));
  slab.add(at(rbox(W - 6, L - 6, 0.8, 6, plastic(0x26282c, { rough: 0.45 })), 0, L / 2, 0.3));
  const P = function (s, w, h, px, py, oo) { slab.add(at(text(s, w, h, Object.assign({ color: "#d9dde1", weight: "600" }, oo || {})), px, py, 1.6)); };
  /* the cradle and the handset on the left */
  slab.add(at(rbox(64, L - 16, 6, 6, plastic(0x18191b, { rough: 0.5 })), -W / 2 + 38, L / 2, 2.6));
  const hs = new THREE.Group(); at(hs, -W / 2 + 38, L / 2 + 2, 16); slab.add(hs);
  hs.add(at(rbox(44, 120, 24, 11, black), 0, 0, 0));
  hs.add(at(rbox(52, 46, 30, 14, black), 0, 66, 2)); hs.add(at(rbox(52, 44, 30, 14, black), 0, -66, 2));   /* the earpiece and the mouthpiece */
  /* the screen, its four line keys and lights to its left, the soft keys under it */
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(104, 53), new THREE.MeshBasicMaterial({ map: phoneScreen(o), toneMapped: false }));
  scr.name = "screen"; at(scr, 42, 160, 1.4); slab.add(scr);
  slab.add(at(rbox(110, 59, 1.4, 2, mat(0x0c0d0e, { rough: 0.3 })), 42, 160, 0.6));
  for (let k = 0; k < 4; k++) { const y = 180 - k * 12; slab.add(at(rbox(12, 7, 2.4, 1.5, keyM), -22, y, 1.4)); const l = led(COL.ledGreen, k === 0, 0.9); l.userData.role = "line " + (k + 1); slab.add(at(l, -32, y, 1.8)); }
  for (let k = 0; k < 4; k++) slab.add(at(rbox(20, 6, 2.4, 2.5, keyM), 4 + k * 26, 125, 1.4));
  P("KD-210", 22, 4.6, 86, 112, { weight: "700" });
  /* the keypad */
  const keys = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", ""], ["#", ""]];
  keys.forEach(function (k, i) {
    const px = -16 + (i % 3) * 30, py = 98 - Math.floor(i / 3) * 21;
    slab.add(at(rbox(25, 14, 3, 4, keyM), px, py, 1.6));
    slab.add(at(text(k[0] + (k[1] ? " " + k[1] : ""), 22, 8, { color: "#eef0f2", weight: "700" }), px, py, 3.2));
  });
  /* the arrow keys round OK, then the function keys */
  slab.add(at(cyl(15, 2.6, keyM, 32), 84, 88, 1.6, Math.PI / 2)); slab.add(at(cyl(7, 3.4, plastic(0x3a3d42), 24), 84, 88, 2, Math.PI / 2));
  slab.add(at(text("OK", 9, 5, { color: "#eef0f2", weight: "700" }), 84, 88, 3.8));
  [["MUTE", 70, 58], ["HEADSET", 94, 58], ["TRANSFER", 70, 40], ["HOLD", 94, 40]].forEach(function (f) { slab.add(at(rbox(22, 11, 2.6, 3, keyM), f[1], f[2], 1.4)); P(f[0], 20, 3.4, f[1], f[2] - 9, { color: "#c9ced3" }); });
  slab.add(at(rbox(46, 9, 2.6, 4.5, keyM), 82, 20, 1.4)); slab.add(at(text("−   VOLUME   +", 42, 5, { color: "#eef0f2", weight: "700" }), 82, 20, 3));
  const mw = led(COL.ledRed, false, 1.4); mw.userData.role = "message"; slab.add(at(mw, W / 2 - 14, L - 10, 1.6));
  /* the base under the front edge, as real desk phones have */
  kit.add(at(rbox(W - 10, 19, 18, 4, black), 0, 9.5, 49));
  /* the back, seen from behind (its x runs the other way to the face's): LAN and PC on the face's right, where the cords leave,
     the handset's jack and the 5 V jack on its left, by the handset; the stand between them, so all four show */
  const back = new THREE.Group(); back.name = "panel:Rear"; at(back, 0, 0, -T - 0.02, 0, BACK, 0); slab.add(back);
  const lanJ = rj45Jack({ name: "LAN", metal: true, on: [!!o.lan, !!o.lan], actColor: COL.ledGreen }), pcJ = rj45Jack({ name: "PC", metal: true, on: [!!o.pc, !!o.pc], actColor: COL.ledGreen });
  at(lanJ, -90, 22, 0); at(pcJ, -68, 22, 0); back.add(lanJ); back.add(pcJ);
  const hj = rj11Jack({ name: "HANDSET" }); hj.scale.set(0.8, 0.8, 1); at(hj, 90, 22, 0); back.add(hj);
  const dc = dcJack("DC 5V"); at(dc, 68, 22, 0); back.add(dc);
  [["LAN", -90], ["PC", -68], ["HANDSET", 90], ["DC 5V", 68]].forEach(function (q) { back.add(at(text(q[0], 16, 3.4, { color: "#d9dde1", weight: "700" }), q[1], 32, 0.05)); });
  back.add(at(label(["KD-210 DESK PHONE", "PoE 802.3af CLASS 2 · DC 5V 1A", "S/N: " + COVERED], { w: 58, h: 16, marks: true, bg: "#eceae4" }), 0, 162, 0.05));
  /* the stand: a plate from high on the back down to the desk behind */
  kit.updateMatrixWorld(true);
  const A = slab.localToWorld(new THREE.Vector3(0, 132, -T)), B = new THREE.Vector3(0, 2.5, A.z - A.y * 0.62), AB = A.clone().sub(B);
  const st = rbox(58, AB.length(), 5, 3, black); st.position.copy(A.clone().add(B).multiplyScalar(0.5)); st.position.z -= 2; st.rotation.x = Math.atan2(AB.z, AB.y); kit.add(st);
  /* cords from the LAN and PC ports, back along the desk (outside the phone's own group, so the view frames the phone) */
  if (o.lan) { const p = plugInto(lanJ, rj45Plug({ standard: "T568B", boot: 0x2f5fb4, jacket: 0x2f5fb4 })); cableFrom(g, p, [[94, 3.05, -150], [104, 3.05, -290]], { straight: 14 }); }
  if (o.pc) { const p = plugInto(pcJ, rj45Plug({ standard: "T568B", boot: CORD, jacket: CORD })); cableFrom(g, p, [[70, 3.05, -140], [76, 3.05, -280]], { straight: 14 }); }
  /* the coiled cord from the handset's bottom to its jack */
  const a = slab.localToWorld(new THREE.Vector3(-W / 2 + 38, 18, 24)), b = slab.localToWorld(new THREE.Vector3(-90, 22, -T - 4));
  const base = new THREE.CatmullRomCurve3([a, new THREE.Vector3(a.x - 34, 10, a.z + 30), new THREE.Vector3(-150, 8, 0), new THREE.Vector3(-118, 10, -50), b]);
  const pts = [], N = 900, Lc = base.getLength(), turns = Lc / 5.2;
  for (let i = 0; i <= N; i++) {
    const t = i / N, p0 = base.getPointAt(t), tan = base.getTangentAt(t).normalize(), nrm = new THREE.Vector3(0, 1, 0).cross(tan).normalize(), bin = tan.clone().cross(nrm).normalize(), ang = t * turns * Math.PI * 2, r = t < 0.04 || t > 0.96 ? 0 : 5;
    pts.push(p0.clone().addScaledVector(nrm, Math.cos(ang) * r).addScaledVector(bin, Math.sin(ang) * r));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, 1.5, 8, false), black));
  named(kit, "device:Desk phone", { type: "phone", model: "KD-210" });
  return named(g, "device:Desk phone", { type: "phone", model: "KD-210", w: 240, h: 160, d: 200 });
}

/* for the security gear (kd-security.js), built the same way */
export { lcd, lit, bracket, light, dark, terminals, feet, BACK, CORD };
