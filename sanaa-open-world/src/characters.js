import * as THREE from 'three';

/**
 * Sana'ani people, built as a real articulated skeleton (pelvis → spine → chest → neck/head,
 * shoulders → arms → forearms → hands, hips → thighs → shins → feet) with cloth volumes that
 * overlap at every joint, plus a physical walk/run/idle cycle driven by distance travelled
 * so the feet never slide.
 */

const SKIN = ['#c68b59', '#b57b4c', '#d19a6a', '#a86f42', '#8d5a34'];
const COAT = ['#3a4a5e', '#57483a', '#44546a', '#5d5044', '#4a443c'];
const TURBAN = ['#991b1b', '#b45309', '#f1f5f9', '#7f1d1d', '#1f2937'];
const CLOTH = ['#f7f4ec', '#efe9dc', '#e6dfd0', '#f2efe6'];

const geometryCache = new Map();
function capsule(radius, length, radial = 10) {
  const key = `c${radius}|${length}|${radial}`;
  if (!geometryCache.has(key)) {
    geometryCache.set(key, new THREE.CapsuleGeometry(radius, Math.max(0.001, length), 3, radial));
  }
  return geometryCache.get(key);
}
function sphere(radius, seg = 10) {
  const key = `s${radius}|${seg}`;
  if (!geometryCache.has(key)) geometryCache.set(key, new THREE.SphereGeometry(radius, seg, Math.max(6, seg - 2)));
  return geometryCache.get(key);
}

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.02, ...opts });
}

/** A limb segment hanging down -Y from its joint, with a rounded cap so joints never show a gap. */
function limbMesh(radiusTop, radiusBottom, length, material) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 10, 1, false);
  geo.translate(0, -length / 2, 0);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

