import * as THREE from 'three';
import { createMaawisTexture } from './textures.js';

const maawisRed = createMaawisTexture('#7c2d12', '#eab308');
const maawisBlue = createMaawisTexture('#1e3a5f', '#f59e0b');
const maawisGreen = createMaawisTexture('#14532d', '#facc15');

/**
 * Builds a realistically proportioned, multi-jointed 3D Yemeni character!
 * Outfits:
 *  - 'thobe_coat': Classic Sana'ani White Thobe + Jacket/Coat (كوت) + Golden Jambiya (جنبية) + Shawl/Turban (شال/عصابة)
 *  - 'maawis': Traditional Yemeni Ma'awis (معوز) + Shirt + Belt + Head Wrap (عصابة)
 *  - 'thobe_shawl': White Thobe + Shoulder Shawl (شال يمني) + Jambiya + Kufiya
 *  - 'abaya': Authentic Yemeni Women's Black Abaya/Balto (عباية/شرشف يمني) + Hijab/Niqab
 */
export function buildYemeniHuman(outfit = 'thobe_coat', seed = 0) {
  const root = new THREE.Group();

  const skinTones = ['#c68b59', '#b57b4c', '#d19a6a', '#a86f42'];
  const skinMat = new THREE.MeshStandardMaterial({ color: skinTones[seed % skinTones.length], roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1a1614', roughness: 0.9 });
  const whiteThobeMat = new THREE.MeshStandardMaterial({ color: '#f5f2eb', roughness: 0.82 });
  const creamThobeMat = new THREE.MeshStandardMaterial({ color: '#e8e0cf', roughness: 0.85 });
  const coatColors = ['#1e293b', '#3b322c', '#293545', '#423830'];
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColors[seed % coatColors.length], roughness: 0.78 });
  const beltMat = new THREE.MeshStandardMaterial({ color: '#854d0e', roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.3, metalness: 0.72 });
  const abayaMat = new THREE.MeshStandardMaterial({ color: '#111318', roughness: 0.88 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.8 });
  const turbanColors = ['#991b1b', '#b45309', '#f1f5f9', '#7f1d1d'];
  const turbanMat = new THREE.MeshStandardMaterial({ color: turbanColors[seed % turbanColors.length], roughness: 0.85 });

  const isAbaya = outfit === 'abaya';
  const isMaawis = outfit === 'maawis';
  const isThobeCoat = outfit === 'thobe_coat';

  // Head + Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 10), isAbaya ? abayaMat : skinMat);
  neck.position.y = 1.50;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 14), isAbaya ? abayaMat : skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 1.64;
  head.castShadow = true;
  root.add(head);

  if (isAbaya) {
    // Eye slit / modest hijab drape
    const eyeBand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.032, 0.04), skinMat);
    eyeBand.position.set(0, 1.66, 0.118);
    root.add(eyeBand);
    const hijabDrape = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 12), abayaMat);
    hijabDrape.position.set(0, 1.44, -0.01);
    root.add(hijabDrape);
  } else {
    // Beard / mustache for realistic Yemeni men
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 10), hairMat);
    beard.scale.set(0.88, 0.62, 0.82);
    beard.position.set(0, 1.56, 0.03);
    root.add(beard);

    // Yemeni Turban / Mashada (عصابة يمنية)
    const turban = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.052, 8, 16), turbanMat);
    turban.rotation.x = Math.PI / 2;
    turban.position.set(0, 1.72, 0);
    root.add(turban);

    const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), turbanMat);
    capTop.position.set(0, 1.71, 0);
    root.add(capTop);
  }

  // Torso (Upper Body)
  const torsoMat = isAbaya ? abayaMat : isThobeCoat ? coatMat : (seed % 2 === 0 ? whiteThobeMat : creamThobeMat);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.175, 0.54, 12), torsoMat);
  torso.scale.set(1.15, 1, 0.72);
  torso.position.y = 1.21;
  torso.castShadow = true;
  root.add(torso);

  // White Thobe front strip visible under the open coat!
  if (isThobeCoat) {
    const innerThobe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.255), whiteThobeMat);
    innerThobe.position.set(0, 1.21, 0.01);
    root.add(innerThobe);

    // Coat collar lapels
    const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.04), coatMat);
    lapelL.position.set(-0.08, 1.38, 0.13);
    lapelL.rotation.z = 0.22;
    root.add(lapelL);
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.08;
    lapelR.rotation.z = -0.22;
    root.add(lapelR);
  }

  // Iconic Yemeni Jambiya Belt + Curved Dagger (حزام وجنبية يمنية)
  if (!isAbaya) {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.20, 0.11, 12), beltMat);
    belt.scale.set(1.16, 1, 0.76);
    belt.position.y = 0.94;
    root.add(belt);

    // Jambiya curved sheath (عسيب الجنبية) + handle
    const jambiyaGroup = new THREE.Group();
    jambiyaGroup.position.set(0, 0.94, 0.155);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.04), goldMat);
    handle.position.y = 0.05;
    jambiyaGroup.add(handle);
    const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, 0.035), goldMat);
    sheath.position.set(0.03, -0.05, 0);
    sheath.rotation.z = 0.48;
    jambiyaGroup.add(sheath);
    root.add(jambiyaGroup);
  }

  // Lower garment (Thobe skirt / Ma'awis / Abaya)
  let lowerMesh;
  if (isMaawis) {
    const mTex = [maawisRed, maawisBlue, maawisGreen][seed % 3];
    const mMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.88 });
    lowerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.23, 0.74, 12), mMat);
    lowerMesh.scale.set(1.1, 1, 0.8);
    lowerMesh.position.y = 0.54;
  } else {
    const robeMat = isAbaya ? abayaMat : (seed % 2 === 0 ? whiteThobeMat : creamThobeMat);
    lowerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.27, 0.82, 12), robeMat);
    lowerMesh.scale.set(1.12, 1, 0.82);
    lowerMesh.position.y = 0.50;
  }
  lowerMesh.castShadow = true;
  root.add(lowerMesh);

  // Articulated Shoulders -> Upper Arms -> Forearms -> Hands
  const armMat = isAbaya ? abayaMat : isThobeCoat ? coatMat : (isMaawis ? skinMat : whiteThobeMat);
  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 1.41, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.30, 8), armMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.30;
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.26, 8), isMaawis ? skinMat : armMat);
    fore.position.y = -0.13;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), isAbaya ? abayaMat : skinMat);
    hand.position.y = -0.27;
    elbow.add(hand);

    shoulder.add(elbow);
    root.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Articulated Feet / Legs
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.10, 0.45, 0);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.36, 8), isAbaya ? abayaMat : skinMat);
    calf.position.y = -0.18;
    hip.add(calf);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.22), shoeMat);
    shoe.position.set(0, -0.38, 0.04);
    hip.add(shoe);
    root.add(hip);
    return hip;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    animateWalk(phase, speedRatio) {
      const amp = Math.min(1, speedRatio);
      const s = Math.sin(phase) * amp;
      leftArm.shoulder.rotation.x = s * 0.65;
      rightArm.shoulder.rotation.x = -s * 0.65;
      leftArm.elbow.rotation.x = -Math.max(0, -s) * 0.55 - 0.15 * amp;
      rightArm.elbow.rotation.x = -Math.max(0, s) * 0.55 - 0.15 * amp;
      leftLeg.rotation.x = -s * 0.52;
      rightLeg.rotation.x = s * 0.52;
    },
    poseMotoRider() {
      leftArm.shoulder.rotation.x = -0.85;
      rightArm.shoulder.rotation.x = -0.85;
      leftArm.elbow.rotation.x = -0.35;
      rightArm.elbow.rotation.x = -0.35;
      leftLeg.rotation.x = -0.65;
      rightLeg.rotation.x = -0.65;
    },
  };
}

