/* =====================================================================
   The Hephaestian Chaos: Building 1's gear, from the owner's photographs
   of 29 December 2026 (kept in the private repo's
   hephaestian-chaos/photos/), built for Building 1 before Building 1 is:
   Corvus Orbital's two satellite kits (OT-200, OT-450) and their router,
   Harrowgate's two drone link antennas (DLA-250, DLA-480) and its ground
   control station (GCS-910), and Wexford Wireless's 5G router (WX-800).
   Built with E4's parts as kd-gear.js is: real millimetres, the front
   facing +Z, sitting on y = 0. Where a photograph and the lab differ, the
   lab wins; each difference is in the lab's CLAUDE.md. Every port is a
   named group ("port:LAN 1"); a light lit in it is a live link, and a
   cord in it is marked userData.plugged. Brand logos are left off: the
   names printed are the lab's own (Corvus Orbital and Wexford are its
   providers, chosen with the owner).
   ===================================================================== */
import * as THREE from "three";
import { COL, mat, rbox, box, cyl, at, named, text, led, rj45Jack, screw, usbA, iecInlet, pinhole, fFemale } from "./parts.js";
import { rj45Plug, plugInto, cableFrom } from "./cables.js";
import { paintedSteel, rubber, plastic } from "./surface.js";
import { light, dark, terminals, CORD } from "./kd-gear.js";

const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
const has = function (live, p) { return !!live && live.has(p); };
function tube(pts, r, color) {
  const c = new THREE.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); }), false, "centripetal");
  return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(24, Math.ceil(c.getLength() / 3)), r, 10, false), rubber(color));
}
function patch(root, j, pts, color) {
  const p = plugInto(j, rj45Plug({ standard: "T568B", boot: color || CORD, jacket: color || CORD }));
  p.userData.plugged = true; cableFrom(root, p, pts, { straight: 22 }); return p;
}
/* a light with a role (the viewer's roles()), its word printed beside it */
function lamp(face, x, y, word, color, on, ink, dx) {
  const l = led(color, on, 0.9); l.userData.role = word; face.add(at(l, x, y, 0.4));
  face.add(at(ink(word, 14, 2.2, { align: "left" }), x + (dx == null ? 8.6 : dx), y, 0.05));
}
/* a close-up of the model's own: the direction, the point (an object's place in the model's frame) and the distance as a share of
   the model's size (the viewer's {dir, at, dist}) */
function closeUp(g, obj, dir, dist, off) {
  g.updateMatrixWorld(true); const p = new THREE.Vector3().fromArray(off || [0, 0, 0]); obj.localToWorld(p); g.worldToLocal(p);
  return { dir: dir, at: [p.x, p.y, p.z], dist: dist };
}
const steel = function (c) { return mat(c || 0xa9adb2, { metal: 0.75, rough: 0.35 }); };
const WHITE = 0xeeeeea, BLK = 0x1b1d20;

/* an N-type jack (a radio's antenna port), facing +Z: the hex flange, the threaded barrel, the white insulator and its pin */
function nJack(name) {
  const g = new THREE.Group(), m = mat(0xc9c2ae, { metal: 0.85, rough: 0.3 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 3, 6), m), 0, 0, 1.5, Math.PI / 2));
  g.add(at(cyl(8, 12, m, 32), 0, 0, 9, Math.PI / 2));
  for (let i = 0; i < 10; i++) g.add(at(new THREE.Mesh(new THREE.TorusGeometry(8.05, 0.3, 6, 32), m), 0, 0, 4.2 + i * 1.05));
  g.add(at(cyl(5.2, 0.5, mat(0xf2f0e8), 24), 0, 0, 15.1, Math.PI / 2));
  g.add(at(cyl(0.9, 1.4, mat(0xd8c27a, { metal: 0.9, rough: 0.25 })), 0, 0, 15.4, Math.PI / 2));
  return named(g, "port:" + name, { type: "n-type" });
}
/* a coax lead screwed onto a jack (its knurled nut, the boot, the cable out along points in the root's frame), marked plugged */
function coaxOn(root, jack, pts, color) {
  const nut = new THREE.Group(), m = mat(0xc9c2ae, { metal: 0.85, rough: 0.32 });
  nut.add(at(cyl(9.6, 14, m, 24), 0, 0, 9, Math.PI / 2));
  nut.add(at(cyl(6.4, 22, rubber(color || 0x1a1b1d), 20), 0, 0, 27, Math.PI / 2));
  nut.name = "plug:N"; nut.userData.plugged = true; jack.add(nut);
  root.updateMatrixWorld(true); const a = new THREE.Vector3(0, 0, 38); nut.localToWorld(a); root.worldToLocal(a);
  root.add(tube([[a.x, a.y, a.z]].concat(pts), 3.6, color || 0x1a1b1d));
}

/* ------------------------------------------------ the satellite kits */
/* OT-200 and OT-450, as photographed: a white flat-panel antenna in a ribbed rim, CORVUS ORBITAL and the kit's model on its face,
   its cable out of a gland at the foot; the OT-200 on a folding tripod with a tilt knob (the photo prints OT-100 on it), the
   OT-450 larger, on a tilt bracket on a steel pedestal and base plate (the photo prints OT-450, garbled). The panel's own cable
   runs to the kit's router */