function jointBall(radius, material) {
  const mesh = new THREE.Mesh(sphere(radius), material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Build one person.
 * outfit: 'thobe_coat' | 'maawis' | 'thobe_shawl' | 'abaya'
 * seed: varies skin tone, cloth colour, height and build
 */
export function buildYemeniHuman(outfit = 'thobe_coat', seed = 0, opts = {}) {
  const detail = opts.detail || 'high';
  const cast = detail !== 'low';
  const root = new THREE.Group();

  const isAbaya = outfit === 'abaya';
  const isMaawis = outfit === 'maawis';
  const isCoat = outfit === 'thobe_coat';

  const skinMat = mat(SKIN[seed % SKIN.length], { roughness: 0.72 });
  const hairMat = mat('#171310', { roughness: 0.92 });
  const clothMat = mat(CLOTH[seed % CLOTH.length], { roughness: 0.72, emissive: '#141414', emissiveIntensity: 0.35 });
  const coatMat = mat(COAT[seed % COAT.length], { roughness: 0.62, emissive: '#0d0d0d', emissiveIntensity: 0.4 });
  const abayaMat = mat('#101216', { roughness: 0.9 });
  const turbanMat = mat(TURBAN[seed % TURBAN.length], { roughness: 0.86 });
  const leatherMat = mat('#4b3521', { roughness: 0.75 });
  const goldMat = mat('#d4a017', { roughness: 0.35, metalness: 0.65 });
  const soleMat = mat('#211d1a', { roughness: 0.9 });

  const heightScale = 0.94 + ((seed % 5) * 0.03);
  const build = 0.96 + ((seed % 3) * 0.04);

  // ---------------- skeleton ----------------
  const pelvis = new THREE.Group();       // hip joint height
  pelvis.position.y = 0.92;
  root.add(pelvis);

  const spine = new THREE.Group();        // waist
  spine.position.y = 0.06;
  pelvis.add(spine);

  const chest = new THREE.Group();        // rib cage
  chest.position.y = 0.26;
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.y = 0.13;
  chest.add(neck);

  const head = new THREE.Group();
  head.position.y = 0.1;
  neck.add(head);

  const shoulderL = new THREE.Group();
  shoulderL.position.set(-0.225 * build, 0.1, 0);
  chest.add(shoulderL);
  const shoulderR = new THREE.Group();
  shoulderR.position.set(0.225 * build, 0.1, 0);
  chest.add(shoulderR);

  const elbowL = new THREE.Group();
  elbowL.position.y = -0.285;
  shoulderL.add(elbowL);
  const elbowR = new THREE.Group();
  elbowR.position.y = -0.285;
  shoulderR.add(elbowR);

  const wristL = new THREE.Group();
  wristL.position.y = -0.26;
  elbowL.add(wristL);
  const wristR = new THREE.Group();
  wristR.position.y = -0.26;
  elbowR.add(wristR);

  const hipL = new THREE.Group();
  hipL.position.set(-0.098 * build, -0.03, 0);
  pelvis.add(hipL);
  const hipR = new THREE.Group();
  hipR.position.set(0.098 * build, -0.03, 0);
  pelvis.add(hipR);

  const kneeL = new THREE.Group();
  kneeL.position.y = -0.44;
  hipL.add(kneeL);
  const kneeR = new THREE.Group();
  kneeR.position.y = -0.44;
  hipR.add(kneeR);

  const ankleL = new THREE.Group();
  ankleL.position.y = -0.42;
  kneeL.add(ankleL);
  const ankleR = new THREE.Group();
  ankleR.position.y = -0.42;
  kneeR.add(ankleR);

  // ---------------- body volumes ----------------
  const torsoMat = isAbaya ? abayaMat : isCoat ? coatMat : clothMat;

  // pelvis block
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.155 * build, 0.145 * build, 0.2, 12), torsoMat);
  hips.position.y = -0.02;
  hips.castShadow = true;
  pelvis.add(hips);

  // waist → chest, tapering up to real shoulder width
  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.165 * build, 0.15 * build, 0.3, 12), torsoMat);
  abdomen.position.y = 0.12;
  abdomen.castShadow = true;
  spine.add(abdomen);

  const ribcage = new THREE.Mesh(new THREE.CylinderGeometry(0.225 * build, 0.175 * build, 0.28, 12), torsoMat);
  ribcage.position.y = 0.12;
  ribcage.scale.z = 0.74;
  ribcage.castShadow = true;
  chest.add(ribcage);

  // shoulder caps blend the arm into the chest
  for (const [side, group] of [[-1, shoulderL], [1, shoulderR]]) {
    const cap = jointBall(0.072 * build, torsoMat);
    cap.scale.set(1, 0.9, 0.95);
    group.add(cap);
  }

  if (isCoat) {
    // white thobe strip visible between the open coat, and coat lapels
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.03), mat('#ffffff', { roughness: 0.6, emissive: '#2a2a2a', emissiveIntensity: 0.5 }));
    inner.position.set(0, 0.14, 0.15);
    chest.add(inner);
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.02), coatMat);
      lapel.position.set(s * 0.075, 0.2, 0.155);
      lapel.rotation.z = -s * 0.2;
      chest.add(lapel);
    }
  }

  // neck + head with a real face
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.11, 10), isAbaya ? abayaMat : skinMat);
  neckMesh.position.y = 0.03;
  neck.add(neckMesh);

  const skull = new THREE.Mesh(sphere(0.118, 14), isAbaya ? abayaMat : skinMat);
  skull.scale.set(0.94, 1.08, 1);
  skull.castShadow = true;
  head.add(skull);

  if (!isAbaya) {
    const jaw = new THREE.Mesh(sphere(0.086, 12), skinMat);
    jaw.scale.set(0.95, 0.78, 0.92);
    jaw.position.set(0, -0.045, 0.012);
    head.add(jaw);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 6), skinMat);
    if (detail === 'high') {
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, -0.012, 0.104);
    head.add(nose);

    for (const s of [-1, 1]) {
      if (detail !== 'high') break;
      const eye = new THREE.Mesh(sphere(0.014, 8), mat('#f8fafc', { roughness: 0.3 }));
      eye.position.set(s * 0.038, 0.012, 0.092);
      head.add(eye);
      const pupil = new THREE.Mesh(sphere(0.007, 6), mat('#1c1917', { roughness: 0.4 }));
      pupil.position.set(s * 0.038, 0.012, 0.104);
      head.add(pupil);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.012), hairMat);
      brow.position.set(s * 0.038, 0.038, 0.1);
      head.add(brow);
      const ear = new THREE.Mesh(sphere(0.022, 8), skinMat);
      ear.scale.set(0.5, 1, 0.8);
      ear.position.set(s * 0.104, 0.0, 0.0);
      head.add(ear);
    }

    }
    // trimmed beard
    const beard = new THREE.Mesh(sphere(0.09, 12), hairMat);
    beard.scale.set(0.92, 0.72, 0.9);
    beard.position.set(0, -0.052, 0.018);
    head.add(beard);
    if (detail === 'high') {
      const moustache = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.014), hairMat);
      moustache.position.set(0, -0.022, 0.1);
      head.add(moustache);
    }

    // Yemeni ma'sada (عصابة): wound turban over a small skull cap
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.111, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), turbanMat);
    cap.position.y = 0.012;
    head.add(cap);
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.032, 8, 18), turbanMat);
    wrap.rotation.x = Math.PI / 2.05;
    wrap.position.y = 0.042;
    head.add(wrap);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.022), turbanMat);
    tail.position.set(-0.09, -0.02, -0.03);
    tail.rotation.z = 0.3;
    head.add(tail);
  } else {
    // hijab drape + niqab slit
    const drape = new THREE.Mesh(new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.78), abayaMat);
    drape.position.y = 0.004;
    drape.scale.set(1.02, 1.05, 1.02);
    head.add(drape);
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 12, 1, true), abayaMat);
    veil.position.set(0, -0.09, 0.01);
    head.add(veil);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.02), skinMat);
    slit.position.set(0, -0.02, 0.098);
    head.add(slit);
  }

  // ---------------- arms ----------------
  const sleeveMat = isAbaya ? abayaMat : isCoat ? coatMat : isMaawis ? skinMat : clothMat;
  const forearmMat = isMaawis ? skinMat : sleeveMat;

  for (const [group, elbow, wrist] of [[shoulderL, elbowL, wristL], [shoulderR, elbowR, wristR]]) {
    const upper = limbMesh(0.052 * build, 0.045 * build, 0.285, sleeveMat);
    group.add(upper);
    group.add(jointBall(0.048 * build, sleeveMat));

    const fore = limbMesh(0.043 * build, 0.034 * build, 0.26, forearmMat);
    elbow.add(fore);
    elbow.add(jointBall(0.042 * build, forearmMat));

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.032), isAbaya ? abayaMat : skinMat);
    hand.position.y = -0.052;
    hand.castShadow = true;
    wrist.add(hand);
  }

  // ---------------- legs ----------------
  const trouserMat = isMaawis ? mat('#e7e5e4', { roughness: 0.9 }) : skinMat;

  for (const [hip, knee, ankle] of [[hipL, kneeL, ankleL], [hipR, kneeR, ankleR]]) {
    const thigh = limbMesh(0.075 * build, 0.062 * build, 0.44, trouserMat);
    hip.add(thigh);
    hip.add(jointBall(0.072 * build, trouserMat));

    const shin = limbMesh(0.058 * build, 0.042 * build, 0.42, trouserMat);
    knee.add(shin);
    knee.add(jointBall(0.055 * build, trouserMat));

    // sandal / shoe
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.062, 0.23), leatherMat);
    foot.position.set(0, -0.028, 0.055);
    foot.castShadow = true;
    ankle.add(foot);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.016, 0.24), soleMat);
    sole.position.set(0, -0.058, 0.055);
    ankle.add(sole);
  }

  // ---------------- garments ----------------
  // thobe / maawis / abaya skirt hangs from the hips, so it swings with the pelvis
  const skirtHeight = isAbaya ? 1.0 : (isCoat ? 0.8 : 0.66);
  const skirtGeo = new THREE.CylinderGeometry(
    isAbaya ? 0.2 : 0.175,
    isAbaya ? 0.29 : 0.205,
    skirtHeight,
    14,
    1,
    true
  );
  const skirtMat = isMaawis ? mat('#3f6212', { roughness: 0.88, side: THREE.DoubleSide }) : isAbaya ? abayaMat : clothMat;
  const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshStandardMaterial({
    color: skirtMat.color, roughness: 0.9, side: THREE.DoubleSide,
  }));
  let coatSkirtMesh = null;
  skirt.position.y = -0.03 - skirtHeight / 2 + 0.06;
  skirt.castShadow = true;
  pelvis.add(skirt);

  if (isCoat) {
    // knee-length coat over the thobe
    const coatGeo = new THREE.CylinderGeometry(0.205, 0.235, 0.44, 14, 1, true);
    const coatSkirt = new THREE.Mesh(coatGeo, new THREE.MeshStandardMaterial({
      color: coatMat.color, roughness: 0.82, side: THREE.DoubleSide,
    }));
    coatSkirt.position.y = -0.22;
    coatSkirt.castShadow = true;
    pelvis.add(coatSkirt);
    coatSkirtMesh = coatSkirt;
  }

  // jambiya belt + curved dagger (men only)
  if (!isAbaya) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.163 * build, 0.168 * build, 0.09, 12), leatherMat);
    belt.position.y = -0.02;
    belt.scale.z = 0.82;
    pelvis.add(belt);

    const jambiya = new THREE.Group();
    jambiya.position.set(0, -0.03, 0.15);
    const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.19, 0.035), goldMat);
    sheath.position.y = -0.08;
    sheath.rotation.z = 0.42;
    jambiya.add(sheath);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.09, 8), mat('#3f2d1b', { roughness: 0.6 }));
    hilt.position.set(-0.045, 0.03, 0);
    hilt.rotation.z = 0.42;
    jambiya.add(hilt);
    pelvis.add(jambiya);

    // shawl over one shoulder for the shawl outfit
    if (outfit === 'thobe_shawl') {
      const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.03), mat('#7c2d12', { roughness: 0.85 }));
      shawl.position.set(-0.02, 0.16, 0.16);
      shawl.rotation.z = 0.18;
      chest.add(shawl);
    }
  }

  if (!cast) {
    root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  }
  root.scale.setScalar(heightScale);

  // ---------------- animation ----------------
  const rig = {
    root,
    pelvis, spine, chest, neck, head,
    shoulderL, shoulderR, elbowL, elbowR, wristL, wristR,
    hipL, hipR, kneeL, kneeR, ankleL, ankleR,
    skirt, coatSkirt: coatSkirtMesh,
    strideLength: 1.28 * heightScale,
    phase: 0,
    speed: 0,
  };

  /**
   * Physical locomotion. `distance` is metres travelled since the last call, `speed` m/s.
   * The phase is advanced from distance so the planted foot stays put on the ground.
   */
  rig.step = function step(dt, distance, speed, turnRate = 0) {
    const s = Math.max(0, speed);
    rig.speed = s;
    const isRun = s > 5.2;
    rig.strideLength = (isRun ? 2.05 : 1.32) * heightScale;
    if (distance > 0) rig.phase += (distance / rig.strideLength) * Math.PI * 2;
    const p = rig.phase;

    const norm = Math.min(1, s / (isRun ? 8.5 : 4.6));         // 0..1 within the gait
    const amp = 0.24 + 0.34 * norm;                            // hip swing amplitude (rad)
    const kneeAmp = isRun ? 1.5 : 0.95;
    const armAmp = isRun ? 0.85 : 0.5 * (0.4 + 0.6 * norm);
    const lean = isRun ? 0.14 : 0.05 * norm;

    const sinP = Math.sin(p);
    const cosP = Math.cos(p);

    // hips / thighs: opposite phase
    const swingL = sinP;
    const swingR = Math.sin(p + Math.PI);

    hipL.rotation.x = -amp * swingL;
    hipR.rotation.x = -amp * swingR;

    // knees bend only backwards, most during the swing phase
    const kneeCurve = (swing) => {
      const swingPhase = Math.max(0, swing);                  // leg moving forward
      const plant = Math.max(0, -swing);                      // leg on the ground
      return -(kneeAmp * Math.pow(swingPhase, 1.35) * 0.85 + kneeAmp * 0.16 * plant);
    };
    kneeL.rotation.x = kneeCurve(swingL);
    kneeR.rotation.x = kneeCurve(swingR);

    // ankles: keep the foot flat on the ground, roll off the toe
    ankleL.rotation.x = -hipL.rotation.x * 0.42 - kneeL.rotation.x * 0.55;
    ankleR.rotation.x = -hipR.rotation.x * 0.42 - kneeR.rotation.x * 0.55;

    // arms swing opposite to the legs, elbows carry the natural bend
    shoulderL.rotation.x = armAmp * swingR - lean * 0.7;
    shoulderR.rotation.x = armAmp * swingL - lean * 0.7;
    shoulderL.rotation.z = 0.17 + 0.05 * norm;
    shoulderR.rotation.z = -0.17 - 0.05 * norm;
    const elbowBase = isRun ? 1.35 : 0.22 + 0.28 * norm;
    elbowL.rotation.x = -(elbowBase + 0.35 * Math.max(0, swingR) * (isRun ? 1 : 0.6));
    elbowR.rotation.x = -(elbowBase + 0.35 * Math.max(0, swingL) * (isRun ? 1 : 0.6));
    wristL.rotation.x = 0.08;
    wristR.rotation.x = 0.08;

    // pelvis: vertical bob at twice the stride frequency, lateral roll, yaw twist
    const bob = (isRun ? 0.055 : 0.022) * Math.cos(2 * p);
    pelvis.position.y = 0.92 + bob * (0.35 + 0.65 * norm);
    pelvis.rotation.z = 0.035 * swingL * norm;
    pelvis.rotation.y = 0.1 * swingL * norm;

    // torso counter-rotates and leans into the run
    chest.rotation.y = -0.12 * swingL * norm;
    chest.rotation.z = -0.025 * swingL * norm;
    spine.rotation.x = lean;
    chest.rotation.x = -lean * 0.35 + 0.01 * cosP;

    // head stays level and looks ahead, with a hint of counter-rotation
    neck.rotation.y = 0.06 * swingL * norm;
    head.rotation.y = 0.04 * swingL * norm - turnRate * 0.15;
    head.rotation.x = -lean * 0.6;

    // cloth follows the body with a short delay
    const sway = Math.sin(p - 0.5) * 0.045 * norm;
    skirt.rotation.x = sway * 0.6;
    skirt.rotation.z = -0.05 * swingL * norm;
    if (rig.coatSkirt) {
      rig.coatSkirt.rotation.x = sway;
      rig.coatSkirt.rotation.z = -0.06 * swingL * norm;
    }
  };

  /** Idle: weight shift, breathing, a slow look around. */
  rig.idle = function idle(t, seedOffset = 0) {
    const breathe = Math.sin(t * 1.6 + seedOffset) * 0.012;
    const shift = Math.sin(t * 0.55 + seedOffset) * 0.02;
    pelvis.position.y = 0.92 + breathe;
    pelvis.rotation.z = shift * 0.6;
    pelvis.rotation.y = shift * 0.4;
    chest.rotation.x = breathe * 1.4;
    chest.rotation.y = shift;
    neck.rotation.y = Math.sin(t * 0.35 + seedOffset) * 0.22;
    head.rotation.y = Math.sin(t * 0.3 + seedOffset * 1.7) * 0.28;
    head.rotation.x = 0;
    shoulderL.rotation.x = 0.02 + breathe * 0.8;
    shoulderR.rotation.x = 0.02 + breathe * 0.8;
    shoulderL.rotation.z = 0.2;
    shoulderR.rotation.z = -0.2;
    elbowL.rotation.x = -0.16 - breathe;
    elbowR.rotation.x = -0.16 - breathe;
    hipL.rotation.x = 0;
    hipR.rotation.x = 0;
    kneeL.rotation.x = -0.03;
    kneeR.rotation.x = -0.03;
    ankleL.rotation.x = 0.02;
    ankleR.rotation.x = 0.02;
    skirt.rotation.x = 0;
    skirt.rotation.z = -shift * 0.4;
    if (rig.coatSkirt) { rig.coatSkirt.rotation.x = 0; rig.coatSkirt.rotation.z = -shift * 0.4; }
  };

  // Backwards-compatible API used by older callers
  rig.animateWalk = (phase, speedRatio) => {
    const before = rig.phase;
    rig.phase = phase;
    const distance = Math.abs(phase - before) * rig.strideLength / (Math.PI * 2);
    rig.step(1 / 60, distance, 3.6 * Math.max(0.25, speedRatio));
  };

  rig.poseMotoRider = () => {
    hipL.rotation.x = -0.85;
    hipR.rotation.x = -0.85;
    kneeL.rotation.x = -0.95;
    kneeR.rotation.x = -0.95;
    ankleL.rotation.x = 0.5;
    ankleR.rotation.x = 0.5;
    shoulderL.rotation.x = -0.95;
    shoulderR.rotation.x = -0.95;
    shoulderL.rotation.z = 0.28;
    shoulderR.rotation.z = -0.28;
    elbowL.rotation.x = -0.5;
    elbowR.rotation.x = -0.5;
    spine.rotation.x = 0.22;
    chest.rotation.x = 0.05;
    pelvis.position.y = 0.92;
    pelvis.rotation.set(0, 0, 0);
  };

  return rig;
}

