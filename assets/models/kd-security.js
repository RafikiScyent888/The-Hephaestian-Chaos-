/* =====================================================================
   The Hephaestian Chaos: Building 2's cameras, video recorder, video
   storage, door controller and badge reader, from the owner's third
   photographs (29 December 2026; kept in the private repo's
   hephaestian-chaos/photos/). Built with E4's parts as kd-gear.js is:
   real millimetres, the front facing +Z, sitting on y = 0. Where a
   photograph and the lab differ, the lab wins; each difference is on the
   models' preview page and in the lab's CLAUDE.md. Every port is a named
   group ("port:LAN 1"); a light lit in it is a live link (the viewer's
   lit()), and a cord or wire in it is marked userData.plugged (the
   viewer's plugged()). Serial numbers and MAC addresses are covered.
   ===================================================================== */
import * as THREE from "three";
import { COL, mat, rbox, box, cyl, at, named, text, COVERED, led, rj45Jack, screw, usbA, db9, iecInlet, fanGrille, button } from "./parts.js";
import { rj45Plug, plugInto, cableFrom } from "./cables.js";
import { perforated, label, paintedSteel, rubber, plastic } from "./surface.js";
import { slotHole, sfpCage } from "./office-gear.js";
import { lcd, lit, bracket, light, dark, terminals, BACK, CORD } from "./kd-gear.js";

const V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
/* a lead or a wire along points: a tube */
function tube(pts, r, color, rough) {
  const c = new THREE.CatmullRomCurve3(pts.map(function (p) { return V(p[0], p[1], p[2]); }), false, "centripetal");
  return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(24, Math.ceil(c.getLength() / 3)), r, 10, false), rubber(color));
}
/* a patch cord plugged into a jack, marked for the viewer, out along points (in the root's frame) */
function patch(root, j, pts, color) {
  const p = plugInto(j, rj45Plug({ standard: "T568B", boot: color || CORD, jacket: color || CORD }));
  p.userData.plugged = true; cableFrom(root, p, pts, { straight: 22 }); return p;
}
/* a camera's pigtail end, as E4's domes have: the waterproof RJ45 coupler (LAN, PoE in) on its lead, facing +Z */
function coupler(color) {
  const cp = new THREE.Group(), body = plastic(color || 0x18191c, { rough: 0.45 }), thr = mat(0x232427, { rough: 0.55 });
  cp.add(at(cyl(9.5, 30, body, 32), 0, 0, -15, Math.PI / 2));
  for (let k = 0; k < 6; k++) cp.add(at(new THREE.Mesh(new THREE.TorusGeometry(10.1, 0.55, 6, 32), thr), 0, 0, -1.6 - k * 1.6));
  cp.add(at(cyl(10.6, 6, rubber(0x2a2c2f), 6), 0, 0, -21, Math.PI / 2));
  const j = rj45Jack({ name: "LAN", leds: false }); j.scale.set(0.95, 0.95, 1); at(j, 0, -0.9, -2.2); cp.add(j);
  return { group: cp, jack: j };
}
const glass = function (c) { return new THREE.MeshPhysicalMaterial({ color: c || 0x0c1222, metalness: 0.4, roughness: 0.03, clearcoat: 1, envMapIntensity: 2.2 }); };
/* a lens looking along +Z: its barrel, ring and glass */
function lens(r, depth) {
  const g = new THREE.Group();
  g.add(at(cyl(r + 3, depth, plastic(0x0b0c0e, { rough: 0.25 }), 48), 0, 0, depth / 2, Math.PI / 2));
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(r + 1.2, 0.9, 10, 48), mat(0x3c3f45, { metal: 0.8, rough: 0.25 })), 0, 0, depth + 0.2));
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(r, 48), glass()), 0, 0, depth + 0.3));
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(r * 0.45, 32), glass(0x1b2a4a)), 0, 0, depth + 0.4));
  return g;
}
/* an infrared or white light in its silver cup, facing +Z */
function irLed(r, white) {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(r, 28), mat(0xb9bcc1, { metal: 0.9, rough: 0.22 })), 0, 0, 0));
  g.add(at(new THREE.Mesh(new THREE.CircleGeometry(r * 0.62, 28), new THREE.MeshPhysicalMaterial({ color: white ? 0xf3efe2 : 0x3a1214, roughness: 0.08, clearcoat: 1 })), 0, 0, 0.1));
  return g;
}
const WHITE = 0xf1f1ee, OFFW = 0xe4e5e2, BLK = 0x141517;
const has = function (live, p) { return !!live && live.has(p); };

/* ------------------------------------------------ the outdoor bullet camera */
/* IPC-6200B, as photographed: the white housing with its sun hood reaching past the black face, the lens and four infrared
   lights, the knob on top, IPC-6200B printed on its side, the ball-jointed arm down to a round base with three screw holes,
   and the pigtail out of the base to its coupler. The lab's camera is on its switch's port, PoE class 3: its patch cord is in
   the coupler (o.cable false leaves it out) */