function panel(W, H, T, model, cable) {
  const g = new THREE.Group(), shell = plastic(WHITE, { rough: 0.5 }), rim = plastic(0xe3e4e1, { rough: 0.55 });
  g.add(at(rbox(W, H, T, 18, shell), 0, 0, 0));
  g.add(at(rbox(W - 26, H - 26, 2, 12, plastic(0xf4f4f1, { rough: 0.42 })), 0, 0, T / 2 + 0.4));
  [-1, 1].forEach(function (sd) {   /* the rim's ribs down the sides */
    for (let k = 0; k < 6; k++) g.add(at(box(2.4, 8, T * 0.8, rim), sd * (W / 2 + 0.6), -H / 2 + H * (k + 0.5) / 6, 0));
  });
  g.add(at(dark("CORVUS ORBITAL", W * 0.32, H * 0.06, { weight: "700" }), 0, -H * 0.22, T / 2 + 1.5));
  g.add(at(dark(model, W * 0.12, H * 0.04), 0, -H * 0.29, T / 2 + 1.5));
  const gl = new THREE.Group(); at(gl, W * 0.3, -H / 2 - 2, -T * 0.1); g.add(gl);   /* the cable gland at the foot: its port */
  gl.add(at(cyl(9, 12, plastic(0x1e1f22, { rough: 0.5 }), 6), 0, -6, 0));
  if (cable) { const ld = at(cyl(6, 10, rubber(0x1a1b1d), 16), 0, -16, 0); ld.name = "plug:lead"; ld.userData.plugged = true; gl.add(ld); }
  named(gl, "port:CABLE", { type: "gland" }); g.userData.gland = gl;
  return g;
}
export function satelliteKit(o = {}) {
  const big = o.model === "OT-450", g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = big ? 760 : 500, H = big ? 500 : 330, T = big ? 46 : 38, tilt = -0.62, st = paintedSteel(0x7c8086, { rough: 0.45 });
  const hy = big ? 640 : 300, p = panel(W, H, T, big ? "OT-450" : "OT-200", o.cable !== false);
  const head = new THREE.Group(); at(head, 0, hy, 0); kit.add(head); p.rotation.x = tilt; head.add(p);
  if (big) {
    kit.add(at(cyl(160, 10, st, 48), 0, 5, 0));                                   /* the base plate, its four bolts */
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; kit.add(at(cyl(9, 6, steel(0x8e9297), 6), Math.cos(a) * 130, 12, Math.sin(a) * 130)); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; const gu = box(6, 120, 70, st); gu.position.set(Math.cos(a) * 38, 70, Math.sin(a) * 38); gu.rotation.y = -a; kit.add(gu); }
    kit.add(at(cyl(48, hy - 140, st, 32), 0, (hy - 140) / 2 + 10, 0));
    /* the tilt bracket, under and behind the panel (it never reaches its face) */
    [-1, 1].forEach(function (sd) { kit.add(at(box(8, 150, 60, st), sd * 60, hy - 85, -50)); kit.add(at(cyl(14, 22, steel(), 24), sd * 70, hy - 40, -45, 0, 0, Math.PI / 2)); });
    kit.add(at(box(130, 18, 80, st), 0, hy - 150, -45));
  } else {
    kit.add(at(cyl(18, 70, st, 24), 0, hy - 60, -20));                              /* the column and its tilt knob */
    kit.add(at(cyl(16, 26, plastic(0x1c1d20), 12), -42, hy - 10, -20, 0, 0, Math.PI / 2));
    [-1, 1].forEach(function (sd) { kit.add(at(box(8, 60, 50, st), sd * 30, hy - 14, -20)); });
    for (let k = 0; k < 3; k++) {                                                    /* the folding legs and their feet */
      const a = -Math.PI / 2 + k * 2 * Math.PI / 3, lx = Math.cos(a) * 230, lz = Math.sin(a) * 230 - 20;
      kit.add(tube([[0, hy - 90, -20], [lx * 0.5, (hy - 90) * 0.45, lz * 0.5 - 10], [lx, 6, lz]], 7, 0x9fa3a8));
      kit.add(at(rbox(40, 10, 24, 3, rubber(0x1a1b1d)), lx, 5, lz, 0, -a, 0));
    }
  }
  /* the panel's cable from its gland down and away (to the kit's router: o.cable false leaves it off) */
  if (o.cable !== false) {
    head.updateMatrixWorld(true); const a = V(W * 0.3, -H / 2 - 24, -T * 0.1); p.localToWorld(a); g.worldToLocal(a);
    g.add(tube([[a.x, a.y, a.z], [a.x + 20, a.y - 60, a.z + 20], [a.x + 80, 4, a.z + 140], [a.x + 260, 4, a.z + 260]], 4, 0x1a1b1d));
  }
  named(kit, "device:Satellite kit", { type: "satellite-kit", model: big ? "OT-450" : "OT-200" });
  named(g, "device:Satellite kit", { type: "satellite-kit", model: big ? "OT-450" : "OT-200", w: W, h: hy + H / 2, d: H });
  g.userData.views = { ports: closeUp(g, p.userData.gland, [0.45, -0.1, 1], 0.55, [0, -10, 0]) };
  return g;
}