/**
 * Pedestrians walk on the pavements beside real Sana'a roads, in both directions,
 * with distance-driven gait phases so nobody moon-walks.
 */
export class PedestrianSystem {
  constructor(scene, world, count = 18) {
    this.world = world;
    this.npcs = [];
    this.time = 0;

    const roads = (world.drivableRoads || []).filter((r) => r.length >= 2);
    if (!roads.length) return;

    const outfits = ['thobe_coat', 'maawis', 'thobe_shawl', 'thobe_coat', 'abaya', 'maawis'];

    for (let i = 0; i < count; i++) {
      const road = roads[(i * 7 + 3) % roads.length];
      const outfit = outfits[i % outfits.length];
      const rig = buildYemeniHuman(outfit, i * 3 + 1, { detail: 'low' });
      scene.add(rig.root);

      this.npcs.push({
        rig,
        road,
        segIdx: (i * 5) % Math.max(1, road.length - 1),
        t: ((i * 37) % 100) / 100,
        dir: i % 2 === 0 ? 1 : -1,
        side: i % 3 === 0 ? -1 : 1,
        speed: 1.05 + ((i * 13) % 40) / 100,
        lane: 4.2 + ((i * 11) % 25) / 10,
        prev: new THREE.Vector3(),
        idleTimer: 0,
      });
    }
  }

