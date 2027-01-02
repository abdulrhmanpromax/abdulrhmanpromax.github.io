import * as THREE from 'three';
import { SanaaWorld } from './world.js?v=76';
import { addShopfronts } from './cityblocks.js?v=76';
import { Player } from './player.js?v=76';
import { Vehicle } from './vehicle.js?v=76';
import { TrafficSystem } from './traffic.js?v=76';
import { PedestrianSystem } from './characters.js?v=76';
import { Minimap } from './minimap.js?v=76';
import { GameAudio } from './audio.js?v=76';
import { AssetLoader } from './assets.js?v=76';
import { Weather } from './weather.js?v=76';

const TIME_PRESETS = {
  morning: {
    top: '#2a75c7',
    horizon: '#b8d8f5',
    fog: '#c9dff0',
    sunColor: '#fff8ea',
    sunIntensity: 2.5,
    ambIntensity: 0.95,
    sunPos: [260, 310, 140],
    night: false,
    icon: '🌤️',
  },
  golden: {
    top: '#3164a8',
    horizon: '#ebb67c',
    fog: '#d9c2a3',
    sunColor: '#ffd596',
    sunIntensity: 2.6,
    ambIntensity: 0.85,
    sunPos: [-320, 165, 190],
    night: false,
    icon: '☀️',
  },
  sunset: {
    top: '#1d2b53',
    horizon: '#c96b4b',
    fog: '#704b52',
    sunColor: '#ff8a54',
    sunIntensity: 1.5,
    ambIntensity: 0.58,
    sunPos: [-380, 62, 220],
    night: true,
    icon: '🌅',
  },
  night: {
    top: '#070d1d',
    horizon: '#182644',
    fog: '#111b30',
    sunColor: '#9eb6e6',
    sunIntensity: 0.5,
    ambIntensity: 0.42,
    sunPos: [120, 240, -180],
    night: true,
    icon: '🌙',
  },
};

const TIME_ORDER = ['morning', 'golden', 'sunset', 'night'];

/** Crisp atmospheric gradient sky dome with twinkling night stars */
function createSkyDome(scene) {
  const skyGeo = new THREE.SphereGeometry(1450, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#2a75c7') },
      uHorizonColor: { value: new THREE.Color('#b8d8f5') },
      uSunDir: { value: new THREE.Vector3(0.6, 0.6, 0.3) },
      uSunColor: { value: new THREE.Color('#fff6e0') },
      uHaze: { value: 0.55 },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uHaze;
      varying vec3 vPos;
      void main() {
        vec3 dir = normalize(vPos);
        float h = clamp(dir.y, -0.1, 1.0);
        float t = pow(clamp(h, 0.0, 1.0), 0.5);
        vec3 col = mix(uHorizonColor, uTopColor, t);
        // dusty Sana'a haze sitting on the horizon
        float haze = pow(1.0 - clamp(h * 2.2, 0.0, 1.0), 2.2) * uHaze;
        col = mix(col, uHorizonColor * 1.06, haze);
        // sun disc + broad glow
        float sd = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sd, 900.0) * 2.4;
        col += uSunColor * pow(sd, 24.0) * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // Night starfield
  const starPts = [];
  for (let i = 0; i < 600; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.45;
    const r = 1350;
    starPts.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: 3.5, transparent: true, opacity: 0 });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  return { skyMesh, skyMat, stars, starMat };
}