/* the kit's router, as photographed: the black box in its rubber corners, the lights down the left of its face, CORVUS ORBITAL
   on it; on its right side the dish's coax port (DISH), LAN 1 to 4, USB and the power inlet. The photo's model line is garbled
   and the lab has not named the router: it prints none. o.live: the ports with a link (the dish's cable is always in) */
export function satelliteRouter(o = {}) {
  const g = new THREE.Group(), W = 210, H = 50, D = 200, Y0 = 3, live = o.live || new Set(["DISH", "LAN 1"]);
  const shell = paintedSteel(0x232528, { rough: 0.5 }), corner = rubber(0x151618);
  g.add(at(rbox(W, H, D, 7, shell), 0, Y0 + H / 2, 0));
  [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { g.add(at(rbox(26, H + 4, 26, 6, corner), sx * (W / 2 - 10), Y0 + H / 2, sz * (D / 2 - 10))); }); });
  const face = new THREE.Group(); at(face, 0, Y0, D / 2 + 0.6); g.add(face);
  [["PWR", true], ["SAT", has(live, "DISH")], ["INTERNET", has(live, "DISH")], ["WLAN", true], ["LAN", ["LAN 1", "LAN 2", "LAN 3", "LAN 4"].some(function (p) { return has(live, p); })], ["ALM", false]].forEach(function (q, k) {
    lamp(face, -W / 2 + 32, H - 9 - k * 6.2, q[0], q[0] === "ALM" ? COL.ledAmber : COL.ledGreen, q[1], light, 9.2);
  });
  face.add(at(light("CORVUS ORBITAL", 70, 6, { weight: "700" }), 18, H / 2 + 3, 0.05));
  face.add(at(light("SATELLITE ROUTER", 50, 3.4), 18, H / 2 - 5, 0.05));
  /* the right side: the ports, each facing +X */
  const side = new THREE.Group(); at(side, W / 2 + 0.6, Y0, 0, 0, Math.PI / 2, 0); g.add(side);
  const dish = fFemale("DISH"); at(dish, -62, H / 2, 0); side.add(dish); side.add(at(light("DISH", 12, 2.6), -62, H / 2 + 12, 0.05));
  const jacks = {};
  ["LAN 1", "LAN 2", "LAN 3", "LAN 4"].forEach(function (n, k) {
    const j = rj45Jack({ name: n, on: [has(live, n), has(live, n)] }); at(j, -38 + k * 18, H / 2 - 2, 0); side.add(j); jacks[n] = j;
  });
  side.add(at(light("LAN 1-4", 20, 2.6), -11, H / 2 + 10, 0.05));
  side.add(at(usbA("USB", true), 34, H / 2, 0)); side.add(at(light("USB", 10, 2.6), 34, H / 2 + 12, 0.05));
  side.add(at(iecInlet("AC IN"), 58, H / 2 - 4, 0));
  /* the dish's coax, always in; a cord in each live LAN port */
  if (o.cable !== false) {
    const nut = new THREE.Group(); nut.add(at(cyl(5.6, 12, mat(0xd3d6da, { metal: 0.8, rough: 0.3 }), 6), 0, 0, 16, Math.PI / 2)); nut.name = "plug:F"; nut.userData.plugged = true; dish.add(nut);
    g.add(tube([[W / 2 + 24, Y0 + H / 2, 62], [W / 2 + 70, 6, 80], [W / 2 + 140, 4, D / 2 + 120]], 3.4, 0x1a1b1d));
    ["LAN 1", "LAN 2", "LAN 3", "LAN 4"].forEach(function (n, k) { if (has(live, n)) patch(g, jacks[n], [[W / 2 + 40, Y0 + 22, 38 - k * 18], [W / 2 + 90, 4, 40 - k * 18], [W / 2 + 230, 4, -60 - k * 10]], 0x2c55b8); });
  }
  named(g, "device:Satellite router", { type: "satellite-router", w: W, h: H + Y0, d: D });
  g.userData.views = { front: [0.55, 0.32, 1], back: [-0.55, 0.32, -1], ports: closeUp(g, side, [1, 0.16, 0.12], 0.95, [0, H / 2, 0]) };   /* its ports are on its right side */
  return g;
}

/* ------------------------------------------------ the drone link antennas */
/* DLA-250 and DLA-480, as photographed: grey-white sealed panel antennas in screwed rims, their labels. The DLA-250 on a pole by
   two U-bolts and a swivel plate, ANT 1 and ANT 2 under it with their coax leads; the DLA-480 taller, on a tilt head on a
   tripod, its two ports on its right side. Harrowgate owns them (its drones' control link); Kedalion owns the network they plug
   into. o.cable false leaves the leads off */