  update(dt, playerPos) {
    this.time += dt;
    for (const n of this.npcs) {
      const pts = n.road;
      if (!pts || pts.length < 2) continue;

      const idx0 = Math.max(0, Math.min(pts.length - 2, n.segIdx));
      const idx1 = idx0 + 1;
      const [x0, z0] = pts[idx0];
      const [x1, z1] = pts[idx1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;

      n.t += (n.speed * dt) / len;
      if (n.t >= 1) {
        n.t = 0;
        n.segIdx += n.dir;
        if (n.segIdx >= pts.length - 2 || n.segIdx <= 0) {
          n.dir *= -1;
          n.segIdx = Math.max(0, Math.min(pts.length - 2, n.segIdx));
        }
        continue;
      }

      // pavement offset, always to the right of the direction of travel
      const nx = (-dz / len) * n.lane * n.side;
      const nz = (dx / len) * n.lane * n.side;
      const x = x0 + dx * n.t + nx;
      const z = z0 + dz * n.t + nz;

      const distSq = (x - playerPos.x) ** 2 + (z - playerPos.z) ** 2;
      const visible = distSq < 190 * 190;
      n.rig.root.visible = visible;
      if (!visible) continue;

      const y = this.world.getElevation(x, z);
      const px = n.prev.x || x;
      const pz = n.prev.z || z;
      const travelled = Math.hypot(x - px, z - pz);
      n.prev.set(x, z);

      n.rig.root.position.set(x, y + 0.02, z);
      const heading = Math.atan2(dx * n.dir, dz * n.dir);
      // smooth turn instead of snapping
      let diff = heading - n.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      n.rig.root.rotation.y += diff * Math.min(1, dt * 6);

      const walking = distSq > 2.2 * 2.2;   // stop when very close to the player
      if (walking) {
        n.rig.step(dt, travelled, n.speed);
      } else {
        n.rig.idle(this.time, n.speed * 3);
      }
    }
  }
}