export function bulletCamera(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const white = plastic(WHITE, { rough: 0.34 }), black = plastic(BLK, { rough: 0.35 }), H0 = 118;
  kit.add(at(rbox(78, 74, 180, 16, white), 0, H0, -2));
  kit.add(at(rbox(72, 68, 10, 14, plastic(OFFW, { rough: 0.4 })), 0, H0, -96));
  /* the sun hood: a flat top over the housing and its lips down each side, reaching past the face */
  kit.add(at(rbox(88, 7, 214, 3.4, white), 0, H0 + 40, 10));
  [-1, 1].forEach(function (sd) { kit.add(at(rbox(4, 34, 214, 1.8, white), sd * 43, H0 + 24, 10)); });
  kit.add(at(cyl(5, 8, plastic(0xd8d9d6), 20), 0, H0 + 47, -30));                                                  /* the knob on top */
  kit.add(at(rbox(70, 66, 8, 13, black), 0, H0, 91));
  const L = lens(17, 9); at(L, 0, H0 + 2, 95); kit.add(L);
  [[-24, 20], [24, 20], [-24, -18], [24, -18]].forEach(function (q) { const ir = irLed(4.6); at(ir, q[0], H0 + q[1], 95.1); kit.add(ir); });
  kit.add(at(dark("IPC-6200B", 44, 6.4, { weight: "700" }), -39.15, H0 + 14, 46, 0, -Math.PI / 2, 0));
  /* the arm: the boss under the housing, the ball joint, its clamp and knob, the stem, the base and its screw holes */
  const arm = plastic(0xe7e8e5, { rough: 0.4 });
  kit.add(at(cyl(13, 14, arm, 28), 0, H0 - 43, -14));
  kit.add(at(new THREE.Mesh(new THREE.SphereGeometry(13, 28, 18), arm), 0, 62, -14));
  kit.add(at(rbox(30, 22, 26, 4, arm), 0, 50, -14)); kit.add(at(cyl(5, 10, arm, 16), 18, 52, -14, 0, 0, Math.PI / 2));
  kit.add(at(cyl(10, 30, arm, 24), 0, 28, -14));
  kit.add(at(new THREE.Mesh(new THREE.CylinderGeometry(12, 26, 10, 32), arm), 0, 13, -14));
  kit.add(at(cyl(46, 8, arm, 48), 0, 4, -14));
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + 0.5; kit.add(at(new THREE.Mesh(new THREE.CircleGeometry(3.4, 20), mat(COL.hole, { rough: 1 })), Math.cos(a) * 36, 8.05, -14 + Math.sin(a) * 36, -Math.PI / 2, 0, 0)); }
  /* the pigtail: out of the base to its white coupler, as photographed */
  const C = coupler(0xeeeeea); at(C.group, -118, 10, 66); kit.add(C.group);
  kit.add(tube([[-34, 5, -4], [-70, 4, 6], [-110, 8, 22], [-118, 10, 36]], 2.6, 0xe6e6e2));
  if (o.cable !== false) patch(g, C.jack, [[-120, 6, 136], [-128, 3.05, 210], [-140, 3.05, 330]], o.color);
  named(kit, "device:Outdoor bullet camera", { type: "camera", model: "IPC-6200B" });
  named(g, "device:Outdoor bullet camera", { type: "camera", model: "IPC-6200B", w: 100, h: 170, d: 230 });
  g.userData.views = { front: [-0.85, 0.3, 0.75], back: [0.85, 0.3, -0.75], ports: [-0.5, 0.45, 0.9] };   /* from the front left, as photographed */
  return g;
}

/* ------------------------------------------------ the outdoor turret camera */
/* IPC-6400T, as photographed: the white base with its cable notch, the cradle wrapping the black ball, the ball's dark window
   with the lens and two white lights, the microphone hole, IPC-6400T printed on the base. Its pigtail out of the notch */
export function turretCamera(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const white = plastic(WHITE, { rough: 0.34 }), base = plastic(OFFW, { rough: 0.42 }), black = plastic(BLK, { rough: 0.3 }), V2 = function (x, y) { return new THREE.Vector2(x, y); };
  kit.add(new THREE.Mesh(new THREE.LatheGeometry([V2(0, 0), V2(62, 0), V2(63, 2), V2(63, 15), V2(60, 19), V2(52, 24), V2(0, 24)], 96), base));
  kit.add(at(new THREE.Mesh(new THREE.TorusGeometry(62.6, 0.5, 8, 96), mat(0x8a8c90, { rough: 0.7 })), 0, 15.5, 0, Math.PI / 2));
  kit.add(at(box(16, 7, 6, mat(COL.hole, { rough: 1 })), 0, 3.5, -61));                                          /* the cable notch, at the back */
  /* the cradle: a low ring all round the ball's foot, the shell up its back and sides, open at the front */
  kit.add(new THREE.Mesh(new THREE.LatheGeometry([V2(50, 24), V2(48, 32), V2(45, 40), V2(43.5, 42)], 96), white));
  const sh = new THREE.Mesh(new THREE.SphereGeometry(46, 64, 24, Math.PI / 2 + 0.95, 2 * Math.PI - 1.9, 1.05, 1.55), (function () { const m = white.clone(); m.side = THREE.DoubleSide; return m; })());
  sh.position.y = 66; kit.add(sh);
  /* the ball: its window tilted a little down, the lens, the two lights, the microphone */
  const ballY = 66, ball = new THREE.Mesh(new THREE.SphereGeometry(40, 64, 40), black); ball.position.y = ballY; kit.add(ball);
  const face = new THREE.Group(); face.position.set(0, ballY, 0); face.rotation.x = 0.22; kit.add(face);
  face.add(at(rbox(46, 30, 6, 7, new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: 0.06, clearcoat: 1, metalness: 0.2 })), 0, 4, 37));
  const L = lens(9.5, 4); at(L, 0, 6, 40); face.add(L);
  [-13, 13].forEach(function (x) { const w = irLed(3.4, true); at(w, x, -6, 40.2); face.add(w); });
  face.add(at(new THREE.Mesh(new THREE.CircleGeometry(1.2, 16), mat(COL.hole, { rough: 1 })), 0, 22, 33.6, -0.6, 0, 0));
  const pr = dark("IPC-6400T", 30, 5, { weight: "700" }), pa = 0.72; pr.position.set(Math.sin(pa) * 63.2, 9, Math.cos(pa) * 63.2); pr.rotation.y = pa; kit.add(pr);
  /* the pigtail out of the notch, to its coupler behind */
  const C = coupler(); at(C.group, 70, 10, -120, 0, Math.PI, 0); kit.add(C.group);
  kit.add(tube([[0, 4, -58], [10, 4, -72], [50, 6, -82], [70, 10, -88]], 2.6, 0x1d1e21));
  if (o.cable !== false) patch(g, C.jack, [[72, 6, -220], [90, 3.05, -290], [110, 3.05, -400]], o.color);
  named(kit, "device:Outdoor turret camera", { type: "camera", model: "IPC-6400T" });
  return named(g, "device:Outdoor turret camera", { type: "camera", model: "IPC-6400T", w: 126, h: 106, d: 126 });
}

/* ------------------------------------------------ the PTZ camera */
/* IPC-6800P, as photographed: the white wall bracket (its plate and screw holes, the back box, the arm out and down), the white
   upper housing and its cap, the black turning head with its side drums, the dark window with the zoom lens and three lights
   each side, the clear bubble under it, IPC-6800P printed on the housing. The pigtail out of the back box, down to its coupler */
