import * as THREE from 'three';
import { createRoadTexture, createMarkingTexture } from './textures.js';

/**
 * One continuous road surface for the whole real Sana'a network.
 *
 * The old version drew every OSM way as its own ribbon: ribbons crossed each other
 * at every junction, sat at two different heights (main 0.24 m, side street 0.15 m)
 * and left a wedge-shaped hole on the outside of every bend — roads on top of roads,
 * roads cut apart. This builds the network once, with mitred joints, a single asphalt
 * material and a filled junction disc wherever streets meet, so the tarmac reads as
 * one surface.
 */

const MAIN_MIN_WIDTH = 8.5;

export function roadWidth(type) {
  const W = {
    motorway: 15, trunk: 14, primary: 13, primary_link: 10, trunk_link: 10,
    secondary: 10.5, secondary_link: 8.5, tertiary: 8.5, tertiary_link: 7.5,
    unclassified: 6.5, residential: 6, living_street: 5.5, service: 4.5,
  };
  return W[type] || 6;
}

function miterNormals(pts, halfW) {
  const n = pts.length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    let nx = 0;
    let nz = 0;
    if (i > 0) {
      const dx = pts[i][0] - pts[i - 1][0];
      const dz = pts[i][1] - pts[i - 1][1];
      const l = Math.hypot(dx, dz) || 1;
      nx += -dz / l;
      nz += dx / l;
    }
    if (i < n - 1) {
      const dx = pts[i + 1][0] - pts[i][0];
      const dz = pts[i + 1][1] - pts[i][1];
      const l = Math.hypot(dx, dz) || 1;
      nx += -dz / l;
      nz += dx / l;
    }
    const l = Math.hypot(nx, nz) || 1;
    nx /= l;
    nz /= l;
    // miter length grows as the corner sharpens; clamp so hairpins don't spike
    let scale = 1;
    if (i > 0 && i < n - 1) {
      const dx = pts[i + 1][0] - pts[i - 1][0];
      const dz = pts[i + 1][1] - pts[i - 1][1];
      const dl = Math.hypot(dx, dz) || 1;
      const cos = Math.abs((nx * -dz + nz * dx) / dl);
      scale = Math.min(2.4, 1 / Math.max(0.42, cos));
    }
    out[i] = [nx * scale * halfW, nz * scale * halfW];
  }
  return out;
}

/** Flat ribbon along a polyline with mitred joints, appended into shared arrays. */
function pushRibbon(pts, halfW, yAt, positions, uvs, indices, opts = {}) {
  const n = pts.length;
  if (n < 2) return;
  const off = miterNormals(pts, halfW);
  const vTile = opts.vTile || 8;
  const v = [0];
  for (let i = 1; i < n; i++) {
    v.push(v[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const base = positions.length / 3;
  for (let i = 0; i < n; i++) {
    const [x, z] = pts[i];
    const [ox, oz] = off[i];
    const y = yAt(x, z);
    positions.push(x + ox, y, z + oz, x - ox, y, z - oz);
    const vv = v[i] / vTile;
    uvs.push(0, vv, 1, vv);
    if (i > 0) {
      const a = base + (i - 1) * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
}

function addDisc(cx, cz, radius, y, positions, uvs, indices, segs = 20) {
  const base = positions.length / 3;
  positions.push(cx, y, cz);
  uvs.push(0.5, 0.5);
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    positions.push(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius);
    uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 1; i <= segs; i++) indices.push(base, base + i + 1, base + i);
}

export function buildRoadNetwork(world) {
  const asphalt = createRoadTexture();
  const markings = createMarkingTexture();

  const pos = [];
  const uv = [];
  const idx = [];
  const markPos = [];
  const markUv = [];
  const markIdx = [];
  const surf = (x, z) => world.getElevation(x, z) + 0.11;

  const nodes = new Map();   // shared junction points -> widest half width
  const key = (x, z) => `${Math.round(x / 1.5)},${Math.round(z / 1.5)}`;

  for (const road of world.data.roads) {
    const pts = road.p;
    if (!pts || pts.length < 2) continue;
    const w = roadWidth(road.t);
    const halfW = w / 2;
    pushRibbon(pts, halfW, surf, pos, uv, idx);

    for (const p of [pts[0], pts[pts.length - 1], ...pts.slice(1, -1)]) {
      const k = key(p[0], p[1]);
      const prev = nodes.get(k);
      if (!prev) nodes.set(k, { x: p[0], z: p[1], halfW, count: 1, round: !!road.r });
      else {
        prev.count++;
        prev.halfW = Math.max(prev.halfW, halfW);
      }
    }

    if (w >= MAIN_MIN_WIDTH && !road.r) {
      pushRibbon(pts, halfW - 0.05, (x, z) => surf(x, z) + 0.014, markPos, markUv, markIdx, { vTile: 7 });
    }
  }

  // filled discs where streets meet: no more wedges and notches at junctions
  for (const node of nodes.values()) {
    if (node.count < 2) continue;
    addDisc(node.x, node.z, node.halfW + 0.55, surf(node.x, node.z), pos, uv, idx, 18);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  roadGeo.setIndex(idx);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  roadMesh.name = 'roads';
  world.scene.add(roadMesh);

  let markMesh = null;
  if (markIdx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(markPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(markUv, 2));
    g.setIndex(markIdx);
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({
      map: markings,
      transparent: true,
      roughness: 0.7,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    markMesh = new THREE.Mesh(g, m);
    markMesh.renderOrder = 1;
    markMesh.name = 'road-markings';
    world.scene.add(markMesh);
  }

  world.roadMaterials = [roadMat];
  world.roadMarkingMaterial = markMesh ? markMesh.material : null;
  world.roadSurface = surf;
  return { roadMesh, markMesh };
}

/** Kerbs and pavements that follow the same network, never crossing a junction. */
export function buildPavements(world) {
  const kerbMat = new THREE.MeshStandardMaterial({ color: '#b6afa0', roughness: 0.94 });
  const kerbDark = new THREE.MeshStandardMaterial({ color: '#8d867a', roughness: 0.95 });
  const dummy = new THREE.Object3D();
  const light = [];
  const dark = [];

  for (const road of world.roadSegments) {
    const width = road.halfWidth * 2;
    if (width < 5.5) continue;
    const pts = road.pts;
    const pavW = width >= 12 ? 2.4 : 1.7;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 1.5 || len > 90) continue;
      const nx = (-dz / len) * (road.halfWidth + pavW / 2 + 0.2);
      const nz = (dx / len) * (road.halfWidth + pavW / 2 + 0.2);
      const rotY = Math.atan2(dx, dz);
      for (const side of [-1, 1]) {
        const mx = (x1 + x2) / 2 + nx * side;
        const mz = (z1 + z2) / 2 + nz * side;
        const near = world.nearestRoad(mx, mz);
        // skip pavements that would sit on another street (junctions, crossings)
        if (near.dist < near.halfWidth + pavW * 0.45) continue;
        const item = {
          x: mx, z: mz, len: len + 0.6, width: pavW, rotY,
          y: world.getElevation(mx, mz) + 0.13,
          dark: (i + (side > 0 ? 1 : 0)) % 6 === 0,
        };
        (item.dark ? dark : light).push(item);
      }
    }
  }

  const geo = new THREE.BoxGeometry(1, 0.16, 1);
  const make = (list, material) => {
    if (!list.length) return null;
    const inst = new THREE.InstancedMesh(geo, material, list.length);
    inst.receiveShadow = true;
    list.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(s.width, 1, s.len);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    world.scene.add(inst);
    return inst;
  };
  make(light, kerbMat);
  make(dark, kerbDark);
}
