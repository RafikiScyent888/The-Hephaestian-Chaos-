/* the device's 3D model, from E4's rack gear (matched to the owner's photographs of 7 December 2026): the MSW-3900X, the FW-2110 and the
   BR-4200, each port's light lit where the network has a link. A plain renderer with antialiasing (no post-processing), turned by drag,
   by the arrow keys or by the buttons under it */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import * as RACK from "../../assets/models/rack-gear.js";
import * as BIZ from "../../assets/models/business-gear.js";

const reduced = function () { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
/* the model for a device, its ports plugged and lit from the network's links */
export function modelFor(x, up) {
  if (x.kind === "mswitch" && x.sw.layout) {   /* no photographs of this model yet: the MSW-3900X stands in, every light dark (the page says so) */
    const none = Array.from({ length: 24 }, function () { return false; });
    return RACK.l3Switch({ plugged: none, lights: none, sfp: [null, null, null, null], sfpLights: [false, false, false, false] });
  }
  if (x.kind === "mswitch") {
    const plugged = Array.from({ length: 24 }, function (_, i) { return up.has(String(i + 1)); });
    const slots = [1, 2, 3, 4].map(function (k) { return x.sfp && x.sfp["SFP" + k] ? "SFP" + k : null; });   /* an aqua OM3 cord in each slot with a module */
    return RACK.l3Switch({ plugged: plugged, lights: plugged.slice(), sfp: slots.map(function (s) { return s ? 0x2ec4d6 : null; }), sfpLights: slots.map(function (s) { return !!s && up.has(s); }) });
  }
  if (x.kind === "brouter" && x.fw) return RACK.firewall({ plugged: Array.from({ length: 8 }, function (_, i) { return up.has("Gi0/" + i); }) });
  if (x.kind === "brouter") return BIZ.businessRouter({ plugged: Array.from({ length: 10 }, function (_, i) { return up.has("Gi0/" + i); }) });
  if (x.kind === "server") return RACK.rackServer({});
  return null;
}
export function has3d(x) { return x.kind === "mswitch" || x.kind === "brouter" || x.kind === "server"; }

export function mount(holder, x, up) {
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
  const model = modelFor(x, up); scene.add(model);
  const body = model.children[0] || model, box = new THREE.Box3().setFromObject(body), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2;
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, r / 50, r * 40);
  const controls = new OrbitControls(camera, canvas); controls.enableDamping = !reduced(); controls.listenToKeyEvents(canvas); controls.target.copy(c);
  const VIEWS = { front: [0.15, 0.32, 1], back: [-0.15, 0.32, -1], ports: [0, 0.05, 1] };
  const look = function (v) { const d = new THREE.Vector3().fromArray(VIEWS[v] || VIEWS.front).normalize(); camera.position.copy(c).addScaledVector(d, r * (v === "ports" ? 1.55 : 2.35)); controls.target.copy(c); controls.update(); dirty = true; };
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
    frames: function () { return renderer.info.render.frame; }
  };
}
