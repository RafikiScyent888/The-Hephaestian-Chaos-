/* the device's 3D model, from E4's rack gear (matched to the owner's photographs of 7 December 2026): the MSW-3900X, the FW-2110 and the
   BR-4200; and Kedalion's own gear (kd-gear.js, from the owner's photographs of 29 December 2026): the MSW-1100, MSW-2900P and
   MSW-4800F, the line's CTL-420 and HMI-700. Each port's light lit where the network has a link. A plain renderer with antialiasing (no post-processing), turned by drag,
   by the arrow keys or by the buttons under it */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as RACK from "../../assets/models/rack-gear.js";
import * as BIZ from "../../assets/models/business-gear.js";
import * as KD from "../../assets/models/kd-gear.js";
import * as SEC from "../../assets/models/kd-security.js";
import * as KB1 from "../../assets/models/kd-b1.js";

const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
/* the model for a device, its ports plugged and lit from the network's links */
export function modelFor(x, up) {
  if (x.kind === "mswitch" && x.sw.layout) {   /* The Hephaestian Chaos: Kedalion's switches, by model; up holds every port with a link */
    const make = { "MSW-1100": KD.oldAccessSwitch, "MSW-2900P": KD.poeSwitch, "MSW-4800F": KD.fibreSwitch }[x.model || x.sub];
    if (make) return make({ live: up, sfp: x.sfp || {} });
  }
  if (x.kind === "mswitch") {
    const plugged = Array.from({ length: 24 }, function (_, i) { return up.has(String(i + 1)); });
    const slots = [1, 2, 3, 4].map(function (k) { return x.sfp && x.sfp["SFP" + k] ? "SFP" + k : null; });   /* an aqua OM3 cord in each slot with a module */
    return RACK.l3Switch({ plugged: plugged, lights: plugged.slice(), sfp: slots.map(function (s) { return s ? 0x2ec4d6 : null; }), sfpLights: slots.map(function (s) { return !!s && up.has(s); }) });
  }
  if (x.kind === "brouter" && x.fw) return RACK.firewall({ plugged: Array.from({ length: 8 }, function (_, i) { return up.has("Gi0/" + i); }) });
  if (x.kind === "brouter") return BIZ.businessRouter({ plugged: Array.from({ length: 10 }, function (_, i) { return up.has("Gi0/" + i); }) });
  if (x.kind === "server") return RACK.rackServer({});
  /* Building 1 (slice 3): Corvus Orbital's satellite kit on the roof and its router in the MDF, from the owner's photographs */
  if (x.kind === "dish") return KB1.satelliteKit({ model: x.sub, cable: up.has("CABLE") });
  if (x.kind === "ont" && x.isp === "isp3") return KB1.satelliteRouter({ live: up });
  return null;
}
export function has3d(x) { return x.kind === "mswitch" || x.kind === "brouter" || x.kind === "server" || x.kind === "dish" || (x.kind === "ont" && x.isp === "isp3"); }
/* a production line's controller and operator panel, side by side (the closet's page) */
export function lineModel(line) { return KD.lineKit({ line: line, plc: { lit: true }, hmi: { lit: true } }); }
/* a desk phone, its screen the phone's own (o: ext, name, ip, lan, pc); the phone system and the wireless controller in the MDF's rack */
export function phoneModel(o) { return KD.deskPhone(o); }
export function mdfPairModel(o) { return KD.voiceWireless(o); }
/* Building 1's flight operations (slice 4), from the owner's photographs: a ground control station (GCS-910), its screen naming the roof
   antenna its RF port is cabled to; the roof's two drone link antennas (Harrowgate's), their leads down to the stations */
export function flightModel(kind, o) {
  if (kind === "gcs") return KB1.groundControlStation(o || {});
  if (kind === "dla480") return KB1.droneLinkAntenna({ model: "DLA-480" });
  if (kind === "dla250") return KB1.droneLinkAntenna({});
  return null;
}
/* The Hephaestian Chaos: a closet's cameras, its video recorder, its door controller and badge reader (kd-security.js; the ceiling
   dome is E4's, its cable's flag the camera's own name) */
export function securityModel(kind, o) {
  if (kind === "dome") { const m = BIZ.ceilingDome({ status: "on", flag: [o.name, o.where || "PRODUCTION FLOOR"] }); m.userData.views = { front: [0.15, -0.42, 1], back: [-0.15, -0.42, -1], ports: { dir: [0.25, 0.85, 0.75], at: [100, 26, 10], dist: 2.4 } }; return m; }
  const make = { bullet: SEC.bulletCamera, turret: SEC.turretCamera, ptz: SEC.ptzCamera, nvr: SEC.videoRecorder, door: SEC.doorKit, storage: SEC.videoStorage }[kind];
  return make ? make(o || {}) : null;
}