export function ptzCamera(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const white = plastic(WHITE, { rough: 0.32 }), black = plastic(BLK, { rough: 0.3 }), Z = 230;
  kit.add(at(rbox(112, 176, 8, 6, white), 0, 360, 4));
  [[-38, 70], [38, 70], [-38, -70], [38, -70]].forEach(function (q) { kit.add(at(new THREE.Mesh(new THREE.CircleGeometry(4, 20), mat(COL.hole, { rough: 1 })), q[0], 360 + q[1], 8.1)); });
  kit.add(at(rbox(88, 120, 44, 8, white), 0, 356, 30));
  kit.add(at(box(70, 2, 2, mat(0xc9cac7)), 0, 380, 52.2));
  kit.add(tube([[0, 392, 50], [0, 404, 110], [0, 396, 175], [0, 372, Z], [0, 336, Z]], 22, WHITE));
  kit.children[kit.children.length - 1].material = white;
  kit.add(at(cyl(28, 22, white, 40), 0, 330, Z));
  /* the upper housing: its cap, the body, the seam to the head */
  const cap = new THREE.Mesh(new THREE.SphereGeometry(88, 64, 20, 0, Math.PI * 2, 0, 1.15), white); cap.scale.y = 0.42; cap.position.set(0, 268, Z); kit.add(cap);
  for (let k = 0; k < 3; k++) { const a = k * 2 * Math.PI / 3 + 0.4; kit.add(at(screw(2.6, 0xd5d6d3), Math.cos(a) * 60, 293, Z + Math.sin(a) * 60, -Math.PI / 2, 0, 0)); }
  kit.add(at(cyl(88, 62, white, 64), 0, 237, Z));
  kit.add(at(new THREE.Mesh(new THREE.TorusGeometry(87.6, 1.1, 8, 96), mat(0x5c5e62, { rough: 0.7 })), 0, 206, Z, Math.PI / 2));
  const pr = dark("IPC-6800P", 44, 7, { weight: "700" }), pa = 0.55; pr.position.set(Math.sin(pa) * 88.3, 222, Z + Math.cos(pa) * 88.3); pr.rotation.y = pa; kit.add(pr);
  /* the head: the black ball, the drums either side, the window, the lens, the lights, the bubble under */
  const HY = 150, head = new THREE.Mesh(new THREE.SphereGeometry(80, 64, 40), black); head.position.set(0, HY, Z); kit.add(head);
  [-1, 1].forEach(function (sd) { kit.add(at(cyl(36, 18, black, 40), sd * 76, HY + 6, Z, 0, 0, Math.PI / 2)); kit.add(at(new THREE.Mesh(new THREE.TorusGeometry(34, 1.2, 8, 48), mat(0x2c2e32, { rough: 0.5 })), sd * 85.2, HY + 6, Z, 0, Math.PI / 2, 0)); });
  kit.add(at(rbox(104, 92, 8, 14, new THREE.MeshPhysicalMaterial({ color: 0x07080a, roughness: 0.05, clearcoat: 1, metalness: 0.2 })), 0, HY + 4, Z + 74));
  const L = lens(22, 8); at(L, 0, HY + 2, Z + 77); kit.add(L);
  [-1, 1].forEach(function (sd) { [28, 2, -24].forEach(function (y) { const ir = irLed(7, true); at(ir, sd * 38, HY + y, Z + 78.3); kit.add(ir); }); });
  const bub = new THREE.Mesh(new THREE.SphereGeometry(58, 48, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.05, transparent: true, opacity: 0.32, clearcoat: 1, side: THREE.DoubleSide }));
  bub.position.set(0, HY - 44, Z); kit.add(bub);
  /* the pigtail: out of the back box's underside, down to its coupler */
  const C = coupler(); at(C.group, 40, 150, 62); kit.add(C.group);
  kit.add(tube([[0, 296, 30], [8, 270, 34], [30, 210, 32], [40, 170, 28], [40, 150, 32]], 3, 0x1d1e21));
  if (o.cable !== false) patch(g, C.jack, [[42, 120, 130], [48, 40, 150], [56, 3.05, 200], [70, 3.05, 330]], o.color);
  named(kit, "device:PTZ camera", { type: "camera", model: "IPC-6800P" });
  return named(g, "device:PTZ camera", { type: "camera", model: "IPC-6800P", w: 180, h: 450, d: 320 });
}

/* ------------------------------------------------ rack ears and handles for the deeper units */
function rackEars(g, W, H, D, Y0, finish, slots) {
  [-1, 1].forEach(function (sd) {
    g.add(at(box(21.3, H, 2.4, finish), sd * (W / 2 + 10.65), Y0 + H / 2, D / 2 + 1.2));
    slots.forEach(function (y) { g.add(at(slotHole(10, 6.4), sd * (W / 2 + 12.5), Y0 + y, D / 2 + 2.45)); });
    /* the handle: a black U standing off the ear */
    const hm = plastic(0x161719, { rough: 0.45 }), x = sd * (W / 2 + 6), h = H * 0.62;
    g.add(at(cyl(4.5, h, hm, 16), x, Y0 + H / 2, D / 2 + 24));
    [1, -1].forEach(function (e) { g.add(at(cyl(4.5, 22, hm, 16), x, Y0 + H / 2 + e * h / 2, D / 2 + 13, Math.PI / 2, 0, 0)); });
  });
}

/* ------------------------------------------------ the video recorder */
/* NVR-6432, 2U, as photographed: the front's print, power button, lights, USB 3 and USB 2, the small display, nine drive bays
   three by three behind a perforated door that swings open from the left (open here, as photographed), the ears and handles.
   The back, as photographed: 16 PoE camera ports, LAN 1 and LAN 2, HDMI and VGA, audio in and out, the alarm terminals, two USB 3
   and eSATA, two fans, two power supplies. The photo's print reads NVR-N22; this is the lab's NVR-6432 (64 channels, 32 TB here),
   its display the lab's name. The lab's cameras are on the closet's switches, not on the recorder's own PoE ports: only LAN 1, to
   the switch, is cabled and lit. o.live: the ports with a link; o.name; o.door: how far open the door is (radians) */
