// Interactive 3D model of the banker, built from the team's CAD file (assets/banker.glb).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PARTS } from './assets/parts.js';

const $ = id => document.getElementById(id);
const stage = $('stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700;
const BUTTONS = ['bRun', 'bExplode', 'bReset', 'bElec', 'bWires', 'bIso', 'bIntake'];

function fail(msg) {
  $('load').innerHTML = `<div>${msg}</div>`;
  BUTTONS.forEach(id => $(id) && ($(id).disabled = true));
}

/* ---------- What each electronic part is and how we use it ----------
   k matches the part's key in assets/parts.js. A photo shows on the card if
   images/parts/<k>.jpg (or .png/.webp) exists. */
const INFO = {
  "mega": {"t": "Arduino Mega 2560", "what": "The board that runs everything. The CAD shows an Uno-sized board, but the real build uses an Elegoo Mega 2560.", "use": "It runs the menus, figures out which bills to pay, steps all three motors, and reads the keypad, Pass GO button, home switch and gap sensor.", "pins": "54 digital pins, 16 analog"},
  "expander": {"t": "MCP23017 I/O expander", "what": "A chip that adds 16 extra pins over I²C.", "use": "It was part of our original Uno plan. The Mega has plenty of pins, so we don't actually use it anymore. It's just still in the CAD."},
  "drv-car": {"t": "Carousel motor driver", "what": "A ULN2003 driver board. It switches the 5 V current for one stepper, and the four little LEDs show which coil is on.", "use": "Steps the carousel motor so the right compartment lines up over the roller.", "pins": "IN1–IN4 on A12–A15 (provisional)"},
  "drv-lift": {"t": "Lift motor driver", "what": "A ULN2003 driver board that switches the 5 V current for one stepper.", "use": "Steps the lift motor, which turns the pinion that moves the cradle up and down.", "pins": "IN1–IN4 on A0–A3"},
  "drv-roll": {"t": "Output roller driver", "what": "A ULN2003 driver board that switches the 5 V current for one stepper.", "use": "Steps the motor that spins the roller and pushes each bill out.", "pins": "IN1–IN4 on D30–D33 (provisional)"},
  "drv-in": {"t": "Input motor driver (cut)", "what": "A ULN2003 driver board.", "use": "Would've run the input roller. It got cut along with the rest of the intake."},
  "jst": {"t": "Motor plug", "what": "The 5-wire JST plug that comes on every 28BYJ-48.", "use": "Connects a motor to its driver board."},
  "splitter": {"t": "Lever-nut splitter", "what": "A lever connector that splits one wire into a few.", "use": "Shares the 5 V motor supply between the driver boards. One handles positive and one handles ground, and the ground side also runs to the Arduino's GND."},
  "keypad": {"t": "4 × 4 keypad", "what": "A 16-key membrane keypad. The CAD just has a stand-in shape.", "use": "This is where you type how much you want. # confirms, * deletes, D goes back.", "pins": "Rows A4–A7, columns A8–A11"},
  "lcd": {"t": "16 × 2 LCD", "what": "A two-line character display wired in 4-bit mode. The CAD just has a stand-in shape.", "use": "Shows the menu, the amount you're typing, and \"Take your cash!\"", "pins": "RS D12, E D11, data D22–D25"},
  "gobutton": {"t": "Pass GO button", "what": "A push button.", "use": "One press pays out your $200 for passing GO.", "pins": "D10, internal pull-up"},
  "gap": {"t": "IR gap sensor", "what": "An infrared emitter and receiver facing each other across the bill's path.", "use": "When a bill goes through, it breaks the beam, so the Arduino knows it actually made it out.", "pins": "D3"},
  "magswitch": {"t": "Magnetic home switch", "what": "A magnet sensor on a little post under the carousel.", "use": "It triggers when the carousel's magnet passes over it. That's how we know where home is.", "pins": "D35, plus 5 V and GND"},
  "magnet": {"t": "Carousel home magnet", "what": "A toonie-sized magnet stuck to the carousel.", "use": "Trips the home switch underneath once every spin."},
  "motor-car": {"t": "Carousel motor", "what": "A 28BYJ-48 geared stepper motor (5 V).", "use": "Sits under the hub and spins the carousel through the direct-drive coupler."},
  "motor-lift": {"t": "Lift motor", "what": "A 28BYJ-48 geared stepper motor (5 V).", "use": "Turns the pinion that moves the cradle up and down."},
  "motor-roll": {"t": "Output roller motor", "what": "A 28BYJ-48 geared stepper motor (5 V).", "use": "Spins the output roller through the coupler on the roller's axle."},
  "motor-in": {"t": "Input motor (cut)", "what": "A 28BYJ-48 geared stepper motor.", "use": "Would've turned the input roller. Cut with the rest of the intake."},
  "colour": {"t": "Colour sensor (cut)", "what": "A colour sensor board with two white LEDs.", "use": "The plan was to read each incoming bill's colour to figure out what it's worth. Cut with the intake."},
  "wire-usb": {"t": "USB power cable", "use": "Runs from the Anker power bank on the side to the Arduino."},
  "wire-feed": {"t": "Motor power feed", "use": "Brings 5 V from the power bank to the lever-nut splitters that feed the motor drivers."},
  "wire-gnd": {"t": "Ground jumper", "use": "Ties the motor supply's ground to the Arduino's GND. Without it, the driver boards won't respond."},
  "wire-motor": {"t": "Motor lead", "use": "Connects a stepper to its driver, with some slack so moving parts don't yank on it."},
  "wire-sensor": {"t": "Sensor harness", "use": "Carries power and the signal between a sensor and the Arduino."},
  "wire-i2c": {"t": "I²C harness", "use": "Hooks the Arduino up to the old I/O expander from the Uno plan."},
  "wire-power": {"t": "Driver power wires", "use": "Brings 5 V and ground from the splitters to a driver board."},
  "wire-signal": {"t": "Driver signal harness", "use": "Carries the four step signals from the Arduino to a driver board."},
};

/* ---------- Short descriptions for the mechanical parts ---------- */
const DESC = [
  [/^Carousel Tray/, "One of the seven compartments, one for each kind of bill. You load the bills by hand."],
  [/^Carousel gate/, "Blocks the front of the compartment so bills don't fly out while the carousel spins. The arms on the lift cradle push it up to let a bill through."],
  [/gate arm/, "Rides up with the lift cradle and pushes the compartment's gate open as the roller comes up."],
  [/hub/, "The hub all seven compartments lock into. The carousel motor turns it from underneath."],
  [/direct-drive carousel coupler/, "Connects the carousel motor's shaft straight to the hub."],
  [/Rotating bearing/, "Spins with the carousel on top of the fixed bearing plate."],
  [/Fixed bearing|Bearing pedestal/, "Holds the carousel up and lets it spin smoothly."],
  [/Payout lift cradle/, "Holds the output roller. The lift pushes it up through a slot in the compartment's floor to reach the bills, then drops it before the carousel spins."],
  [/Payout lift pinion/, "The gear of the rack and pinion that moves the cradle up and down."],
  [/O-ring/, "A rubber O-ring that grips the bottom bill."],
  [/Payout roller/, "Part of the output roller, which pushes out one bill at a time."],
  [/guide rail/, "Keeps the cradle moving straight up and down."],
  [/receiving tray/, "Where your cash lands."],
  [/Cassette/, "The housing around the payout mechanism, see-through here so you can look inside."],
  [/payout axle coupler/, "Connects the roller motor's shaft to the roller's axle."],
  [/pinion journal/, "Holds up the end of the pinion shaft."],
  [/^Base_/, "One tile of the base. We split it into a 3 × 3 grid so each piece fits on the printer."],
  [/electronics carrier|driver carrier/, "A removable tray for circuit boards, so we can pull them out to work on them."],
  [/splitter saddle/, "Holds the lever-nut splitters in place."],
  [/tie-down/, "A rail for tying down the carousel motor's cable."],
  [/Magnet switch post/, "Holds the home switch just under the carousel."],
  [/Sloped UI panel/, "The sloped control panel that faces the players."],
  [/Input Tray/, "Where players would've fed in their bills."],
  [/[Ii]nput [Rr]oller|roller gear|motor gear/, "Part of the input roller that would've pulled bills in."],
  [/Colour_Board|wiring upright/, "A mount for the intake electronics."],
];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  fail("The 3D view isn't available on this device.");
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3d5a48, 0.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(260, 620, 380);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -380, right: 380, top: 380, bottom: -380, near: 50, far: 1600 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: 0.16 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const camera = new THREE.PerspectiveCamera(35, 1, 5, 8000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 60;
  controls.maxDistance = 2000;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.autoRotate = !reduce;
  controls.autoRotateSpeed = 0.7;
  // On mouse devices, wheel-zoom only after clicking into the model, so the page still scrolls.
  const touch = matchMedia('(pointer: coarse)').matches;
  if (!touch) {
    controls.enableZoom = false;
    renderer.domElement.addEventListener('pointerdown', () => (controls.enableZoom = true));
    renderer.domElement.addEventListener('pointerleave', () => (controls.enableZoom = false));
    $('hint').textContent = 'Drag to turn · click a part, then scroll to zoom';
  }
  let idleTimer;
  const pauseSpin = () => { controls.autoRotate = false; clearTimeout(idleTimer); };
  const resumeSpinLater = () => { clearTimeout(idleTimer); if (!reduce) idleTimer = setTimeout(() => (controls.autoRotate = true), 9000); };
  controls.addEventListener('start', () => { pauseSpin(); $('hint').hidden = true; });
  controls.addEventListener('end', resumeSpinLater);

  // ---------- materials ----------
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide, ...o });
  const M = {
    ivory: std(0xf3ecda, { roughness: 0.7 }),
    gold: std(0xd4a531, { metalness: 0.85, roughness: 0.28 }),
    gate: std(0xe8c547, { metalness: 0.35, roughness: 0.35 }),
    silver: std(0xc9ced4, { metalness: 0.9, roughness: 0.3 }),
    rubber: std(0x1d1f21, { roughness: 0.9 }),
    pcb: std(0x1b6f8a, { roughness: 0.5 }),
    pcbBlue: std(0x1f4ea1, { roughness: 0.5 }),
    driver: std(0x2e6b3f, { roughness: 0.5 }),
    white: std(0xf4f4f2),
    dark: std(0x262c2f, { roughness: 0.6 }),
    lever: std(0xf08a24, { roughness: 0.5 }),
    panel: std(0x1f2a24, { roughness: 0.6 }),
    lcd: std(0x9ccc45, { emissive: 0x4f7a12, emissiveIntensity: 0.5 }),
    red: std(0xd9252c, { roughness: 0.4 }),
    base: std(0x155e3b, { roughness: 0.75 }),
    carrier: std(0xcfe5d3, { roughness: 0.7 }),
    wireRed: std(0xc62828), wireBlack: std(0x222222), wireBlue: std(0x2d6f8f), wireGrey: std(0x5b6269),
    glass: std(0xfbf8ef, { transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.2 }),
    ghost: std(0x8fb0d9, { transparent: true, opacity: 0.14, depthWrite: false }),
    iso: std(0xc9d6ce, { transparent: true, opacity: 0.07, depthWrite: false }),
    cut: std(0xe5735a, { roughness: 0.5 }),
  };
  const FADED = new Set([M.glass, M.ghost, M.iso]);
  const BILL = [0xf6f3ea, 0xf4b3cc, 0xf6e27a, 0xa7d9a2, 0x9cc2ec, 0xe9d6ab, 0xf5b06f];
  const VALS = [1, 5, 10, 20, 50, 100, 500];
  const GROUPS = {
    carousel: ['Carousel', '#1f9e55'], payout: ['Payout mechanism', '#a5741b'], motor: ['Motor', '#5d6873'],
    electronics: ['Electronics', '#1f4ea1'], sensor: ['Sensor', '#2b8fc2'], wire: ['Wiring', '#c62828'],
    ui: ['Control panel', '#d9711c'], frame: ['Frame', '#0f5a39'], intake: ['Cut: bill intake', '#7d7d7d'],
  };
  const trayIndex = n => { const m = n.match(/^Carousel Tray 1(?: \((\d)\))?$/); return m ? (m[1] ? +m[1] - 1 : 0) : -1; };

  function materialFor(p) {
    const n = p.name;
    if (p.i) return M.cut;
    if (/O-ring/.test(n)) return M.rubber;
    switch (p.g) {
      case 'carousel': {
        const t = trayIndex(n);
        if (t >= 0) return std(BILL[t], { roughness: 0.6 });
        return /gate/.test(n) ? M.gate : /magnet/.test(n) ? M.silver : M.ivory;
      }
      case 'payout':
        return /Cassette/.test(n) ? M.glass : /receiving tray/.test(n) ? M.ivory : /axle$|guide rail|spacer/.test(n) ? M.silver : M.gold;
      case 'motor': return M.silver;
      case 'wire':
        return /ground|GND/i.test(n) ? M.wireBlack : /positive|power|feed/i.test(n) ? M.wireRed : /USB/.test(n) ? M.wireGrey : M.wireBlue;
      case 'ui': return /Numpad/.test(n) ? M.dark : /LCD/.test(n) ? M.lcd : /Button/.test(n) ? M.red : M.panel;
      case 'sensor': return /PCB/.test(n) ? M.pcbBlue : M.dark;
      case 'electronics':
        return /Uno R3 PCB/.test(n) ? M.pcb : /ULN2003/.test(n) ? M.driver : /JST|cable plug/.test(n) ? M.white : /LS9691/.test(n) ? M.lever : /USB-B connector/.test(n) ? M.silver : M.dark;
      default:
        return /^Base_/.test(n) ? M.base : /carrier|saddle|tie-down/.test(n) ? M.carrier : M.ivory;
    }
  }
  function nice(p) {
    const n = p.name;
    let m;
    if (p.k && INFO[p.k] && (p.e || p.w || p.g === 'motor' || p.k === 'magnet')) return INFO[p.k].t;
    if ((m = n.match(/^Carousel Tray 1(?: \((\d)\))?$/))) return `Carousel compartment ${m[1] || 1}`;
    if ((m = n.match(/^Carousel gate (\d)/))) return `Compartment gate ${m[1]}`;
    if ((m = n.match(/gate arm ([LR])/))) return `Gate arm (${m[1] === 'L' ? 'left' : 'right'})`;
    if (/^Base_/.test(n)) return 'Base tile';
    if (/Cassette/.test(n)) return 'Payout housing';
    if (/Sloped UI/.test(n)) return 'Control panel';
    return n.replace(/ \(\d\)$/, '').replace(/ envelope| placeholder/g, '').replace(/_/g, ' ');
  }
  function describe(p) {
    const d = (DESC.find(([r]) => r.test(p.name)) || [0, ''])[1];
    return p.i ? 'We cut this for the demo. ' + (d || 'Part of the bill intake.') : d;
  }

  // ---------- part photos (optional files in images/parts/) ----------
  const photoCache = new Map();
  // A specific photo wins (drv-lift.jpg); otherwise all drivers share uln2003.jpg and all motors stepper.jpg.
  function partPhoto(k) {
    if (photoCache.has(k)) return photoCache.get(k);
    const names = [k, k.startsWith('drv-') ? 'uln2003' : k.startsWith('motor-') ? 'stepper' : null].filter(Boolean);
    const files = names.flatMap(n => ['jpg', 'png', 'webp'].map(x => `images/parts/${n}.${x}`));
    const pr = new Promise(res => {
      const next = i => {
        if (i >= files.length) return res(null);
        const im = new Image();
        im.onload = () => res(im.src);
        im.onerror = () => next(i + 1);
        im.src = files[i];
      };
      next(0);
    });
    photoCache.set(k, pr);
    return pr;
  }

  // ---------- load ----------
  const byNode = new Map(PARTS.map(p => [p.n, p]));
  const LIFT = /Payout lift cradle|Payout roller|Printable payout axle coupler|gate arm/;
  const parts = [];
  let model, wrap, carGroup, liftGroup, bill, ready = false;
  const trayAngles = [], gates = [];
  let payoutAngle = 0, axis = new THREE.Vector3(), billPath = { r0: 130, r1: 220, z0: 46, z1: 14 };
  let carRot = 0, liftZ = 0, explodeT = 0;
  const LIFT_MM = 10, GATE_GAP = 3;
  const state = { elec: true, wires: true, iso: false, intake: false };

  function onModel(gltf) {
    model = gltf.scene;
    wrap = new THREE.Group();
    wrap.add(model);
    scene.add(wrap);
    model.updateMatrixWorld(true); // wrap isn't rotated yet, so world space = CAD space here

    // 1. name every mesh and measure it in CAD space (mm, Z up)
    const meshes = [];
    model.traverse(o => { if (o.isMesh) meshes.push(o); });
    const all = new THREE.Box3();
    for (const mesh of meshes) {
      const info = byNode.get(mesh.name) || byNode.get(mesh.parent?.name) || { name: 'Part', g: 'frame' };
      mesh.userData = { ...info };
      mesh.geometry.computeBoundingBox();
      const b = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
      mesh.userData.box = b;
      mesh.userData.c = b.getCenter(new THREE.Vector3());
      all.union(b);
    }

    // 2. key positions, taken from the parts themselves
    const find = re => meshes.find(m => re.test(m.userData.name));
    const hub = find(/hub/i), roller = find(/^Payout roller$/i), outTray = find(/receiving tray/i);
    if (hub) axis.set(hub.userData.c.x, hub.userData.c.y, 0);
    const flat = v => Math.hypot(v.x - axis.x, v.y - axis.y);
    const trayFloor = Math.min(...meshes.filter(m => trayIndex(m.userData.name) >= 0).map(m => m.userData.box.min.z));
    if (roller) {
      const rc = roller.userData.c;
      payoutAngle = Math.atan2(rc.y - axis.y, rc.x - axis.x);
      billPath.r0 = flat(rc) - 12;
    }
    if (isFinite(trayFloor)) billPath.z0 = trayFloor + 2;
    if (outTray) {
      billPath.r1 = flat(outTray.userData.c);
      billPath.z1 = outTray.userData.box.min.z + 3;
    } else billPath.r1 = billPath.r0 + 90;

    // 3. moving groups: the carousel turns about its hub, the lift rides up and down
    carGroup = new THREE.Group();
    carGroup.position.copy(axis);
    liftGroup = new THREE.Group();
    model.add(carGroup, liftGroup);
    model.updateMatrixWorld(true);
    for (const mesh of meshes) {
      const p = mesh.userData;
      p.solid = materialFor(p);
      mesh.receiveShadow = true;
      const ang = Math.atan2(p.c.y - axis.y, p.c.x - axis.x);
      const t = trayIndex(p.name);
      if (t >= 0) trayAngles[t] = ang;
      if (/^Carousel gate/.test(p.name)) gates.push(mesh);
      if (p.g === 'carousel') carGroup.attach(mesh);
      else if ((p.g === 'payout' && LIFT.test(p.name)) || p.k === 'motor-roll') liftGroup.attach(mesh);
      parts.push(mesh);
    }
    for (const g of gates) g.userData.ang = Math.atan2(g.userData.c.y - axis.y, g.userData.c.x - axis.x);
    if (!parts.some(m => m.userData.i)) $('bIntake').hidden = true;

    // 4. pull-apart directions (x, y spread out, z lifts)
    const mid = all.getCenter(new THREE.Vector3());
    for (const m of parts) {
      const c = m.userData.c;
      m.userData.p0 = m.position.clone();
      m.userData.off = new THREE.Vector3((c.x - mid.x) * 0.45, (c.y - mid.y) * 0.45, (c.z - all.min.z) * 1.7);
    }
    // the demo bill
    bill = new THREE.Mesh(new THREE.BoxGeometry(80, 38, 0.8), std(0xffffff, { roughness: 0.8 }));
    bill.visible = false;
    bill.castShadow = true;
    model.add(bill);

    wrap.rotation.x = -Math.PI / 2; // CAD is Z-up, three.js is Y-up
    wrap.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wrap);
    const ctr = box.getCenter(new THREE.Vector3());
    wrap.position.set(-ctr.x, -box.min.y, -ctr.z);
    radius = box.getSize(new THREE.Vector3()).length() / 2;
    height = box.max.y - box.min.y;
    applyLook();
    resetView(false);
    $('load').hidden = true;
    $('hint').hidden = false;
    setTimeout(() => ($('hint').hidden = true), 6000);
    ready = true;
    window.__banker = { camera, parts, renderer, THREE };
  }

  // Load the model. data-model on #stage can point at the .glb, or at a .json holding it as base64.
  const progress = (loaded, total) => {
    const pct = total ? Math.round((loaded / total) * 100) : null;
    $('loadbar').style.width = (pct ?? Math.min(95, loaded / 12000)) + '%';
    $('loadpct').textContent = pct != null ? ` ${pct}%` : ` ${(loaded / 1e6).toFixed(1)} MB`;
  };
  const loadFail = () => fail("Couldn't load the 3D model. Try refreshing the page.");
  const src = stage.dataset.model || 'assets/banker.glb';
  const loader = new GLTFLoader();
  if (src.endsWith('.json')) {
    (async () => {
      const res = await fetch(src);
      if (!res.ok) throw new Error(res.status);
      const total = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader();
      const chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        progress(got, total);
      }
      const text = await new Blob(chunks).text();
      const bin = Uint8Array.from(atob(JSON.parse(text).glb), c => c.charCodeAt(0));
      loader.parse(bin.buffer, '', onModel, loadFail);
    })().catch(loadFail);
  } else {
    loader.load(src, onModel, e => progress(e.loaded, e.total), loadFail);
  }

  // ---------- show / hide / isolate ----------
  let selected = null, hlMat = null;
  let billTimer;
  function applyLook() {
    if (bill && (state.iso || !state.elec)) bill.visible = false;
    for (const m of parts) {
      const p = m.userData;
      m.visible = !(p.e && !state.elec) && !(p.w && !state.wires);
      let mat = p.solid;
      if (state.iso && !p.e && !p.w && p.g !== 'motor') mat = M.iso;
      else if (p.i && !state.intake) mat = M.ghost;
      if (m === selected && !FADED.has(mat)) mat = hlMat;
      m.material = mat;
      m.castShadow = !FADED.has(mat);
    }
    $('bElec').setAttribute('aria-pressed', state.elec);
    $('bWires').setAttribute('aria-pressed', state.wires);
    $('bIso').setAttribute('aria-pressed', state.iso);
    $('bIntake').setAttribute('aria-pressed', state.intake);
  }
  $('bElec').addEventListener('click', () => {
    state.elec = !state.elec;
    state.wires = state.elec; // wires follow the electronics, then toggle on their own
    if (!state.elec) state.iso = false;
    applyLook();
    if (selected && !selected.visible) hideInfo();
  });
  $('bWires').addEventListener('click', () => {
    state.wires = !state.wires;
    applyLook();
    if (selected && !selected.visible) hideInfo();
  });
  $('bIso').addEventListener('click', () => {
    state.iso = !state.iso;
    if (state.iso) { state.elec = true; state.wires = true; }
    applyLook();
    if (state.iso) {
      showInfo('electronics', 'Just the electronics', 'Tap any board, sensor, motor or wire to see what it does.');
      const box = new THREE.Box3();
      parts.forEach(m => { const p = m.userData; if ((p.e || p.w || p.g === 'motor') && !p.i) box.expandByObject(m); });
      const c = box.getCenter(new THREE.Vector3());
      const dir = camera.position.clone().sub(controls.target).normalize();
      pauseSpin();
      flyTo(c, c.clone().addScaledVector(dir, box.getSize(new THREE.Vector3()).length() * (camera.aspect < 1 ? 1.7 : 1.15))).then(resumeSpinLater);
    } else hideInfo();
  });
  $('bIntake').addEventListener('click', () => {
    state.intake = !state.intake;
    applyLook();
    if (state.intake) showInfo('intake', 'The intake we cut', "The coral parts are the intake: the input tray, input roller and colour sensor, plus their motor and wiring. We cut all of it so the payout side would actually be ready for the demo.");
    else hideInfo();
  });

  // ---------- camera ----------
  let radius = 330, height = 120;
  function homePose() {
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const tall = camera.aspect < 1;
    const dist = (radius / Math.sin(Math.min(vfov, hfov) / 2)) * (tall ? 0.74 : 0.62);
    const target = new THREE.Vector3(0, tall ? -height * 0.22 : height * 0.12, 0);
    const pos = new THREE.Vector3(0.62, 0.62, 0.9).normalize().multiplyScalar(dist).add(target);
    return { target, pos };
  }
  async function flyTo(target, pos, ms = 750) {
    const t0 = controls.target.clone(), p0 = camera.position.clone();
    await tween(ms, k => {
      controls.target.lerpVectors(t0, target, k);
      camera.position.lerpVectors(p0, pos, k);
    });
  }
  function resetView(animate = true) {
    const { target, pos } = homePose();
    if (animate) return flyTo(target, pos);
    controls.target.copy(target);
    camera.position.copy(pos);
    controls.update();
  }
  function focusOn(mesh) {
    const b = new THREE.Box3().setFromObject(mesh);
    const c = b.getCenter(new THREE.Vector3());
    const size = b.getSize(new THREE.Vector3()).length();
    const dir = camera.position.clone().sub(controls.target).normalize();
    const dist = THREE.MathUtils.clamp(size * 4, 170, 460);
    pauseSpin();
    flyTo(c, c.clone().addScaledVector(dir, dist)).then(resumeSpinLater);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // ---------- tweens ----------
  const tweens = new Set();
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const tween = (ms, fn) => new Promise(res => {
    if (reduce) ms = Math.min(ms, 150);
    tweens.add({ t0: performance.now(), ms, fn, res });
  });
  function stepTweens(now) {
    for (const tw of tweens) {
      const k = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(ease(k));
      if (k === 1) { tweens.delete(tw); tw.res(); }
    }
  }
  const applyExplode = () => { for (const m of parts) m.position.copy(m.userData.p0).addScaledVector(m.userData.off, explodeT); };
  async function setExplode(on) {
    const a = explodeT, b = on ? 1 : 0;
    $('bExplode').setAttribute('aria-pressed', on);
    await tween(900, k => { explodeT = a + (b - a) * k; applyExplode(); });
  }

  // ---------- payout demo ----------
  let running = false;
  const wrapAng = a => Math.atan2(Math.sin(a), Math.cos(a));
  const nearestTo = (list, angOf) => {
    let best = null, bd = 9;
    list.forEach((x, i) => { const d = Math.abs(wrapAng(angOf(x) + carRot - payoutAngle)); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  function setLift(z, gate) {
    liftZ = z;
    liftGroup.position.z = z;
    if (gate) gate.position.z = gate.userData.p0.z + Math.max(0, z - GATE_GAP);
  }
  $('bRun').addEventListener('click', async () => {
    if (!ready || running) return;
    running = true;
    $('bRun').disabled = true;
    pauseSpin();
    if (explodeT > 0) await setExplode(false);
    bill.visible = false;
    const step = (Math.PI * 2) / 7;
    const r0 = carRot, r1 = carRot - step * (1 + Math.floor(Math.random() * 3));
    payoutPages = [['payout', 'Running a payout', "The carousel spins the right compartment over the roller. Then the lift comes up, its arms pop the gate open, and the roller pushes a bill out. This is how it's supposed to work."]];
    showPayoutPage(0);
    await tween(1100, k => { carRot = r0 + (r1 - r0) * k; carGroup.rotation.z = carRot; });
    const tray = nearestTo(trayAngles, a => a);
    const gi = nearestTo(gates, g => g.userData.ang);
    const gate = gi != null ? gates[gi] : null;
    await tween(650, k => setLift(LIFT_MM * k, gate));
    bill.material.color.setHex(BILL[tray ?? 0]);
    bill.rotation.set(0, 0, payoutAngle);
    bill.visible = true;
    const dir = new THREE.Vector2(Math.cos(payoutAngle), Math.sin(payoutAngle));
    const bp = billPath;
    await tween(1000, k => {
      const r = bp.r0 + (bp.r1 - bp.r0) * k;
      bill.position.set(axis.x + dir.x * r, axis.y + dir.y * r, bp.z0 + (bp.z1 - bp.z0) * Math.max(0, (k - 0.35) / 0.65));
    });
    payoutPages.push(['payout', `Paid out one $${VALS[tray ?? 0]} bill`, "The gap sensor catches it going past. Then the lift drops, the gate closes, and the carousel can spin again. (We colour-coded the compartments here so it's easier to follow.)"]);
    showPayoutPage(1);
    await tween(650, k => setLift(LIFT_MM * (1 - k), gate));
    clearTimeout(billTimer);
    billTimer = setTimeout(() => { if (!running) bill.visible = false; }, 5000);
    running = false;
    $('bRun').disabled = false;
    resumeSpinLater();
  });
  $('bExplode').addEventListener('click', () => { if (ready && !running) setExplode(explodeT < 0.5); });
  $('bReset').addEventListener('click', () => {
    if (!ready) return;
    if (explodeT > 0) setExplode(false);
    Object.assign(state, { elec: true, wires: true, iso: false, intake: false });
    bill.visible = false;
    hideInfo();
    applyLook();
    resetView();
  });

  // ---------- tap a part ----------
  const ray = new THREE.Raycaster();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!ready || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hits = ray.intersectObjects(parts.filter(m => m.visible && !FADED.has(m.material)), false);
    if (!hits.length) return hideInfo();
    const m = hits[0].object;
    select(m);
    const p = m.userData;
    const info = p.k && INFO[p.k];
    if (info) showInfo(p.g, nice(p), info.what || '', info, p.w ? '' : p.k);
    else showInfo(p.i ? 'intake' : p.g, nice(p), describe(p));
    focusOn(m);
  });
  function select(m) {
    selected = m;
    if (m) {
      hlMat = m.userData.solid.clone();
      hlMat.emissive = new THREE.Color(0xffc400);
      hlMat.emissiveIntensity = 0.45;
    }
    applyLook();
  }
  let infoToken = 0;
  function showInfo(group, title, text, info = null, key = '') {
    const [g, col] = GROUPS[group] || ['Part', '#555'];
    const token = ++infoToken;
    $('infoG').textContent = g;
    $('infoG').style.background = col;
    $('infoT').textContent = title;
    $('infoD').textContent = text;
    $('infoUse').hidden = !info?.use;
    $('infoUseT').textContent = info?.use || '';
    $('infoPins').hidden = !info?.pins;
    $('infoPinsT').textContent = info?.pins || '';
    $('infoImg').hidden = true;
    $('infoNav').hidden = true;
    $('info').hidden = false;
    $('info').scrollTop = 0;
    if (key && info) {
      partPhoto(key).then(url => {
        if (url && token === infoToken) { $('infoImg').src = url; $('infoImg').alt = info.t; $('infoImg').hidden = false; }
      });
    }
  }
  function hideInfo() { $('info').hidden = true; if (selected) select(null); }
  $('infoX').addEventListener('click', hideInfo);

  // The payout's two cards ("Running a payout", then "Paid out one bill") can be stepped back and forth.
  let payoutPages = [], payoutIdx = 0;
  function showPayoutPage(i) {
    payoutIdx = i;
    const [g, t, d] = payoutPages[i];
    if (selected) select(null);
    showInfo(g, t, d);
    if (payoutPages.length > 1) {
      $('infoNav').hidden = false;
      $('infoPrev').disabled = i === 0;
      $('infoNext').disabled = i === payoutPages.length - 1;
      $('infoStep').textContent = `${i + 1} of ${payoutPages.length}`;
    }
  }
  $('infoPrev').addEventListener('click', () => payoutIdx > 0 && showPayoutPage(payoutIdx - 1));
  $('infoNext').addEventListener('click', () => payoutIdx < payoutPages.length - 1 && showPayoutPage(payoutIdx + 1));

  // ---------- render loop (paused when off-screen) ----------
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  renderer.setAnimationLoop(now => {
    if (!visible || document.hidden) return;
    stepTweens(now);
    controls.update();
    renderer.render(scene, camera);
  });
}