async function start() {
  const fillEl = document.getElementById('loading-fill');
  const statusEl = document.getElementById('loading-status');

  fillEl.style.width = '30%';
  const resp = await fetch('./data/world.json');
  const worldData = await resp.json();

  fillEl.style.width = '68%';
  statusEl.textContent = 'جاري بناء مباني صنعاء وشوارعها وأهلها...';

  // real building footprints (Microsoft ML) + the real terrain ring around the city
  let polyBuildings = null;
  let mountainGrid = null;
  try {
    polyBuildings = await (await fetch('./data/buildings.json')).json();
  } catch { polyBuildings = null; }
  try {
    mountainGrid = await (await fetch('./data/mountains.json')).json();
  } catch { mountainGrid = null; }

  if (!hasWebGL()) throw new GraphicsError('webgl-missing');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    throw new GraphicsError('webgl-context', err);
  }
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  let glRenderer = '';
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    glRenderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  } catch { glRenderer = ''; }
  const liteParam = /(?:\?|&)lite=1/.test(location.search);
  const hqParam = /(?:\?|&)hq=1/.test(location.search);   // dev: force the full-detail path on slow/software GPUs
  const softwareGL = /swiftshader|llvmpipe|software|softpipe/i.test(glRenderer);
  const lowQuality = hqParam ? false : (softwareGL || liteParam || (navigator.hardwareConcurrency || 8) <= 3);
  renderer.setPixelRatio(lowQuality ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.6 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = !lowQuality;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.getElementById('canvas-container').appendChild(renderer.domElement);
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    showGraphicsError('context-lost');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    hideGraphicsError();
  });

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 1850);
  const sky = createSkyDome(scene);

  const hemiLight = new THREE.HemisphereLight('#dbeafe', '#6b5844', 0.75);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8ea', 2.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 420;
  const d = 62;   // tight shadow frustum that follows the player: crisp, grounded shadows
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Build World + 3,800 Real Buildings
  // real Sana'a photograph wrapped around the horizon, so the city sits in the actual valley
  let skylineTexture = null;
  try {
    skylineTexture = await new THREE.TextureLoader().loadAsync('./assets/photos/tex/skyline.jpg');
    skylineTexture.colorSpace = THREE.SRGBColorSpace;
  } catch { skylineTexture = null; }

  const world = new SanaaWorld(scene, worldData, {
    quality: lowQuality ? 'low' : 'high',
    skylineTexture,
    polyBuildings,
    mountainGrid,
  });

  if (polyBuildings) {
    addShopfronts(world, polyBuildings.b || [], [
      './assets/photos/shop/shop00.jpg', './assets/photos/shop/shop01.jpg',
      './assets/photos/shop/shop02.jpg', './assets/photos/shop/shop03.jpg',
      './assets/photos/shop/shop04.jpg', './assets/photos/shop/shop05.jpg',
    ]).catch(() => {});
  }

  const findAnchor = (name) => worldData.anchors.find((a) => a.name === name) || worldData.anchors[0];
  const aya = findAnchor('جولة آية');
  const nasr = findAnchor('جولة النصر');
  const sawan = findAnchor('حي سعوان');

  // Keep the first thing a player sees clear: nudge the spawn off roadside trees and lamp posts
  const propXZ = [];
  scene.traverse((o) => {
    if (!o.isInstancedMesh) return;
    const gt = o.geometry && o.geometry.type;
    if (gt !== 'CylinderGeometry' && gt !== 'IcosahedronGeometry') return;
    const im = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i += 1) propXZ.push([im[i * 16 + 12], im[i * 16 + 14]]);
  });
  const clearOfProps = (x, z) => propXZ.every(([px, pz]) => (px - x) * (px - x) + (pz - z) * (pz - z) > 10);
  let spawnX = aya.x - 30;
  let spawnZ = aya.z + 34;
  if (!clearOfProps(spawnX, spawnZ)) {
    search: for (let r = 2; r <= 14; r += 2) {
      for (let a = 0; a < 12; a += 1) {
        const t = (a / 12) * Math.PI * 2;
        const x = spawnX + Math.cos(t) * r;
        const z = spawnZ + Math.sin(t) * r;
        if (clearOfProps(x, z)) { spawnX = x; spawnZ = z; break search; }
      }
    }
    console.log(`[spawn] moved to a clear spot: ${spawnX.toFixed(1)}, ${spawnZ.toFixed(1)}`);
  }

  const player = new Player(scene, world, spawnX, spawnZ);

  // 5 Real Sculpted GLB Vehicles ready to drive!
  const vehicles = [
    new Vehicle(scene, world, 'pickup', aya.x - 10, aya.z + 24, Math.PI),
    new Vehicle(scene, world, 'taxi', aya.x - 22, aya.z + 24, Math.PI),
    new Vehicle(scene, world, 'jeep', aya.x - 16, aya.z + 30, Math.PI),
    new Vehicle(scene, world, 'dabab', aya.x - 4, aya.z + 24, Math.PI),
    new Vehicle(scene, world, 'moto', aya.x - 17, aya.z + 14, Math.PI),
  ];

  // Auto-load real .glb models & HDRI environment
  const assetLoader = new AssetLoader();
  assetLoader.loadHDRI('./assets/env/sky.hdr', scene, renderer);
  player.tryLoadCustomModel(assetLoader);
  vehicles.forEach((v) => v.tryLoadCustomModel(assetLoader));

  const traffic = new TrafficSystem(scene, world, assetLoader, 30, () => player.group.position);
  const pedestrians = new PedestrianSystem(scene, world, lowQuality ? 8 : 18);
  const weather = new Weather(scene, world);
  const minimap = new Minimap(document.getElementById('minimap'), worldData);
  const audio = new GameAudio();

  // Dynamic Missions
  const landmarkMissions = (world.landmarks || []).slice(0, 10).map((l) => ({
    title: `${l.kind === 'mosque' ? 'صلاة في' : l.kind === 'market' ? 'تسوّق من' : l.kind === 'fuel' ? 'تعبئة من' : 'توصيل إلى'} ${l.name}`,
    x: l.x, z: l.z,
  }));
  const missions = [
    { title: 'توجه إلى جولة النصر', x: nasr.x - 16, z: nasr.z - 16 },
    { title: 'توصيل إلى شارع النصر (الغرب)', x: findAnchor('شارع النصر - الغرب').x, z: findAnchor('شارع النصر - الغرب').z },
    { title: 'توصيل إلى حي سعوان', x: sawan.x, z: sawan.z },
    { title: 'جولة في حي شعوب', x: findAnchor('حي شعوب - الغوارس').x, z: findAnchor('حي شعوب - الغوارس').z },
    { title: 'العودة إلى جولة آية', x: aya.x - 16, z: aya.z + 18 },
    ...landmarkMissions,
    ...worldData.pois.slice(0, 8).map((p) => ({ title: `زيارة ${p.n}`, x: p.x, z: p.z })),
  ];
  const greatMosque = (world.landmarks || []).find((l) => l.kind === 'great-mosque');
  if (greatMosque) {
    missions.unshift({ title: 'زيارة الجامع الكبير (الأموي)', x: greatMosque.x, z: greatMosque.z + 34 });
  }
  let missionIdx = 0;

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 55, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  scene.add(beacon);

  function setMission(idx) {
    missionIdx = idx % missions.length;
    const m = missions[missionIdx];
    const y = world.getElevation(m.x, m.z);
    beacon.position.set(m.x, y + 27.5, m.z);
    document.getElementById('mission-dest').textContent = m.title;
  }
  setMission(0);

  let baseFogDensity = 0.0003;
  let baseFogColor = new THREE.Color('#c9dff0');
  let baseSunIntensity = 2.4;
  let baseAmbIntensity = 0.9;
  let baseSkyTop = new THREE.Color('#2a75c7');
  let baseSkyHorizon = new THREE.Color('#b8d8f5');
  let timeIdx = 0;
  function applyTime(key) {
    const p = TIME_PRESETS[key];
    if (!p) return;
    sky.skyMat.uniforms.uTopColor.value.set(p.top);
    sky.skyMat.uniforms.uHorizonColor.value.set(p.horizon);
    sky.starMat.opacity = key === 'night' ? 0.9 : key === 'sunset' ? 0.25 : 0;
    if (key === 'morning') {
      assetLoader.loadHDRI('./assets/env/sky.hdr', scene, renderer);
      sky.skyMesh.visible = false;
    } else if (key === 'golden' || key === 'sunset') {
      assetLoader.loadHDRI('./assets/env/sunset.hdr', scene, renderer);
      sky.skyMesh.visible = false;
    } else {
      scene.background = new THREE.Color('#070d1d');
      sky.skyMesh.visible = true;
    }
    scene.fog = new THREE.FogExp2(p.fog, p.night ? 0.0012 : 0.0003);
    baseFogDensity = p.night ? 0.0012 : 0.0003;
    baseFogColor = new THREE.Color(p.fog);
    baseSunIntensity = p.sunIntensity;
    baseAmbIntensity = p.ambIntensity;
    baseSkyTop = new THREE.Color(p.top);
    baseSkyHorizon = new THREE.Color(p.horizon);
    sunLight.color.set(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    hemiLight.intensity = p.ambIntensity;
    sunLight.userData.offset = new THREE.Vector3(...p.sunPos);
    sky.skyMat.uniforms.uSunDir.value.copy(new THREE.Vector3(...p.sunPos).normalize());
    sky.skyMat.uniforms.uSunColor.value.set(p.sunColor);
    sky.skyMat.uniforms.uHaze.value = p.night ? 0.18 : 0.6;
    world.setNightMode(p.night);
    vehicles.forEach((v) => v.setHeadlights(p.night));
    document.getElementById('btn-time').textContent = p.icon;
  }
  // Crisp bright Sana'a daylight by default so buildings, characters & cars pop!
  applyTime('morning');

  let toastTimeout = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  const input = { forward: false, backward: false, left: false, right: false, sprint: false, brake: false, joyX: 0, joyY: 0 };
  let cameraYaw = Math.PI;
  let cameraPitch = 0.20;
  let cameraMode = 0;
  let isDragging = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  window.addEventListener('keydown', (e) => {
    audio.init();
    const k = e.code;
    if (k === 'KeyW' || k === 'ArrowUp') input.forward = true;
    if (k === 'KeyS' || k === 'ArrowDown') input.backward = true;
    if (k === 'KeyA' || k === 'ArrowLeft') input.left = true;
    if (k === 'KeyD' || k === 'ArrowRight') input.right = true;
    if (k === 'ShiftLeft' || k === 'ShiftRight') input.sprint = true;
    if (k === 'Space') input.brake = true;
    if (k === 'KeyE') handleInteract();
    if (k === 'KeyC') toggleCamera();
    if (k === 'KeyT') cycleTime();
    if (k === 'KeyH') audio.playHorn();
    if (k === 'KeyM') toggleAudio();
    if (k === 'KeyR') {
      const order = ['clear', 'hazy', 'dusty', 'overcast', 'rain', 'storm'];
      const next = order[(order.indexOf(weather.state) + 1) % order.length];
      weather.setState(next);
      showToast(`الطقس: ${wxLabel(next)}`);
    }
    if (k === 'KeyP' || k === 'Escape') toggleMenu();
  });

  window.addEventListener('keyup', (e) => {
    const k = e.code;
    if (k === 'KeyW' || k === 'ArrowUp') input.forward = false;
    if (k === 'KeyS' || k === 'ArrowDown') input.backward = false;
    if (k === 'KeyA' || k === 'ArrowLeft') input.left = false;
    if (k === 'KeyD' || k === 'ArrowRight') input.right = false;
    if (k === 'ShiftLeft' || k === 'ShiftRight') input.sprint = false;
    if (k === 'Space') input.brake = false;
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    audio.init();
    isDragging = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });
  window.addEventListener('pointerup', () => (isDragging = false));
  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    cameraYaw -= (e.clientX - lastMouseX) * 0.0055;
    cameraPitch = Math.max(0.05, Math.min(0.95, cameraPitch + (e.clientY - lastMouseY) * 0.0045));
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  });

  function getNearestVehicle() {
    let best = null, bestDist = 4.8;
    for (const v of vehicles) {
      const dist = player.group.position.distanceTo(v.group.position);
      if (dist < bestDist) { bestDist = dist; best = v; }
    }
    return best;
  }

  function handleInteract() {
    if (player.inVehicle) {
      const v = player.inVehicle;
      player.inVehicle = null;
      player.setVisible(true);
      player.setPosition(v.group.position.x + Math.cos(v.yaw) * 2.5, v.group.position.z - Math.sin(v.yaw) * 2.5);
      document.getElementById('speed-card').classList.add('hidden');
      cameraMode = 0;
    } else {
      const v = getNearestVehicle();
      if (v) {
        player.inVehicle = v;
        document.getElementById('speed-card').classList.remove('hidden');
        document.getElementById('vehicle-tag').textContent = v.label;
        showToast(`ركبت ${v.label}`);
      }
    }
  }

  function toggleCamera() {
    cameraMode = (cameraMode + 1) % 2;
    showToast(cameraMode === 0 ? 'كاميرا منظور ثالث' : 'كاميرا القيادة الداخلية');
  }

  function wxLabel(name) {
    return { clear: 'صحو', hazy: 'غبار خفيف', dusty: 'عاصفة غبار', overcast: 'غائم', rain: 'مطر', storm: 'عاصفة مطرية' }[name] || name;
  }

  function cycleTime() {
    timeIdx = (timeIdx + 1) % TIME_ORDER.length;
    applyTime(TIME_ORDER[timeIdx]);
  }

  function toggleAudio() {
    const on = audio.toggle();
    document.getElementById('btn-audio').textContent = on ? '🔊' : '🔇';
  }

  function toggleMenu() {
    document.getElementById('menu-modal').classList.toggle('hidden');
  }

  document.getElementById('btn-time').onclick = cycleTime;
  document.getElementById('btn-cam').onclick = toggleCamera;
  document.getElementById('btn-audio').onclick = toggleAudio;
  document.getElementById('btn-menu').onclick = toggleMenu;
  document.getElementById('btn-resume').onclick = toggleMenu;
  const attributionEl = document.getElementById('attribution-text');
  attributionEl.setAttribute('dir', 'auto');
  attributionEl.innerHTML = String(worldData.meta.attribution || '')
    .replace(/[&<>]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch])
    .replace(/[A-Za-z][A-Za-z0-9 .,:;()\-_/@&+'"]*/g, (run) => `<bdi dir="ltr">${run}</bdi>`)
    + ' · صور صنعاء: مساهمو ويكيميديا كومنز (CC BY / CC BY-SA)';

  document.querySelectorAll('[data-tp]').forEach((btn) => {
    btn.onclick = () => {
      const a = worldData.anchors.find((x) => x.name === btn.dataset.tp) || worldData.anchors[Number(btn.dataset.tp)];
      if (!a) return;
      if (player.inVehicle) {
        player.inVehicle.setPosition(a.x - 16, a.z + 16);
        player.inVehicle.speed = 0;
      } else {
        player.setPosition(a.x - 16, a.z + 16);
      }
      toggleMenu();
      showToast(`تم الانتقال إلى ${a.name}`);
    };
  });

  const gmBtn = document.getElementById('btn-greatmosque');
  if (gmBtn) gmBtn.onclick = () => {
    if (!greatMosque) return;
    const tx = greatMosque.x, tz = greatMosque.z + 60;
    if (player.inVehicle) { player.inVehicle.setPosition(tx, tz); player.inVehicle.speed = 0; }
    else player.setPosition(tx, tz);
    toggleMenu();
    showToast('الجامع الكبير (الأموي)');
  };

  document.querySelectorAll('[data-time]').forEach((btn) => {
    btn.onclick = () => {
      applyTime(btn.dataset.time);
      toggleMenu();
    };
  });

  document.querySelectorAll('[data-spawn]').forEach((btn) => {
    btn.onclick = () => {
      const type = btn.dataset.spawn;
      const refPos = player.inVehicle ? player.inVehicle.group.position : player.group.position;
      const v = vehicles.find((item) => item.type === type) || vehicles[0];
      v.setPosition(refPos.x + 4.5, refPos.z + 4.5, player.yaw);
      v.speed = 0;
      toggleMenu();
      showToast(`تم إحضار ${v.label} أمامك`);
    };
  });

  document.querySelectorAll('[data-outfit]').forEach((btn) => {
    btn.onclick = () => {
      player.setOutfit(btn.dataset.outfit);
      toggleMenu();
      showToast('تم تغيير الزي اليمني');
    };
  });

  // Mobile Touch Joystick
  const joyPad = document.getElementById('touch-joystick');
  const joyKnob = document.getElementById('touch-knob');
  let joyActive = false;
  const updateJoy = (clientX, clientY) => {
    const rect = joyPad.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const knobSize = joyKnob.offsetWidth || 46;
    const maxR = Math.max(18, rect.width / 2 - knobSize / 2 - 4);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const nx = (Math.cos(angle) * clamped) / maxR;
    const ny = (Math.sin(angle) * clamped) / maxR;
    input.joyX = nx;
    input.joyY = -ny;
    joyKnob.style.transform = `translate(calc(-50% + ${nx * maxR}px), calc(-50% + ${ny * maxR}px))`;
  };
  joyPad.addEventListener('pointerdown', (e) => { audio.init(); joyActive = true; joyPad.setPointerCapture(e.pointerId); updateJoy(e.clientX, e.clientY); });
  joyPad.addEventListener('pointermove', (e) => { if (joyActive) updateJoy(e.clientX, e.clientY); });
  joyPad.addEventListener('pointerup', () => { joyActive = false; input.joyX = 0; input.joyY = 0; joyKnob.style.transform = 'translate(-50%, -50%)'; });
  document.getElementById('touch-interact').onclick = handleInteract;
  document.getElementById('touch-horn').onclick = () => audio.playHorn();
  const sprintBtn = document.getElementById('touch-sprint');
  sprintBtn.addEventListener('pointerdown', () => (input.sprint = true));
  sprintBtn.addEventListener('pointerup', () => (input.sprint = false));

  fillEl.style.width = '100%';
  setTimeout(() => {
    document.getElementById('loading-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
  }, 240);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.fov = camera.aspect < 1.1 ? 72 : 62;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // adaptive quality: if the device cannot keep up, shed the expensive effects once
  let perfFrames = 0, perfTime = 0, degraded = false;
  const clock = new THREE.Clock();
  let firstFrameAt = 0;
  const weatherLabel = document.getElementById('weather-label');
  const weatherIcon = document.getElementById('weather-icon');
  let lastWeatherHud = 0;
  const promptEl = document.getElementById('action-prompt');
  const actionText = document.getElementById('action-text');
  const speedVal = document.getElementById('speed-val');
  const missionDistEl = document.getElementById('mission-dist');
  const areaLabel = document.getElementById('area-label');

  function animate() {
    requestAnimationFrame(animate);
    if (window.__sanaaPaused) { clock.getDelta(); return; }
    const dt = Math.min(0.05, clock.getDelta());

    player.update(dt, input, cameraYaw);
    for (const v of vehicles) v.update(dt, input, player.inVehicle === v);
    traffic.update(dt);

    const activeObj = player.inVehicle ? player.inVehicle.group : player.group;
    const activePos = activeObj.position;
    const activeYaw = player.inVehicle ? player.inVehicle.yaw : player.yaw;

    pedestrians.update(dt, activePos);

    // Keep sky dome centered on player
    sky.skyMesh.position.copy(activePos);
    sky.stars.position.copy(activePos);

    if (player.inVehicle) {
      const v = player.inVehicle;
      const kmh = Math.round(Math.abs(v.speed) * 3.6);
      speedVal.textContent = kmh;
      audio.updateEngine(true, kmh, v.type === 'moto');

      if (!isDragging) {
        const targetYaw = v.yaw + Math.PI;
        let diff = targetYaw - cameraYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        cameraYaw += diff * Math.min(1, dt * 3.5);
      }

      if (cameraMode === 1) {
        const eyeY = v.type === 'pickup' ? 1.88 : v.type === 'dabab' ? 1.78 : 1.48;
        camera.position.set(activePos.x + Math.sin(v.yaw) * 0.4, activePos.y + eyeY, activePos.z + Math.cos(v.yaw) * 0.4);
        camera.lookAt(activePos.x + Math.sin(v.yaw) * 26, activePos.y + eyeY - 0.25, activePos.z + Math.cos(v.yaw) * 26);
      } else {
        const camDist = v.type === 'moto' ? 5.8 : 8.5;
        const camX = activePos.x + Math.sin(cameraYaw) * Math.cos(cameraPitch) * camDist;
        const camZ = activePos.z + Math.cos(cameraYaw) * Math.cos(cameraPitch) * camDist;
        const camY = Math.max(world.getElevation(camX, camZ) + 1.4, activePos.y + 2.2 + Math.sin(cameraPitch) * camDist);
        camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 8));
        camera.lookAt(activePos.x, activePos.y + 1.4, activePos.z);
      }
      promptEl.classList.add('hidden');
    } else {
      audio.updateEngine(false, 0);
      const narrow = window.innerWidth / Math.max(1, window.innerHeight) < 1.1;
      const camDist = 3.7 * (narrow ? 1.35 : 1);
      const camX = activePos.x + Math.sin(cameraYaw) * Math.cos(cameraPitch) * camDist;
      const camZ = activePos.z + Math.cos(cameraYaw) * Math.cos(cameraPitch) * camDist;
      const camY = Math.max(world.getElevation(camX, camZ) + 1.0, activePos.y + 1.45 + Math.sin(cameraPitch) * camDist);
      camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 10));
      camera.lookAt(activePos.x, activePos.y + 1.15, activePos.z);

      const nearV = getNearestVehicle();
      if (nearV) {
        actionText.textContent = `اركب ${nearV.label}`;
        promptEl.classList.remove('hidden');
      } else {
        promptEl.classList.add('hidden');
      }
    }

    // ---- live weather ----
    const wx = weather.update(dt, activePos, {});
    if (scene.fog) {
      scene.fog.density = baseFogDensity * wx.fogScale;
      scene.fog.color.copy(baseFogColor).lerp(wx.tint, 0.55);
    }
    sunLight.intensity = baseSunIntensity * wx.sunScale + wx.flash * 2.2;
    hemiLight.intensity = baseAmbIntensity * wx.ambientScale + wx.flash * 0.8;
    sky.skyMat.uniforms.uTopColor.value.copy(baseSkyTop).lerp(wx.tint, wx.cloud * 0.8);
    sky.skyMat.uniforms.uHorizonColor.value.copy(baseSkyHorizon).lerp(wx.tint, wx.cloud * 0.75);
    sky.skyMat.uniforms.uHaze.value = 0.5 + wx.cloud * 0.3;
    if (weatherLabel && performance.now() - lastWeatherHud > 900) {
      weatherLabel.textContent = wx.label;
      weatherIcon.textContent = wx.icon;
      lastWeatherHud = performance.now();
    }

    const offset = sunLight.userData.offset || new THREE.Vector3(260, 310, 140);
    const sunOffset = offset.clone().setLength(180);
    sunLight.position.copy(activePos).add(sunOffset);
    sunLight.target.position.copy(activePos);
    sunLight.target.updateMatrixWorld();
    if (sunLight.shadow.camera.updateProjectionMatrix) sunLight.shadow.camera.updateMatrixWorld();

    const m = missions[missionIdx];
    const mDist = Math.hypot(activePos.x - m.x, activePos.z - m.z);
    missionDistEl.textContent = mDist > 1000 ? `${(mDist / 1000).toFixed(2)} كم` : `${Math.round(mDist)} م`;
    beacon.rotation.y += dt * 0.9;
    if (mDist < 16) {
      audio.playChime();
      showToast(`وصلت إلى الهدف: ${m.title}`);
      setMission(missionIdx + 1);
    }

    let nearestAnchor = worldData.anchors[0], minD = Infinity;
    for (const a of worldData.anchors) {
      const dist = Math.hypot(activePos.x - a.x, activePos.z - a.z);
      if (dist < minD) { minD = dist; nearestAnchor = a; }
    }
    let label = nearestAnchor.name;
    for (const l of world.landmarks || []) {
      const dist = Math.hypot(activePos.x - l.x, activePos.z - l.z);
      if (dist < 70 && dist < minD) { minD = dist; label = l.name; }
    }
    areaLabel.textContent = label;

    minimap.render(activePos, activeYaw, vehicles, m);
    const frameStart = performance.now();
    renderer.render(scene, camera);
    if (!firstFrameAt) {
      firstFrameAt = performance.now();
      const cost = firstFrameAt - frameStart;
      if (cost > 900) {
        // the device cannot draw this scene in real time: shed everything expensive once
        renderer.shadowMap.enabled = false;
        renderer.setPixelRatio(0.8);
        scene.traverse((o) => {
          if (o.isInstancedMesh && o.count > 400) o.count = Math.floor(o.count * 0.45);
        });
        pedestrians.npcs.forEach((n, i) => { if (i % 2) n.rig.root.visible = false; });
        console.log('[perf] lite mode after slow first frame', Math.round(cost), 'ms');
      }
    }

    if (!degraded && !softwareGL) {
      perfFrames++;
      perfTime += dt;
      if (perfTime > 4) {
        if (perfFrames / perfTime < 24) {
          renderer.shadowMap.enabled = false;
          renderer.setPixelRatio(1);
          degraded = true;
          showToast('تم تخفيف الإضاءة للحفاظ على سرعة اللعب');
        }
        perfFrames = 0;
        perfTime = 0;
      }
    }
  }

  window.__sanaa = { player, world, scene, camera, renderer, pedestrians, vehicles, traffic };
  animate();
}