export function mount(holder, x, up, made) {
  const canvas = document.createElement("canvas"); canvas.className = "m3d"; canvas.tabIndex = 0;
  canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "3D model of " + x.label + " (" + (x.model || x.sub) + "). Drag, or use the arrow keys, to turn it; the list beside it says what it shows.");
  holder.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true }); }
  catch (e) { canvas.remove(); holder.insertAdjacentHTML("beforeend", '<p class="note">This browser can&rsquo;t draw 3D (WebGL is off). The list says what the model shows.</p>'); return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x2a2d31);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff3e4, 2.2); key.position.set(300, 500, 600); scene.add(key);
  const fill = new THREE.DirectionalLight(0xe6eeff, 0.6); fill.position.set(-400, 200, -500); scene.add(fill);
  let model = made || modelFor(x, up); scene.add(model);
  let c, r, sz;
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 1, 100);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = !reduced(); controls.listenToKeyEvents(canvas);
  /* frame the model's first child (its body, without the cords running away) */
  const frame = function () { const body = model.children[0] || model, box = new THREE.Box3().setFromObject(body); c = box.getCenter(new THREE.Vector3()); sz = box.getSize(new THREE.Vector3()); r = sz.length() / 2; camera.near = r / 50; camera.far = r * 40; camera.updateProjectionMatrix(); controls.target.copy(c); };
  frame();
  const VIEWS = { front: [0.15, 0.32, 1], back: [-0.15, 0.32, -1], ports: [0, 0.05, 1] };
  const look = function (v) { const V = Object.assign({}, VIEWS, model.userData.views || {}), q0 = V[v] || V.front, q = Array.isArray(q0) ? { dir: q0 } : q0, d = new THREE.Vector3().fromArray(q.dir).normalize();   /* an array is a direction alone (an array's own .at is a method, never a point) */   /* a model may set its own views (a ceiling camera, seen from below) */ const t = Math.tan(camera.fov * Math.PI / 360), fit = Math.max(sz.y / 2 / t, sz.x / 2 / (t * camera.aspect)) * 1.12 + sz.z / 2;   /* a tall model (a camera on its bracket) backs off until it fits */
    const at = q.at ? new THREE.Vector3().fromArray(q.at) : c;   /* a model's own view may look at a point of its own (a dome's coupler, above the ceiling) */
    camera.position.copy(at).addScaledVector(d, q.dist ? r * q.dist : v === "ports" ? r * 1.55 : Math.max(r * 2.35, fit)); controls.target.copy(at); controls.update(); dirty = true; };
  let dirty = true, alive = true;
  const size = function () { const w = holder.clientWidth || 640, h = Math.round(w * 0.5); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true; };
  controls.addEventListener("change", function () { dirty = true; });
  window.addEventListener("resize", size);
  const loop = function () { if (!alive || !canvas.isConnected) { alive = false; renderer.dispose(); return; } controls.update(); if (dirty) { dirty = false; renderer.render(scene, camera); } requestAnimationFrame(loop); };
  size(); look("front"); requestAnimationFrame(loop);
  return {
    look: look,
    turn: function (deg) { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180); camera.position.copy(controls.target).add(off); controls.update(); dirty = true; },
    zoom: function (f) { const off = camera.position.clone().sub(controls.target).multiplyScalar(f); camera.position.copy(controls.target).add(off); controls.update(); dirty = true; },
    frames: function () { return renderer.info.render.frame; },
    /* The Hephaestian Chaos: show another model in the same view (the closet's security gear), the old one's buffers freed */
    swap: function (m, x2) {
      scene.remove(model); model.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      model = m; scene.add(model); frame(); look("front");
      if (x2) canvas.setAttribute("aria-label", "3D model of " + x2.label + " (" + x2.model + "). Drag, or use the arrow keys, to turn it; the list beside it says what it shows.");
    },
    model: function () { return model.name; },
    /* the ports with a plug in them, or wires (kd-security.js marks a terminal's), and every light with a role, on or off */
    plugged: function () { const s = []; model.traverse(function (o) { if (!/^port:/.test(o.name)) return; let p = false; o.traverse(function (k) { if ((k.userData && k.userData.plugged) || /^plug:/.test(k.name)) p = true; }); if (p) s.push(o.name.slice(5)); }); return s; },
    roles: function () { const s = {}; model.traverse(function (o) { if (o.userData && o.userData.kind === "led" && o.userData.role) s[o.userData.role] = !!o.userData.on; }); return s; },
    /* for the checks: every port the model has, and the ones with a light lit */
    ports: function () { const s = []; model.traverse(function (o) { if (/^port:/.test(o.name)) s.push(o.name.slice(5)); }); return s; },
    lit: function () { const s = []; model.traverse(function (o) { if (!/^port:/.test(o.name)) return; let on = false; o.traverse(function (k) { if (k.userData && k.userData.kind === "led" && k.userData.on) on = true; }); if (on) s.push(o.name.slice(5)); }); return s; }
  };
}