export function videoRecorder(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = 438, H = 88, D = 400, Y0 = 4, live = o.live || new Set(["LAN 1"]);
  const body = paintedSteel(0x26292d, { rough: 0.5 }), face = paintedSteel(0x1c1e21, { rough: 0.55 });
  kit.add(at(rbox(W, H, D, 1.4, body), 0, Y0 + H / 2, 0));
  [[-W / 2 + 30, D / 2 - 30], [W / 2 - 30, D / 2 - 30], [-W / 2 + 30, -D / 2 + 30], [W / 2 - 30, -D / 2 + 30]].forEach(function (p) { kit.add(at(cyl(5, Y0, rubber(0x18191b), 20), p[0], Y0 / 2, p[1])); });
  kit.add(at(rbox(W, H, 2.4, 0.8, face), 0, Y0 + H / 2, D / 2 + 1.2));
  rackEars(kit, W, H, D, Y0, body, [14, H - 14]);
  const front = new THREE.Group(); front.name = "panel:Front"; at(front, 0, Y0, D / 2 + 2.45); kit.add(front);
  /* the top strip */
  front.add(at(light("NVR-6432\n64-CHANNEL NETWORK VIDEO RECORDER", 78, 8, { weight: "700", align: "left" }), -168, 79, 0.05));
  const pw = new THREE.Group(); pw.add(at(cyl(4.6, 1.6, mat(0x303338, { metal: 0.6, rough: 0.35 }), 28), 0, 0, 0.8, Math.PI / 2)); pw.add(at(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.35, 6, 24, 5.2), mat(0xd8dbde)), 0, 0, 1.7, 0, 0, -1.0)); at(pw, -92, 80, 0); front.add(named(pw, "button:POWER", { type: "button" }));
  ["PWR", "HDD", "NET", "REC", "ALM"].forEach(function (k, i) { lit(front, -74 + i * 22, 80, k, k === "ALM" ? COL.ledRed : COL.ledGreen, k !== "ALM", light); });
  const u3 = usbA("USB 3", true); at(u3, 52, 80, 0); front.add(u3);
  const u2 = usbA("USB 2", false); at(u2, 72, 80, 0); front.add(u2);
  const d = lcd([o.name || "B2-NVR-1", "RECORDING  HDD OK"], 56, 9.5); at(d, 128, 80, 0.2); front.add(d);
  /* the nine bays: each tray's vents, its latch and release, its light */
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = -143 + c * 143, y = 15 + (2 - r) * 21, b = new THREE.Group(); at(b, x, y, 0); front.add(b);
    b.add(at(rbox(139, 19, 3, 0.8, plastic(0x2a2c30, { rough: 0.5 })), 0, 0, 1.5));
    const pf = perforated(72, 11, { pitch: 2.8, d: 1.4, shape: "slot", material: plastic(0x1a1b1e) }); at(pf, -26, 0, 3.05); b.add(pf);
    b.add(at(rbox(42, 14, 3, 1.5, plastic(r === 0 && c === 0 ? 0x2a8a4a : 0x3a3d42, { rough: 0.45 })), 40, 0, 4.4));
    b.add(at(box(8, 4, 0.6, mat(0x15161a)), 54, 0, 6.1));
    const l = led(COL.ledGreen, true, 0.9); l.userData.role = "HDD " + (r * 3 + c + 1); b.add(at(l, 64.5, 5, 3.2));
  }
  /* the door: perforated steel, its lock, hinged at the left */
  const hinge = new THREE.Group(); at(hinge, -W / 2 + 2, Y0 + 44, D / 2 + 9); hinge.rotation.y = -(o.door == null ? 0.8 : o.door); kit.add(hinge);
  const door = new THREE.Group(); at(door, 76, 0, 0); hinge.add(door);
  door.add(at(rbox(152, 66, 3, 1.2, paintedSteel(0x2b2e32, { rough: 0.5 })), 0, 0, 0));
  const dp = perforated(140, 56, { pitch: 4, d: 2.6, shape: "round", material: paintedSteel(0x1a1c1f) }); at(dp, -2, 0, 1.55); door.add(dp);
  door.add(at(cyl(4.4, 4, mat(0xb9bcc1, { metal: 0.85, rough: 0.3 }), 24), 68, 0, 2.6, Math.PI / 2)); door.add(at(box(4.2, 1, 0.4, mat(0x2a2c30)), 68, 0, 4.7));
  /* the back */
  const back = new THREE.Group(); back.name = "panel:Rear"; at(back, 0, Y0, -D / 2 - 0.02, 0, BACK, 0); kit.add(back);
  bracket(back, -132, 56, 132, "PoE CAMERA PORTS 1-16", light);
  for (let k = 0; k < 16; k++) {
    const top = k % 2 === 0, x = -188 + Math.floor(k / 2) * 16.2, y = top ? 41 : 25, name = "PoE " + (k + 1);
    const j = rj45Jack({ name: name, metal: true, on: [has(live, name), has(live, name)], actColor: COL.ledGreen }); if (!top) j.rotation.z = Math.PI; at(j, x, y, 0); back.add(j);
  }
  ["LAN 2", "LAN 1"].forEach(function (name, i) {
    const j = rj45Jack({ name: name, metal: true, on: [has(live, name), has(live, name)], actColor: COL.ledAmber }); if (i) j.rotation.z = Math.PI; at(j, -46, 41 - i * 16, 0); back.add(j);
    back.add(at(light(name, 14, 2.2), -46, i ? 14 : 52, 0.05));
  });
  const hd = new THREE.Group(); hd.add(at(rbox(16, 6.4, 1.2, 0.6, mat(0xc0c3c7, { metal: 0.8, rough: 0.3 })), 0, 0, 0.6)); hd.add(at(box(13, 3.6, 0.4, mat(0x0d0e10)), 0, 0.3, 1.3)); at(hd, -16, 40, 0); back.add(named(hd, "port:HDMI", { type: "hdmi" }));
  back.add(at(light("HDMI", 12, 2.2), -16, 47, 0.05));
  const vg = db9("VGA"); at(vg, -16, 22, 0); back.add(vg); back.add(at(light("VGA", 12, 2.2), -16, 14.5, 0.05));
  [["AUDIO IN", 40, 0xe8e8e4], ["AUDIO OUT", 22, 0xc42a2a]].forEach(function (q) {
    const a = new THREE.Group(); a.add(at(cyl(4, 5, mat(0xc4c7cb, { metal: 0.85, rough: 0.3 }), 24), 0, 0, 2.5, Math.PI / 2)); a.add(at(cyl(2.4, 5.4, plastic(q[2]), 20), 0, 0, 2.7, Math.PI / 2)); a.add(at(new THREE.Mesh(new THREE.CircleGeometry(1, 12), mat(COL.hole)), 0, 0, 5.45));
    at(a, 8, q[1], 0); back.add(named(a, "port:" + q[0], { type: "rca" })); back.add(at(light(q[0], 18, 2.2), 8, q[1] - 6.6, 0.05));
  });
  const al = terminals(8, 36, 0x2f9a4a, true); at(al, 44, 30, -4); back.add(al);
  back.add(at(light("ALARM IN 1-4 / OUT 1-2  RS-485", 40, 2.2), 44, 40, 0.05));
  [["USB 3 1", 40], ["USB 3 2", 26]].forEach(function (q) { const u = usbA(q[0], true); u.rotation.z = Math.PI / 2; at(u, 78, q[1], 0); back.add(u); });
  const es = new THREE.Group(); es.add(at(rbox(15, 5.6, 1.2, 0.5, mat(0xc0c3c7, { metal: 0.8, rough: 0.3 })), 0, 0, 0.6)); es.add(at(box(12, 2.8, 0.4, mat(0x0d0e10)), 0, 0, 1.3)); at(es, 78, 12, 0); back.add(named(es, "port:eSATA", { type: "esata" }));
  back.add(at(light("eSATA", 12, 2.2), 96, 12, 0.05));
  back.add(at(screw(2.6, 0xb4b7bb), 100, 26, 0.3));
  [10, 58].forEach(function (x) { const f = fanGrille(40, 0x2b2e33); at(f, x, 66, 0.05); back.add(f); [[-17, 17], [17, 17], [-17, -17], [17, -17]].forEach(function (q) { back.add(at(screw(1.6, 0x8a8d92), x + q[0], 66 + q[1], 0.05)); }); });
  [["PSU 1", 64], ["PSU 2", 24]].forEach(function (q) {
    const p = new THREE.Group(); at(p, 170, q[1], 0); back.add(p);
    p.add(at(rbox(74, 36, 2, 0.8, mat(0xa9adb2, { metal: 0.55, rough: 0.4 })), 0, 0, 1));
    const ac = iecInlet(q[0] + " AC IN"); ac.scale.set(0.8, 0.8, 1); at(ac, -18, 0, 2); p.add(ac);
    p.add(at(rbox(9, 14, 3, 1, plastic(0x161719)), 6, 2, 2.6)); p.add(at(box(7, 5.5, 0.8, plastic(0x2a2c30)), 6, 4.6, 4.4));
    const l = led(COL.ledGreen, true, 0.8); l.userData.role = q[0]; p.add(at(l, 16, 10, 2.4));
    p.add(at(light(q[0], 14, 2.4), 24, 10, 2.1));
    p.add(at(cyl(2.6, 24, plastic(0x161719), 12), 31, 0, 6, 0, 0, 0));
  });
  back.add(at(label(["NVR-6432 · 64 CH · 2U", "100-240V~ 50/60Hz 6A x2", "S/N: " + COVERED], { w: 50, h: 12, bg: "#eceae4" }), -96, 9, 0.05));
  /* LAN 1's cord, out along the bench behind */
  const j1 = back.getObjectByName("port:LAN 1");
  if (live.has("LAN 1") && o.cable !== false) patch(g, j1, [[46, Y0 + 2, -D / 2 - 60], [60, 3.05, -D / 2 - 120], [80, 3.05, -D / 2 - 260]], o.color || 0x2c55b8);
  named(kit, "device:Video recorder", { type: "nvr", model: "NVR-6432" });
  return named(g, "device:Video recorder", { type: "nvr", model: "NVR-6432", w: W, h: H, d: D });
}