start().catch((err) => {
  console.error(err);
  showGraphicsError(err && err.graphicsKind ? err.graphicsKind : 'load', err);
});

/* ---------- graphics failure state ---------- */
class GraphicsError extends Error {
  constructor(graphicsKind, cause) {
    super(`graphics:${graphicsKind}`);
    this.graphicsKind = graphicsKind;
    this.cause = cause;
  }
}

function hasWebGL() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')));
  } catch {
    return false;
  }
}

const GRAPHICS_COPY = {
  'webgl-missing': {
    title: 'الرسوميات ثلاثية الأبعاد غير متاحة',
    body: 'هذا المتصفح لا يستطيع تشغيل WebGL. حدّث المتصفح أو استخدم Chrome أو Safari حديثاً، وتأكد من تشغيل تسريع الرسوميات (Hardware Acceleration) ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
  },
  'webgl-context': {
    title: 'تعذّر تشغيل المشهد ثلاثي الأبعاد',
    body: 'أُنشئت الصفحة لكن المتصفح رفض إنشاء سياق WebGL. جرّب إغلاق تبويبات أخرى لتوفير ذاكرة الرسوميات، وتأكد من تسريع الرسوميات، ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
  },
  'context-lost': {
    title: 'انقطع اتصال الرسوميات',
    body: 'فقد المتصفح سياق WebGL أثناء اللعب (ضغط على الذاكرة غالباً). جارٍ محاولة الاستعادة تلقائياً…',
    retry: 'إعادة تحميل اللعبة',
  },
  load: {
    title: 'تعذّر تحميل بيانات صنعاء',
    body: 'فشل تحميل ملف الخريطة. تحقّق من الاتصال بالإنترنت ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
  },
};