function dlaBox(W, H, T, model, sub) {
  const g = new THREE.Group(), shell = plastic(0xe6e7e3, { rough: 0.55 }), rim = plastic(0xd9dbd7, { rough: 0.5 });
  g.add(at(rbox(W, H, T, 10, rim), 0, 0, 0));
  g.add(at(rbox(W - 20, H - 20, 3, 8, shell), 0, 0, T / 2 + 0.8));
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) { g.add(at(screw(3.4, 0xb0b3b7), q[0] * (W / 2 - 8), q[1] * (H / 2 - 8), T / 2 + 0.6)); });
  for (let k = 1; k < 4; k++) [-1, 1].forEach(function (sd) { g.add(at(screw(2.8, 0xb0b3b7), sd * (W / 2 - 6), -H / 2 + H * k / 4, T / 2 + 0.6)); });
  const lb = new THREE.Group(); at(lb, W * 0.12, -H * 0.2, T / 2 + 2.4); g.add(lb);
  lb.add(at(box(W * 0.46, H * 0.12, 0.3, mat(0xf7f7f4, { rough: 0.7 })), 0, 0, 0));
  lb.add(at(dark(model, W * 0.38, H * 0.05, { weight: "800" }), 0, H * 0.025, 0.2));
  lb.add(at(dark(sub, W * 0.4, H * 0.022), 0, -H * 0.03, 0.2));
  return g;
}
export function droneLinkAntenna(o = {}) {
  const big = o.model === "DLA-480", g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const st = steel(), W = big ? 280 : 220, H = big ? 560 : 290, T = big ? 72 : 78;
  if (!big) {
    kit.add(at(cyl(24, 900, steel(0xb8bcc0), 32), -190, 450, -20));                     /* the pole */
    [570, 380].forEach(function (y) {                                                     /* two U-bolts and their clamp bars */
      kit.add(at(new THREE.Mesh(new THREE.TorusGeometry(27, 3, 8, 24, Math.PI), st), -190, y, -20, 0, Math.PI / 2, 0));
      kit.add(at(box(14, 18, 90, st), -150, y, -20));
      [-1, 1].forEach(function (sd) { kit.add(at(cyl(3, 60, st), -168, y, -20 + sd * 28, 0, 0, Math.PI / 2)); kit.add(at(cyl(5, 6, st, 6), -138, y, -20 + sd * 28, 0, 0, Math.PI / 2)); });
    });
    kit.add(at(box(80, 260, 10, st), -130, 475, -20));                                     /* the swivel plate */
    kit.add(at(cyl(30, 14, st, 32), -110, 475, -20, 0, 0, Math.PI / 2));
    const b = dlaBox(W, H, T, "DLA-250", "DRONE LINK ANTENNA"); at(b, 0, 475, 0, 0, 0.12, 0); kit.add(b);
    [["ANT 1", -42], ["ANT 2", 42]].forEach(function (q) {
      const j = nJack(q[0]); at(j, q[1], -H / 2 - 0.5, 4, Math.PI / 2, 0, 0); b.add(j);
      b.add(at(dark(q[0], 26, 9, { weight: "700" }), q[1], -H / 2 + 14, T / 2 + 2.4));
      if (o.cable !== false) coaxOn(g, j, [[q[1] * 1.05, 120, 50], [q[1] * 1.2 + 60, 10, 140]], 0x8a6a45);
    });
    named(kit, "device:Drone link antenna", { type: "drone-link-antenna", model: "DLA-250" });
    named(g, "device:Drone link antenna", { type: "drone-link-antenna", model: "DLA-250", w: 460, h: 900, d: 200 });
    g.userData.views = { ports: closeUp(g, b, [0.15, -0.45, 1], 0.42, [0, -H / 2 + 10, 0]) };
    return g;
  }
  /* the tripod, its centre column, the tilt head with its two levers */
  for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / 3; kit.add(tube([[0, 700, 0], [Math.cos(a) * 150, 360, Math.sin(a) * 150], [Math.cos(a) * 300, 8, Math.sin(a) * 300]], 12, 0xb5b8bc)); }
  kit.add(at(cyl(26, 200, steel(0xbfc2c6), 32), 0, 780, 0));
  kit.add(at(rbox(110, 70, 90, 10, steel(0xa5a9ae)), 0, 900, 0));
  [-1, 1].forEach(function (sd) { kit.add(at(cyl(7, 70, steel(0x8e9297)), sd * 80, 920, 0, 0, 0, Math.PI / 2 + sd * 0.4)); kit.add(at(rbox(18, 12, 30, 5, plastic(0x2a2c30)), sd * 112, 935, 0)); });
  kit.add(at(box(60, 90, 16, steel(0x9a9ea3)), 70, 920, 20));   /* the head's plate, out to the panel's back */
  const b = dlaBox(W, H, T, "DLA-480", "HIGH-GAIN DRONE LINK ANTENNA"); at(b, 150, 900 + H / 2 - 160, 50, -0.1, -0.16, 0); kit.add(b);
  [["ANT 1", 40], ["ANT 2", -40]].forEach(function (q) {
    const j = nJack(q[0]); at(j, W / 2 + 0.5, q[1], 0, 0, Math.PI / 2, 0); b.add(j);
    if (o.cable !== false) coaxOn(g, j, [[W / 2 + 250, 760 + q[1], 110], [W / 2 + 230, 400, 80], [W / 2 + 290, 6, 140]], 0x1a1b1d);
  });
  named(kit, "device:Drone link antenna", { type: "drone-link-antenna", model: "DLA-480" });
  named(g, "device:Drone link antenna", { type: "drone-link-antenna", model: "DLA-480", w: 600, h: 1500, d: 600 });
  g.userData.views = { ports: closeUp(g, b, [1, 0.12, 0.55], 0.5, [W / 2, 0, 0]) };
  return g;
}