/* ------------------------------------------------ the video storage */
/* SA-2400, 4U, as photographed: the control strip (power, ID, the warning light, the two network lights, temperature and fan,
   the two-digit display, two USB 3), 24 drive bays four by six, each with its honeycomb vents, latch and two lights, the ears
   and handles. The photo's print reads SA-8400; this is the lab's SA-2400. Its back isn't in the photo: two power supplies, three
   fans, the management port and two 10G SFP+ data ports. Kept for when the lab moves video onto Overlook VMS: nothing shows it yet */
export function videoStorage(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  const W = 438, H = 176, D = 600, Y0 = 4, live = o.live || new Set();
  const body = paintedSteel(0x8f949a, { rough: 0.42 }), face = paintedSteel(0x1c1e21, { rough: 0.55 });
  kit.add(at(rbox(W, H, D, 1.4, body), 0, Y0 + H / 2, 0));
  [[-W / 2 + 30, D / 2 - 30], [W / 2 - 30, D / 2 - 30], [-W / 2 + 30, -D / 2 + 30], [W / 2 - 30, -D / 2 + 30]].forEach(function (p) { kit.add(at(cyl(5, Y0, rubber(0x18191b), 20), p[0], Y0 / 2, p[1])); });
  kit.add(at(rbox(W, H, 2.4, 0.8, face), 0, Y0 + H / 2, D / 2 + 1.2));
  rackEars(kit, W, H, D, Y0, face, [16, H / 2, H - 16]);
  const front = new THREE.Group(); front.name = "panel:Front"; at(front, 0, Y0, D / 2 + 2.45); kit.add(front);
  /* the control strip */
  const sx = -196;
  front.add(at(light("SA-2400\n24-BAY VIDEO\nSTORAGE", 30, 12, { weight: "700", align: "left" }), sx, 162, 0.05));
  const pw = new THREE.Group(); pw.add(at(cyl(5.5, 2, mat(0x303338, { metal: 0.6, rough: 0.35 }), 28), 0, 0, 1, Math.PI / 2)); at(pw, sx - 6, 140, 0); front.add(named(pw, "button:POWER", { type: "button" }));
  const pl = led(COL.ledGreen, true, 0.9); pl.userData.role = "PWR"; front.add(at(pl, sx + 8, 140, 0.4));
  const id = button("ID", 7, 7, 0x2a2c30); at(id, sx - 6, 126, 0); front.add(id);
  const il = led(COL.ledBlue, false, 0.9); il.userData.role = "ID"; front.add(at(il, sx + 8, 126, 0.4));
  [["ALM", COL.ledAmber, false], ["LAN 1", COL.ledGreen, has(live, "DATA 1")], ["LAN 2", COL.ledGreen, has(live, "DATA 2")], ["TEMP", COL.ledGreen, true], ["FAN", COL.ledGreen, true]].forEach(function (q, i) { lit(front, sx - 10, 112 - i * 8, q[0], q[1], q[2], light); });
  front.add(at(rbox(22, 14, 1, 1, mat(0x0b0b0c)), sx - 2, 62, 0.4));
  front.add(at(text("01", 18, 11, { screen: true, bg: "#1a0606", color: "#ff3b30", weight: "700", font: "IBM Plex Mono, Consolas, monospace" }), sx - 2, 62, 0.95));
  [44, 28].forEach(function (y, i) { const u = usbA("USB " + (i + 1), true); at(u, sx - 2, y, 0); front.add(u); });
  /* the bays */
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
    const x = -127 + c * 92, y = 15 + (5 - r) * 27.8, b = new THREE.Group(); at(b, x, y, 0); front.add(b);
    b.add(at(rbox(89, 26, 3, 0.8, plastic(0x2a2c30, { rough: 0.5 })), 0, 0, 1.5));
    const pf = perforated(52, 18, { pitch: 3.6, d: 2.8, shape: "round", material: plastic(0x141517) }); at(pf, -14, 0, 3.05); b.add(pf);
    b.add(at(rbox(18, 22, 3, 1.5, plastic(0x3a3d42, { rough: 0.45 })), 30, 0, 4.4));
    const a = led(COL.ledGreen, true, 0.75), e = led(COL.ledAmber, false, 0.75); a.userData.role = "DISK " + (r * 4 + c + 1); b.add(at(a, 41.5, 5, 3.2)); b.add(at(e, 41.5, -1, 3.2));
  }
  /* the back (not in the photo) */
  const back = new THREE.Group(); back.name = "panel:Rear"; at(back, 0, Y0, -D / 2 - 0.02, 0, BACK, 0); kit.add(back);
  [-120, -40, 40].forEach(function (x) { const f = fanGrille(70, 0x2b2e33); at(f, x, 120, 0.05); back.add(f); });
  const mg = rj45Jack({ name: "MGMT", metal: true, on: [has(live, "MGMT"), has(live, "MGMT")], actColor: COL.ledAmber }); at(mg, -150, 50, 0); back.add(mg);
  back.add(at(light("MGMT", 14, 2.4), -150, 60, 0.05));
  ["DATA 1", "DATA 2"].forEach(function (name, i) { const c = sfpCage(name, { on: [has(live, name), has(live, name)] }); at(c, -110 + i * 22, 50, 0); back.add(c); });
  bracket(back, -99, 62, 44, "10G SFP+", light);
  [["PSU 1", 140], ["PSU 2", 60]].forEach(function (q) {
    const p = new THREE.Group(); at(p, 160, q[1] - 25, 0); back.add(p);
    p.add(at(rbox(84, 70, 2, 0.8, mat(0xa9adb2, { metal: 0.55, rough: 0.4 })), 0, 0, 1));
    const ac = iecInlet(q[0] + " AC IN"); at(ac, -18, 0, 2); p.add(ac);
    const l = led(COL.ledGreen, true, 0.9); l.userData.role = q[0]; p.add(at(l, 22, 20, 2.4)); p.add(at(light(q[0], 16, 2.6), 30, 14, 2.1));
  });
  back.add(at(label(["SA-2400 · 24-BAY VIDEO STORAGE · 4U", "100-240V~ 50/60Hz 8A x2", "S/N: " + COVERED], { w: 70, h: 14, bg: "#eceae4" }), -50, 30, 0.05));
  named(kit, "device:Video storage", { type: "storage", model: "SA-2400" });
  return named(g, "device:Video storage", { type: "storage", model: "SA-2400", w: W, h: H, d: D });
}