let graphicsErrorEl = null;
let graphicsRestoreTimer = null;

function showGraphicsError(kind, err) {
  const copy = GRAPHICS_COPY[kind] || GRAPHICS_COPY.load;
  document.getElementById('loading-screen')?.classList.add('hidden');
  if (!graphicsErrorEl) {
    graphicsErrorEl = document.createElement('div');
    graphicsErrorEl.id = 'graphics-error';
    graphicsErrorEl.setAttribute('role', 'alertdialog');
    graphicsErrorEl.style.cssText = 'position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at center,#1c2331 0%,#080b12 100%);font-family:inherit;color:#f8fafc;text-align:center';
    graphicsErrorEl.innerHTML = '<div style="width:min(92vw,420px);background:#141923;border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:26px 22px;box-shadow:0 20px 50px rgba(0,0,0,.5)"><h2 id="gfx-title" style="color:#eab308;font-size:1.25rem;margin:0 0 10px"></h2><p id="gfx-body" style="font-size:.92rem;line-height:1.75;color:#cbd5e1;margin:0 0 16px"></p><button id="gfx-retry" type="button" style="padding:11px 22px;border:none;border-radius:12px;background:#eab308;color:#0f172a;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer"></button><p id="gfx-detail" style="font-size:.7rem;color:#64748b;margin:14px 0 0;word-break:break-word"></p></div>';
    document.body.appendChild(graphicsErrorEl);
    graphicsErrorEl.querySelector('#gfx-retry').addEventListener('click', () => window.location.reload());
  }
  graphicsErrorEl.classList.remove('hidden');
  graphicsErrorEl.querySelector('#gfx-title').textContent = copy.title;
  graphicsErrorEl.querySelector('#gfx-body').textContent = copy.body;
  graphicsErrorEl.querySelector('#gfx-retry').textContent = copy.retry;
  graphicsErrorEl.querySelector('#gfx-detail').textContent = err && err.message ? err.message : '';
  if (kind === 'context-lost') {
    clearTimeout(graphicsRestoreTimer);
    graphicsRestoreTimer = setTimeout(() => {
      const detail = graphicsErrorEl?.querySelector('#gfx-detail');
      if (detail) detail.textContent = 'لم تُستعد الجلسة تلقائياً. اضغط إعادة تحميل اللعبة للمتابعة.';
    }, 8000);
  }
}

function hideGraphicsError() {
  clearTimeout(graphicsRestoreTimer);
  graphicsErrorEl?.classList.add('hidden');
}