/** 55+ Living Yemeni Pedestrians (men in thobe/coat/jambiya, ma'awis, women in abayas) */
export class PedestrianSystem {
  constructor(scene, world, count = 56) {
    this.world = world;
    this.npcs = [];

    const roads = world.drivableRoads.filter((r) => r.length >= 2);
    if (!roads.length) return;

    const outfits = ['thobe_coat', 'maawis', 'thobe_shawl', 'abaya', 'thobe_coat', 'maawis'];

    for (let i = 0; i < count; i++) {
      const road = roads[(i * 5) % roads.length];
      const outfit = outfits[i % outfits.length];
      const human = buildYemeniHuman(outfit, i);
      scene.add(human.root);

      this.npcs.push({
        human,
        road,
        segIdx: i % (road.length - 1),
        t: Math.random(),
        dir: i % 2 === 0 ? 1 : -1,
        side: i % 3 === 0 ? -1 : 1,
        speed: 1.15 + (i % 4) * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, playerPos) {
    for (const n of this.npcs) {
      const pts = n.road;
      const idx0 = n.segIdx;
      const idx1 = Math.max(0, Math.min(pts.length - 1, idx0 + n.dir));
      if (idx0 === idx1) {
        n.dir *= -1;
        continue;
      }

      const [x0, z0] = pts[idx0];
      const [x1, z1] = pts[idx1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;

      n.t += (n.speed * dt) / len;
      if (n.t >= 1) {
        n.t = 0;
        n.segIdx = idx1;
        if (n.segIdx === 0 || n.segIdx === pts.length - 1) n.dir *= -1;
        continue;
      }

      // Walk neatly on the sidewalk beside the road
      const nx = (-dz / len) * 6.8 * n.side;
      const nz = (dx / len) * 6.8 * n.side;
      const x = x0 + dx * n.t + nx;
      const z = z0 + dz * n.t + nz;

      // Distance culling for smooth 60 FPS
      const distSq = (x - playerPos.x) ** 2 + (z - playerPos.z) ** 2;
      if (distSq > 260 * 260) {
        n.human.root.visible = false;
        continue;
      }
      n.human.root.visible = true;

      const y = this.world.getElevation(x, z);
      n.human.root.position.set(x, y + 0.16, z);
      n.human.root.rotation.y = Math.atan2(dx * n.dir, dz * n.dir);

      n.phase += dt * n.speed * 4.2;
      n.human.animateWalk(n.phase, 0.85);
    }
  }
}