/* ------------------------------------------------ the door controller and its badge reader */
/* AXR-8, as photographed: the grey steel cabinet, its door open on the left (the cam lock, the earth wire to the cabinet), the
   green board along the top (terminals all round, the lights, the RJ45 network port, its print), the shelf, the 12 V standby
   battery and the power supply's board (its transformer) under it. The photo's print reads AXR-6; this is the lab's AXR-8, with
   four reader inputs (READER 1 to 4: each +12V, GND, A/D0, B/D1, LED, BZR: a
   terminal that takes either kind of reader. The lab's readers are on OSDP, the register's closed Wiegand findings' fix, so four of
   its six are wired: power and the RS-485 pair; OSDP carries the reader's light and beeper over the pair), four
   lock relays and eight inputs. o.readers: the badge readers wired to it (the first beside it, the rest out of the top); o.live:
   its network port's link */
const WIRES = [0xc62828, 0x1d1e21, 0x2e7d32, 0xf2f2ee];   /* +12V, GND, A, B (the OSDP pair) */
export function doorController(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  buildDoor(kit, g, o);
  named(kit, "device:Door controller", { type: "door-controller", model: "AXR-8" });
  return named(g, "device:Door controller", { type: "door-controller", model: "AXR-8", w: 300, h: 340, d: 86 });
}
/* the cabinet and all in it into kit; what runs out of the frame (the network cord, the other readers' cables) into g */
function buildDoor(kit, g, o) {
  const W = 300, H = 340, D = 86, steel = paintedSteel(0xd5d8da, { rough: 0.42 }), readers = o.readers || ["B2-RDR-01"], live = o.live !== false;
  kit.add(at(box(W, H, 2, steel), 0, H / 2, 1));
  [-1, 1].forEach(function (sd) { kit.add(at(box(2, H, D, steel), sd * (W / 2 - 1), H / 2, D / 2)); kit.add(at(box(W, 2, D, steel), 0, sd > 0 ? H - 1 : 1, D / 2)); });
  /* knockouts: rings in the sides and the top */
  const ko = function (x, y, z, rx, ry) { kit.add(at(new THREE.Mesh(new THREE.RingGeometry(9, 11, 28), mat(0x9a9ea2, { rough: 0.6 })), x, y, z, rx || 0, ry || 0, 0)); };
  [60, 170, 300].forEach(function (y) { ko(W / 2 + 0.05, y, 44, 0, Math.PI / 2); ko(-W / 2 - 0.05, y, 44, 0, -Math.PI / 2); });
  [-30, 28, 86].forEach(function (x) { ko(x, H + 0.05, 44, -Math.PI / 2, 0); });   /* over readers 2 to 4's terminals */
  /* the door, open on its left hinge, the cam lock, the earth wire */
  const hinge = new THREE.Group(); at(hinge, -W / 2, H / 2, D); hinge.rotation.y = -(o.door == null ? 1.95 : o.door); kit.add(hinge);
  const door = new THREE.Group(); at(door, W / 2, 0, 0); hinge.add(door);
  door.add(at(rbox(W, H, 3, 1.4, steel), 0, 0, 1.5));
  door.add(at(box(W - 20, H - 20, 1, paintedSteel(0xcacdcf, { rough: 0.5 })), 0, 0, -0.6));
  const lk = new THREE.Group(); lk.add(at(cyl(9, 6, mat(0xb9bcc1, { metal: 0.85, rough: 0.3 }), 28), 0, 0, 0, Math.PI / 2)); lk.add(at(box(3, 9, 1, mat(0x2a2c30)), 0, 0, 3.1)); at(lk, W / 2 - 22, 20, 3.4); door.add(lk);
  door.add(at(box(14, 34, 3, mat(0xb9bcc1, { metal: 0.85, rough: 0.3 })), W / 2 - 22, 20, -2.6));
  kit.add(tube([[-W / 2 + 28, 60, D + 18], [-W / 2 + 40, 56, D - 4], [-W / 2 + 12, 92, 40], [-W / 2 + 4, 104, 30]], 1.6, 0x4caf50));
  kit.add(at(screw(3, 0xb4b7bb), -W / 2 + 3, 104, 30, 0, Math.PI / 2, 0));
  /* the board */
  const BW = 236, BH = 176, BY = 240, board = new THREE.Group(); at(board, 0, BY, 12); kit.add(board);
  board.add(at(box(BW, BH, 1.6, plastic(0x1b6e36, { rough: 0.5 })), 0, 0, 0));
  [[-BW / 2 + 6, BH / 2 - 6], [BW / 2 - 6, BH / 2 - 6], [-BW / 2 + 6, -BH / 2 + 6], [BW / 2 - 6, -BH / 2 + 6]].forEach(function (q) { kit.add(at(cyl(3, 10, mat(0xc9ccd0, { metal: 0.8, rough: 0.3 }), 12), q[0], BY + q[1], 6, Math.PI / 2)); });
  const silk = function (s, w, h, x, y, a) { board.add(at(light(s, w, h, { weight: "700", align: a }), x, y, 0.85)); };
  silk("AXR-8", 30, 6, -22, 30); silk("NETWORKED ACCESS CONTROLLER", 70, 3.2, -22, 23);
  board.add(at(box(26, 26, 2, plastic(0x141517)), -22, 2, 1.8));
  [[-70, 10, 16, 10], [-70, -14, 16, 10], [26, -20, 14, 9], [50, -20, 10, 7]].forEach(function (q) { board.add(at(box(q[2], q[3], 1.6, plastic(0x141517)), q[0], q[1], 1.6)); });
  /* the readers' terminals along the top, each its own port */
  const tops = [];
  for (let k = 0; k < 4; k++) {
    const name = "READER " + (k + 1), x = -BW / 2 + 30 + k * 58, p = new THREE.Group(); at(p, x, BH / 2 - 10, 0.8); board.add(named(p, "port:" + name, { type: "terminal" }));
    p.add(terminals(6, 44, 0x2f9a4a, true));
    board.add(at(light(name + "  +12 GND A/D0 B/D1 LED BZR", 52, 2.6), x, BH / 2 - 21, 0.85));
    tops.push({ p: p, x: x });
  }
  /* the lock relays along the bottom, the inputs down the left, power on the right */
  for (let k = 0; k < 4; k++) { const x = -BW / 2 + 30 + k * 50, t = terminals(3, 24, 0x2f9a4a, true); at(t, x, -BH / 2 + 10, 0.8); board.add(t); board.add(at(light("LOCK " + (k + 1) + " C NO NC", 34, 2.4), x, -BH / 2 + 21, 0.85)); }
  [30, -20].forEach(function (y, i) { const t = terminals(5, 40, 0x2f9a4a, true); t.rotation.z = Math.PI / 2; at(t, -BW / 2 + 10, y, 0.8); board.add(t); board.add(at(light("IN " + (i * 4 + 1) + "-" + (i * 4 + 4), 18, 2.4), -BW / 2 + 26, y + 22, 0.85)); });
  const pt = terminals(4, 30, 0x2f9a4a, true); pt.rotation.z = Math.PI / 2; at(pt, BW / 2 - 10, -40, 0.8); board.add(pt); board.add(at(light("12V IN / BATT", 26, 2.4), BW / 2 - 30, -60, 0.85));
  /* the lights: power, network, one per reader (lit when wired), the locks */
  const L = ["PWR", "NET", "RDR 1", "RDR 2", "RDR 3", "RDR 4", "LOCK", "ALM"];
  L.forEach(function (k, i) {
    const on = k === "PWR" || (k === "NET" && live) || (/^RDR/.test(k) && +k.slice(4) <= readers.length);
    const l = led(k === "ALM" ? COL.ledRed : k === "LOCK" ? COL.ledAmber : COL.ledGreen, on, 1); l.userData.role = k; board.add(at(l, 36 + i * 10, 46, 1.2));
    board.add(at(light(k, 9, 2.2), 36 + i * 10, 40, 0.85));
  });
  /* the network port, facing out of the cabinet */
  const nj = rj45Jack({ name: "ETHERNET", metal: true, on: [live, live], actColor: COL.ledAmber }); at(nj, 70, 10, 0.8); board.add(nj);
  board.add(at(light("ETHERNET", 16, 2.4), 70, 22, 0.85));
  /* the shelf, the battery, the power supply's board */
  kit.add(at(box(W - 6, 3, 70, steel), 0, 140, 38));
  kit.add(at(rbox(150, 94, 64, 2, plastic(0x141517, { rough: 0.6 })), -60, 49, 38));
  kit.add(at(label(["12V 7Ah", "SEALED LEAD ACID", "RECHARGEABLE"], { w: 50, h: 16, bg: "#2a2c30", color: "#e9eaec" }), -60, 52, 70.1));
  [[-110, 0xc62828], [-96, 0x1d1e21]].forEach(function (q) { kit.add(at(box(6, 4, 8, mat(0xc9ccd0, { metal: 0.8 })), q[0], 98, 30)); });
  kit.add(tube([[-110, 100, 30], [-100, 118, 32], [30, 122, 30], [70, 96, 18]], 1.4, 0xc62828));
  kit.add(tube([[-96, 100, 34], [-86, 114, 36], [40, 118, 34], [78, 96, 18]], 1.4, 0x1d1e21));
  const ps = new THREE.Group(); at(ps, 84, 64, 8); kit.add(ps);
  ps.add(at(box(96, 96, 1.6, plastic(0x1b6e36, { rough: 0.5 })), 0, 0, 0));
  ps.add(at(box(42, 36, 30, mat(0x6b6f74, { metal: 0.5, rough: 0.5 })), -10, -8, 16)); ps.add(at(box(43, 12, 31, mat(0xb46a2a, { metal: 0.6, rough: 0.4 })), -10, -8, 16));
  [[26, 26], [34, 8], [26, -22]].forEach(function (q) { ps.add(at(cyl(5, 14, mat(0x1d1e21, { rough: 0.4 }), 16), q[0], q[1], 8, Math.PI / 2)); });
  ps.add(tube([[30, 40, 2], [36, 80, 8], [30, 120, 14], [24, 134, 16]], 1.4, 0xc62828));   /* 12 V up to the board's power terminal */
  /* the network cord out of the right side, the readers' cables in */
  if (live && o.cable !== false) patch(g, nj, [[W / 2 - 20, BY + 10, 70], [W / 2 + 20, 60, 44], [W / 2 + 70, 3.05, 90], [W / 2 + 110, 3.05, 220]], o.color || 0x2c55b8);
  readers.forEach(function (r, k) {
    if (k >= 4) return;
    const t = tops[k], tx = t.x, ty = BY + BH / 2 - 10, kx = tx;
    /* six conductors out of the terminal's six wire entries, then the jacket; the port is marked wired */
    for (let w = 0; w < 4; w++) { const wx = tx - 22 + 44 / 6 * (w + 0.5); kit.add(tube([[wx, ty - 2.4, 23], [wx, ty - 2.4, 29], [wx + (tx - wx) * 0.4, ty + 4, 34], [tx, ty + 12, 38]], 0.7, WIRES[w])); }
    const mark = new THREE.Group(); mark.userData.plugged = true; mark.userData.reader = r; t.p.add(mark);
    /* the first reader's cable back along the top, behind the others, and down the right wall to the side knockout; the others
       straight up out of the top */
    kit.add(tube(k === 0 ? [[tx, ty + 12, 38], [tx + 14, 334, 26], [40, 334.5, 22], [W / 2 - 12, 333, 24], [W / 2 - 6, 312, 34], [W / 2 + 2, 300, 44]] : [[tx, ty + 12, 38], [kx, 334, 42], [kx, H + 2, 44]], 2.6, 0x9ea3a8));
    if (k > 0) g.add(tube([[kx, H, 44], [kx, H + 120, 44], [kx * 1.1, H + 260, 30]], 2.6, 0x9ea3a8));   /* to its reader, out of the picture */
  });
}