/* ------------------------------------------------ the ground control station */
/* GCS-910, as photographed: the rugged case open, its two whip antennas on the lid, the screen in the lid (Harrowgate's Tetherline
   mission view at the lab's "now"), and on the deck the two joysticks, the keyboard and trackpad, the status display, the switches,
   knobs and buttons; the handle and latches. The photo shows no ports; the lab's are on its right side: ETH 1 and 2, USB, RF (the
   roof's drone link antenna) and DC IN. o.live: the ports with a link (the lab's: ETH 1 to the network, RF to the roof's antenna; LINK is lit while RF is) */
function missionTex(o) {
  const c = document.createElement("canvas"); c.width = 1600; c.height = 900;
  const x = c.getContext("2d"), F = "Arial, Helvetica, sans-serif";
  x.fillStyle = "#1d2a22"; x.fillRect(0, 0, 1600, 900);
  for (let i = 0; i < 70; i++) { x.fillStyle = ["#2c3d2a", "#3b4a32", "#25331f", "#4a5238"][i % 4]; x.fillRect((i * 137) % 1060, (i * 89) % 820 + 60, 120 + (i % 5) * 30, 70 + (i % 3) * 40); }
  x.strokeStyle = "#5d6b55"; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, 140 + i * 130); x.bezierCurveTo(300, 100 + i * 140, 700, 200 + i * 110, 1060, 160 + i * 120); x.stroke(); }
  x.strokeStyle = "#7fdcff"; x.lineWidth = 5; x.beginPath(); [[180, 700], [320, 380], [620, 300], [880, 420], [760, 640], [420, 720], [180, 700]].forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.stroke();
  [[320, 380], [620, 300], [880, 420], [760, 640], [420, 720]].forEach(function (p, i) { x.fillStyle = "#ffd84d"; x.beginPath(); x.arc(p[0], p[1], 14, 0, 7); x.fill(); x.fillStyle = "#111"; x.font = "bold 18px " + F; x.fillText(String(i + 1), p[0] - 5, p[1] + 6); });
  x.fillStyle = "#ff8a1f"; x.beginPath(); x.moveTo(640, 290); x.lineTo(668, 322); x.lineTo(640, 312); x.lineTo(612, 322); x.closePath(); x.fill();
  x.fillStyle = "#0f1418"; x.fillRect(0, 0, 1600, 60); x.fillStyle = "#e8ecef"; x.font = "bold 30px " + F; x.fillText("TETHERLINE", 24, 41);
  x.font = "24px " + F; x.fillText((o.site || "Harrowgate Aerial Systems") + "  \u00b7  " + (o.flight || "Test flight 14, range B"), 230, 40);
  x.fillText("Mon 28 Dec 2026  10:42 UTC", 1250, 40);
  x.fillStyle = "#11171c"; x.fillRect(1060, 60, 540, 840);
  x.fillStyle = "#3d4b55"; x.fillRect(1080, 80, 500, 300); x.fillStyle = "#6c7a83"; for (let i = 0; i < 9; i++) x.fillRect(1090 + (i * 53) % 470, 100 + (i * 71) % 260, 70, 40);
  x.fillStyle = "#e8ecef"; x.font = "22px " + F; x.fillText("CAMERA  (thermal)", 1090, 405);
  [["Link", o.link || "Good  \u00b7  " + (o.antenna || "DLA-480 (roof)")], ["Altitude", "120 m"], ["Speed", "18 m/s"], ["Battery", "71 %"], ["Waypoint", "2 of 5"], ["Mode", "Auto"]].forEach(function (q, i) {
    x.fillStyle = "#9fb0bb"; x.fillText(q[0], 1090, 470 + i * 62); x.fillStyle = "#ffffff"; x.font = "bold 26px " + F; x.fillText(q[1], 1250, 470 + i * 62); x.font = "22px " + F;
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function groundControlStation(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = 560, D = 430, HB = 200, HL = 70, live = o.live || new Set(["ETH 1", "RF"]), shell = plastic(0x34373b, { rough: 0.62 }), deckM = plastic(0x222427, { rough: 0.55 });
  kit.add(at(rbox(W, HB, D, 18, shell), 0, HB / 2, 0));                                         /* the base */
  [-1, 1].forEach(function (sd) { for (let k = 0; k < 3; k++) kit.add(at(box(W - 60, 6, 3, shell), 0, 40 + k * 46, sd * (D / 2 + 1))); });
  kit.add(at(rbox(W - 24, 6, D - 24, 6, deckM), 0, HB - 6, 0));                                 /* the deck */
  const deck = new THREE.Group(); at(deck, 0, HB - 2.6, 0, -Math.PI / 2, 0, 0); kit.add(deck);   /* the deck's face looks up (+Y) */
  /* the keyboard: five rows of keys, the trackpad under it */
  const keyM = plastic(0x15161a, { rough: 0.5 });
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) deck.add(at(rbox(13, 13, 4, 2, keyM), -100 + k * 15.4, -20 - r * 15.4, 2));
  deck.add(at(rbox(210, 13, 4, 2, keyM), 0, -20 - 5 * 15.4, 2));
  deck.add(at(rbox(110, 60, 1.5, 6, plastic(0x2c2f33, { rough: 0.3 })), 0, -150, 1));
  /* the two joysticks: a boot, a stick, a grip; the right one with its buttons */
  [-1, 1].forEach(function (sd) {
    const j = new THREE.Group(); at(j, sd * 205, -60, 0); deck.add(j);
    j.add(at(cyl(34, 6, rubber(0x18191b), 32), 0, 0, 3, Math.PI / 2));
    j.add(at(new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), rubber(0x1b1c1e)), 0, 0, 6, Math.PI / 2));
    j.add(at(cyl(6, 60, steel(0x7a7e83)), 0, 0, 40, Math.PI / 2));
    j.add(at(rbox(30, 34, 80, 12, plastic(0x141518, { rough: 0.6 })), 0, 0, 100));
    if (sd > 0) [[-8, 12], [8, 12], [0, 2]].forEach(function (q, i) { j.add(at(cyl(4.5, 5, plastic(i ? 0x1f2023 : 0xc62828)), q[0], q[1] + 2, 140, Math.PI / 2)); });
  });
  /* the status display, its lights; switches, knobs and buttons */
  const st = new THREE.Group(); at(st, 60, 60, 1); deck.add(st);
  st.add(at(rbox(96, 30, 1.2, 2, mat(0x0f1012)), 0, 0, 0));
  st.add(at(text(["LINK  GOOD", "BAT 71%   GPS 14"].join("\n"), 88, 22, { screen: true, bg: "#9fc4d8", color: "#0d2230", weight: "600", font: "IBM Plex Mono, Consolas, monospace", align: "left" }), 0, 0, 0.8));
  [["PWR", true], ["LINK", has(live, "RF")], ["GPS", true], ["REC", false]].forEach(function (q, k) { const l = led(k === 3 ? COL.ledAmber : COL.ledGreen, q[1], 1.1); l.userData.role = q[0]; st.add(at(l, -40 + k * 26, -26, 0.5)); st.add(at(light(q[0], 14, 3), -40 + k * 26, -33, 0.3)); });
  [[-120, 100], [-80, 100], [140, 100], [180, 100]].forEach(function (q) { deck.add(at(cyl(9, 12, plastic(0x18191b), 20), q[0], q[1], 6, Math.PI / 2)); });
  [[-220, 120], [-190, 120], [215, 125]].forEach(function (q) { deck.add(at(box(6, 6, 16, steel()), q[0], q[1], 8)); deck.add(at(rbox(20, 12, 4, 2, plastic(0x2a2c30)), q[0], q[1], 2)); });
  [[-235, 40], [-235, 10], [235, 40], [235, 10], [-60, 120], [-30, 120]].forEach(function (q) { deck.add(at(rbox(16, 12, 3, 2, plastic(0x2c2f33)), q[0], q[1], 1.5)); });
  /* the lid, open past upright on its hinge at the back: the bezel, the screen, the camera; the two whip antennas */
  const lid = new THREE.Group(); at(lid, 0, HB, -D / 2 + 10); lid.rotation.x = -0.22; kit.add(lid);
  lid.add(at(rbox(W, D - 20, HL, 18, shell), 0, (D - 20) / 2, -HL / 2 + 6));
  lid.add(at(rbox(W - 40, D - 70, 4, 10, plastic(0x0d0e10, { rough: 0.4 })), 0, (D - 20) / 2, 8));
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(W - 120, (W - 120) * 9 / 16), new THREE.MeshBasicMaterial({ map: missionTex(o), toneMapped: false })); at(sc, 0, (D - 20) / 2 - 6, 10.2); lid.add(sc);
  sc.name = "screen";
  lid.add(at(light("GCS-910", 40, 9, { weight: "700" }), -W / 2 + 70, D - 42, 10.2));
  lid.add(at(cyl(4, 2, glass()), 0, D - 42, 10.2, Math.PI / 2));
  [-1, 1].forEach(function (sd) {
    const hx = sd * (W / 2 - 110), hy = D - 18;
    lid.add(at(rbox(44, 40, 30, 4, plastic(0x1c1d20)), hx, hy, -10));
    const wh = new THREE.Group(); at(wh, hx, hy + 18, -10); wh.rotation.z = -sd * 0.42; lid.add(wh);
    wh.add(at(cyl(6, 30, steel(0xb59a56)), 0, 15, 0)); wh.add(at(cyl(7, 210, rubber(0x151618), 16), 0, 135, 0));
  });
  /* the handle and the latches at the front */
  kit.add(tube([[-90, 120, D / 2 + 4], [-80, 70, D / 2 + 34], [80, 70, D / 2 + 34], [90, 120, D / 2 + 4]], 9, 0x202225));
  [-1, 1].forEach(function (sd) { kit.add(at(rbox(60, 40, 14, 5, plastic(0x1c1d20)), sd * 170, HB - 26, D / 2 + 6)); });
  /* the right side's ports, facing +X */
  const side = new THREE.Group(); at(side, W / 2 + 0.6, 0, 0, 0, Math.PI / 2, 0); kit.add(side);
  side.add(at(rbox(240, 70, 2, 6, plastic(0x1c1d20)), 0, 110, 0));
  const jacks = {};
  ["ETH 1", "ETH 2"].forEach(function (n, k) { const j = rj45Jack({ name: n, on: [has(live, n), has(live, n)] }); at(j, -90 + k * 24, 108, 1.2); side.add(j); jacks[n] = j; side.add(at(light(n, 16, 3), -90 + k * 24, 124, 1.3)); });
  side.add(at(usbA("USB", true), -30, 108, 1.2)); side.add(at(light("USB", 10, 3), -30, 124, 1.3));
  const rf = nJack("RF"); at(rf, 30, 108, 1.2); side.add(rf); side.add(at(light("RF", 10, 3), 30, 130, 1.3));
  const dc = new THREE.Group(); at(dc, 82, 108, 1.2); dc.add(at(cyl(9, 8, steel(0x8e9297), 24), 0, 0, 4, Math.PI / 2)); dc.add(at(cyl(3, 1, mat(COL.hole)), 0, 0, 8.4, Math.PI / 2)); side.add(named(dc, "port:DC IN", { type: "dc" })); side.add(at(light("DC IN 12-28V", 30, 3), 82, 124, 1.3));
  if (o.cable !== false) {
    ["ETH 1", "ETH 2"].forEach(function (n, k) { if (has(live, n)) patch(g, jacks[n], [[W / 2 + 40, 100, 90 - k * 24], [W / 2 + 90, 4, 120 - k * 24], [W / 2 + 260, 4, 200]], 0x2c55b8); });
    if (has(live, "RF")) coaxOn(g, rf, [[W / 2 + 120, 70, -30], [W / 2 + 260, 4, -80]], 0x1a1b1d);
  }
  named(kit, "device:Ground control station", { type: "ground-control-station", model: "GCS-910" });
  named(g, "device:Ground control station", { type: "ground-control-station", model: "GCS-910", w: W, h: HB + D, d: D });
  g.userData.views = { front: [0.3, 0.55, 1], back: [-0.3, 0.55, -1], ports: closeUp(g, side, [1, 0.25, 0.3], 0.42, [0, 110, 0]) };
  return g;
}
const glass = function () { return new THREE.MeshPhysicalMaterial({ color: 0x0c1222, metalness: 0.4, roughness: 0.03, clearcoat: 1 }); };

/* ------------------------------------------------ the 5G router */
/* WX-800, as photographed: the black finned aluminium body on its mounting flanges, four antennas, WEXFORD WX-800 INDUSTRIAL 5G
   ROUTER on its face (the photo's line is garbled), the signal column (RSSI, 5G, 4G), the lights PWR, SYS, SIM 1, SIM 2, NET, WLAN,
   VPN, the SIM tray's cover (SIM 1 / SIM 2), CONSOLE, RESET, WAN/LAN 1 and LAN 2 to 4, the green 9-36VDC terminal and the earth
   screw. o.live: the ports with a link; o.bars: the signal column's lit bars (0 to 5) */
export function cellRouter(o = {}) {
  const g = new THREE.Group(), W = 290, H = 46, D = 140, Y0 = 4, live = o.live || new Set(["WAN/LAN 1"]), bars = o.bars == null ? 4 : o.bars;
  const body = paintedSteel(0x1f2124, { rough: 0.48 }), fin = paintedSteel(0x26292d, { rough: 0.45 });
  g.add(at(rbox(W, H, D, 3, body), 0, Y0 + H / 2, 0));
  for (let k = 0; k < 22; k++) [-1, 1].forEach(function (sd) { g.add(at(box(2.4, 5, D - 10, fin), sd * (W / 2 - 14 - k * 3.6), Y0 + H + 2.5, 0)); });
  g.add(at(box(W - 2 * (14 + 21 * 3.6) - 2.4, 1.4, D - 10, fin), 0, Y0 + H + 0.7, 0));   /* the plain plate between the two banks of fins */
  [-1, 1].forEach(function (sd) {   /* the flanges, each with two slots */
    g.add(at(box(34, 2.5, D + 30, paintedSteel(0x3a3d42, { rough: 0.5 })), sd * (W / 2 + 17), 1.25, 0));
    [-1, 1].forEach(function (s2) { g.add(at(rbox(14, 0.6, 7, 3, mat(COL.hole)), sd * (W / 2 + 22), 2.6, s2 * (D / 2 + 4))); });
  });
  /* four antennas on SMA bases along the top, tilted back */
  [-120, -45, 45, 120].forEach(function (x, k) {
    const a = new THREE.Group(); at(a, x, Y0 + H + 4, -D / 2 + 22); g.add(a);
    a.add(at(cyl(6, 10, mat(0xc7a54f, { metal: 0.85, rough: 0.3 }), 6), 0, 5, 0));
    const w = new THREE.Group(); at(w, 0, 10, 0); w.rotation.x = -0.18; w.rotation.z = (k - 1.5) * 0.12; a.add(w);
    w.add(at(cyl(7, 18, rubber(0x18191b), 16), 0, 9, 0)); w.add(at(rbox(16, 150, 10, 5, rubber(0x141517)), 0, 92, 0));
    g.add(at(light("ANT " + (k + 1), 14, 3), x, Y0 + H + 0.9, -D / 2 + 40, -Math.PI / 2));
  });
  const face = new THREE.Group(); at(face, 0, Y0, D / 2 + 0.5); g.add(face);
  face.add(at(light("WEXFORD", 34, 6, { weight: "800", align: "left" }), -W / 2 + 26, H - 9, 0.05));
  face.add(at(light("WX-800", 30, 6, { weight: "800", align: "left" }), -W / 2 + 24, H - 16, 0.05));
  face.add(at(light("INDUSTRIAL 5G ROUTER", 34, 2.4, { align: "left" }), -W / 2 + 26, H - 21.5, 0.05));
  face.add(at(light("RSSI / 5G / 4G", 22, 2.4), -W / 2 + 58, H - 7, 0.05));
  for (let k = 0; k < 5; k++) { const l = led(COL.ledGreen, k < bars, 0.9); l.userData.role = "signal " + (k + 1); face.add(at(l, -W / 2 + 54, 9 + k * 5.4, 0.4)); }
  ["PWR", "SYS", "SIM 1", "SIM 2", "NET", "WLAN", "VPN"].forEach(function (w, k) {
    const on = w === "PWR" || w === "SYS" || w === "SIM 1" || w === "NET";
    const l = led(COL.ledGreen, on, 0.8); l.userData.role = w; face.add(at(l, -W / 2 + 8 + k * 6.2, 11, 0.4));
    const t = light(w, 8, 2); t.rotation.z = Math.PI / 2; face.add(at(t, -W / 2 + 8 + k * 6.2, 4.6, 0.05));
  });
  face.add(at(rbox(52, 14, 1.6, 2, paintedSteel(0x4a4e54, { rough: 0.4 })), -W / 2 + 92, 18, 0.8));    /* the SIM cover */
  [-1, 1].forEach(function (sd) { face.add(at(screw(2.4, 0x9a9da2), -W / 2 + 92 + sd * 22, 18, 1.7)); });
  face.add(at(light("SIM 1 / SIM 2", 20, 2.4), -W / 2 + 92, 7.5, 0.05));
  const con = rj45Jack({ name: "CONSOLE", leds: false }); at(con, -W / 2 + 136, 20, 0); face.add(con); face.add(at(light("CONSOLE", 16, 2.4), -W / 2 + 136, 8, 0.05));
  face.add(at(pinhole("RESET"), -W / 2 + 154, 20, 0)); face.add(at(light("RESET", 12, 2.4), -W / 2 + 154, 8, 0.05));
  const jacks = {};
  ["WAN/LAN 1", "LAN 2", "LAN 3", "LAN 4"].forEach(function (n, k) {
    const j = rj45Jack({ name: n, metal: true, on: [has(live, n), has(live, n)] }); at(j, -W / 2 + 176 + k * 18.5, 20, 0); face.add(j); jacks[n] = j;
    face.add(at(light(n, 16, 2.4), -W / 2 + 176 + k * 18.5, 8, 0.05));
  });
  const pw = terminals(3, 18, 0x2f9a4a, true); at(pw, W / 2 - 24, 15, 0); face.add(named(new THREE.Group().add(pw), "port:9-36VDC", { type: "terminal" }));
  face.add(at(light("9-36VDC", 14, 2.4), W / 2 - 24, 6, 0.05));
  face.add(at(screw(3, 0xb4b7bb), W / 2 - 8, 30, 0.6));
  if (o.cable !== false) ["WAN/LAN 1", "LAN 2", "LAN 3", "LAN 4"].forEach(function (n, k) { if (has(live, n)) patch(g, jacks[n], [[-W / 2 + 176 + k * 18.5, Y0 + 20, D / 2 + 60], [-W / 2 + 190 + k * 18.5, 4, D / 2 + 130], [-W / 2 + 230 + k * 18.5, 4, D / 2 + 300]], 0x2c55b8); });
  named(g, "device:5G router", { type: "cell-router", model: "WX-800", w: W + 68, h: H + Y0, d: D + 30 });
  g.userData.views = { ports: { dir: [0, 0.14, 1], dist: 1.9 } };
  return g;
}