/* PR-300, as photographed: the black reader, its blue light at the top, the contactless mark, its print, the screw covers top and
   bottom, its cable out of the bottom. The lab's PR-300 takes a badge and a PIN, so it has a keypad (the photo's has none) */
export function badgeReader(o = {}) {
  const g = new THREE.Group(), W = 58, H = 164, T = 24, black = plastic(0x17181b, { rough: 0.42 }), face = plastic(0x202226, { rough: 0.35 });
  g.add(at(rbox(W, H, T, 11, black), 0, H / 2, T / 2));
  g.add(at(rbox(W - 10, H - 30, 1.2, 8, face), 0, H / 2 - 4, T + 0.3));
  const bl = led(COL.ledBlue, o.idle !== false, 1); bl.userData.role = "status"; bl.scale.set(15, 1.4, 0.6); g.add(at(bl, 0, H - 30, T + 1));
  [H - 10, 10].forEach(function (y) { g.add(at(new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), mat(0x0d0e10, { rough: 0.8 })), 0, y, T + 0.05)); });
  /* the contactless mark: a card and its waves */
  const ink = mat(0xe9eaec, { rough: 0.5 }), cy = H - 56;
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.6, 6, 24), ink), 0, cy, T + 1.1));
  [1, 2, 3].forEach(function (k) { [-1, 1].forEach(function (sd) { g.add(at(new THREE.Mesh(new THREE.TorusGeometry(4 + k * 4.2, 0.65, 6, 24, 1.3), ink), 0, cy, T + 1.1, 0, 0, sd > 0 ? -0.65 : Math.PI - 0.65)); }); });
  /* the keypad (the lab's: badge and PIN) */
  "123456789*0#".split("").forEach(function (ch, i) {
    const x = (i % 3 - 1) * 14, y = 80 - Math.floor(i / 3) * 11; g.add(at(rbox(11.5, 8.5, 1.6, 1.4, plastic(0x3a3d42, { rough: 0.4 })), x, y, T + 1.2));
    g.add(at(light(ch, 6, 5, { weight: "700" }), x, y, T + 2.05));
  });
  g.add(at(light("PR-300\nPROXIMITY READER", 40, 6, { weight: "700" }), 0, 26, T + 1.05));
  return named(g, "device:Badge reader", { type: "reader", model: "PR-300", w: W, h: H, d: T });
}

/* the door controller with its first badge reader standing beside it, its cable into the cabinet's right side */
export function doorKit(o = {}) {
  const g = new THREE.Group(), kit = new THREE.Group(); g.add(kit);
  buildDoor(kit, g, o);
  const rd = badgeReader(); at(rd, 250, 0, 30, 0, -0.35, 0); kit.add(rd);
  if ((o.readers || ["B2-RDR-01"]).length) kit.add(tube([[248, 6, 24], [214, 4, 20], [180, 80, 30], [152, 300, 44]], 2.6, 0x9ea3a8));
  named(kit, "device:Door controller and badge reader", { type: "door-kit" });
  return named(g, "device:Door controller and badge reader", { type: "door-kit", model: "AXR-8 and PR-300" });
}
