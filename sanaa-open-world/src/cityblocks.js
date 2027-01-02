import * as THREE from 'three';
import { createYemeniFacadeMaterials } from './textures.js';

/**
 * The real city, built from the real Microsoft Global ML Building Footprints polygons.
 *
 * The previous pass replaced every footprint with its rotated bounding box, so 825 pairs of
 * neighbouring houses interpenetrated and whole blocks read as boxes stacked on boxes.
 * Here each house keeps its actual outline, is extruded to its own height, and gets a
 * stone plinth, a parapet ring and a water tank, so the old city reads as a dense,
 * continuous street wall instead of scattered crates.
 */

const WALL_TILE_W = 7.0;      // one facade tile = 7 m of wall (5 arched windows)
const FLOOR_H = 3.15;         // one texture floor = 3.15 m
const FLOORS_PER_TILE = 4;

function decode(flat) {
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 10, flat[i + 1] / 10]);
  return pts;
}

function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[(i + 1) % pts.length];
    a += x1 * z2 - x2 * z1;
  }
  return Math.abs(a) / 2;
}

function centroid(pts) {
  let x = 0;
  let z = 0;
  for (const p of pts) { x += p[0]; z += p[1]; }
  return [x / pts.length, z / pts.length];
}

/** distance from a point to a segment */
function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

export function buildPolygonCity(world, data, opts = {}) {
  const low = world.quality === 'low';
  const list = data.b || data.ms_polys || [];
  const facadeMats = createYemeniFacadeMaterials().slice(0, 3);
  const roofMat = new THREE.MeshStandardMaterial({ color: '#a08a6f', roughness: 0.96 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#6f5c49', roughness: 0.97 });

  const buckets = facadeMats.map(() => ({ pos: [], uv: [], idx: [] }));
  const roof = { pos: [], uv: [], idx: [] };
  const plinth = { pos: [], uv: [], idx: [] };
  const tankSpots = [];

  let built = 0;
  let skippedRoad = 0;

  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    const flat = entry[0];
    const h = entry[1];
    const style = entry[2] % facadeMats.length;
    if (!flat || flat.length < 6) continue;
    const pts = decode(flat);
    if (pts.length < 3) continue;

    const area = polygonArea(pts);
    if (area < (low ? 70 : 26)) continue;

    const [cx, cz] = centroid(pts);
    if (Math.abs(cx) > world.halfW + 40 || Math.abs(cz) > world.halfH + 40) continue;

    // never build a house on the tarmac
    const road = world.nearestRoad(cx, cz);
    if (road.dist < road.halfWidth + 0.4) { skippedRoad++; continue; }

    let groundY = Infinity;
    for (const [x, z] of pts) groundY = Math.min(groundY, world.getElevation(x, z));
    const topY = groundY + h;
    const floors = Math.max(1, Math.round(h / FLOOR_H));
    // always show at least one whole tile, so the qamariya windows and the white gypsum
    // ornament are on every wall — a 2-storey house was showing only the plain stone base
    // one texture floor per real floor, starting above the plain stone base strip
    const vBase = 0.2;
    const vTop = vBase + Math.max(1.1, floors / FLOORS_PER_TILE);

    const b = buckets[style];
    const wallBase = b.pos.length / 3;

    // walls, one quad per footprint edge, UVs continuous along the street face
    let u = 0;
    for (let e = 0; e < pts.length; e++) {
      const [x1, z1] = pts[e];
      const [x2, z2] = pts[(e + 1) % pts.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.4) continue;
      const u0 = u / WALL_TILE_W;
      const u1 = (u + len) / WALL_TILE_W;
      u += len;
      const y0 = groundY - 1.5;
      const y1 = topY;
      const base = b.pos.length / 3;
      b.pos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y1, z1);
      // skip the plain stone/shop base band of the texture: windows start at street level
      b.uv.push(u0, vBase, u1, vBase, u1, vTop, u0, vTop);
      b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);

      // stone plinth along the same edge
      const pb = plinth.pos.length / 3;
      const inX = (x1 + x2) / 2;
      plinth.pos.push(x1, groundY - 1.2, z1, x2, groundY - 1.2, z2, x2, groundY + 0.45, z2, x1, groundY + 0.45, z1);
      plinth.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      plinth.idx.push(pb, pb + 1, pb + 2, pb, pb + 2, pb + 3);
      void inX;
    }

    // flat roof, triangulated properly (a centroid fan spills outside concave footprints)
    const contour = pts.map(([x, z]) => new THREE.Vector2(x, z));
    let faces = [];
    try { faces = THREE.ShapeUtils.triangulateShape(contour, []); } catch { faces = []; }
    if (faces.length) {
      const rb = roof.pos.length / 3;
      for (const [x, z] of pts) {
        roof.pos.push(x, topY, z);
        roof.uv.push(x / 12, z / 12);
      }
      for (const [a, b, c] of faces) roof.idx.push(rb + a, rb + c, rb + b);
    }
    // parapet: a short vertical band standing on the roof edge (Sana'ani زخرفة السطح)
    const parapetH = 0.75;
    for (let e = 0; e < pts.length; e++) {
      const [x1, z1] = pts[e];
      const [x2, z2] = pts[(e + 1) % pts.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.4) continue;
      const nx = -((z2 - z1) / len) * 0.18;
      const nz = ((x2 - x1) / len) * 0.18;
      const pb = plinth.pos.length / 3;
      plinth.pos.push(
        x1 - nx, topY, z1 - nz, x2 - nx, topY, z2 - nz,
        x2 - nx, topY + parapetH, z2 - nz, x1 - nx, topY + parapetH, z1 - nz
      );
      plinth.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      plinth.idx.push(pb, pb + 1, pb + 2, pb, pb + 2, pb + 3);
      const ob = plinth.pos.length / 3;
      plinth.pos.push(
        x1 + nx, topY, z1 + nz, x2 + nx, topY, z2 + nz,
        x2 + nx, topY + parapetH, z2 + nz, x1 + nx, topY + parapetH, z1 + nz
      );
      plinth.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      plinth.idx.push(ob, ob + 2, ob + 1, ob, ob + 3, ob + 2);
    }

    if (i % 3 === 0) tankSpots.push({ x: cx, z: cz, y: topY + parapetH + 0.2 });

    // collision: the footprint's own bounding box
    let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
    for (const [x, z] of pts) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    world._addCollider((minX + maxX) / 2, (minZ + maxZ) / 2, (maxX - minX) / 2, (maxZ - minZ) / 2);
    void wallBase;
    built++;
  }

  const addMerged = (buf, material, name) => {
    if (!buf.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    g.setIndex(buf.idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.castShadow = !low;
    m.receiveShadow = true;
    m.name = name;
    world.scene.add(m);
    return m;
  };

  buckets.forEach((b, i) => addMerged(b, facadeMats[i], `buildings-style-${i}`));
  addMerged(roof, roofMat, 'building-roofs');
  addMerged(plinth, plinthMat, 'building-parapets');

  // rooftop water tanks: the silhouette every Sana'ani roof has
  if (tankSpots.length) {
    const tankGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.25, 8);
    const tankMat = new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.45, metalness: 0.15 });
    const inst = new THREE.InstancedMesh(tankGeo, tankMat, tankSpots.length);
    const dummy = new THREE.Object3D();
    tankSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, i, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    world.scene.add(inst);
  }

  world.facadeMats = facadeMats;
  world.buildingStats = { built, skippedRoad, total: list.length };
  console.log(`[city] ${built} real footprint buildings (${skippedRoad} skipped on the tarmac of ${list.length})`);
  return world.buildingStats;
}

/**
 * Real Sana'a photographs on the shopfronts along the main streets.
 * Only buildings whose wall actually faces a main road get one, so the photos read as
 * shop windows on the street you are driving down, not as billboards in a field.
 */
export async function addShopfronts(world, list, urls) {
  const loader = new THREE.TextureLoader();
  const textures = [];
  for (const u of urls) {
    try {
      const t = await loader.loadAsync(u);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      textures.push(t);
    } catch { /* keep going with the ones that loaded */ }
  }
  if (!textures.length) return;

  const buckets = textures.map(() => ({ pos: [], uv: [], idx: [] }));
  const awn = { pos: [], uv: [], idx: [] };
  let count = 0;

  for (let i = 0; i < list.length; i++) {
    const flat = list[i][0];
    if (!flat || flat.length < 6) continue;
    const pts = decode(flat);
    if (pts.length < 3) continue;
    if (polygonArea(pts) < (world.quality === 'low' ? 70 : 26)) continue;   // this house was not built
    const [cx, cz] = centroid(pts);
    const road = world.nearestRoad(cx, cz);
    if (road.dist > 26 || road.halfWidth < 4) continue;
    // same rule the walls use: a house that sits on the tarmac is not in the scene
    if (road.dist < road.halfWidth + 0.4) continue;
    if (Math.abs(cx) > world.halfW + 40 || Math.abs(cz) > world.halfH + 40) continue;

    // the edge that actually faces the street: shortest distance from its midpoint to the road
    let best = -1;
    let bestD = Infinity;
    for (let e = 0; e < pts.length; e++) {
      const [x1, z1] = pts[e];
      const [x2, z2] = pts[(e + 1) % pts.length];
      if (Math.hypot(x2 - x1, z2 - z1) < 3.5) continue;
      const d = world.nearestRoad((x1 + x2) / 2, (z1 + z2) / 2).dist;
      if (d < bestD) { bestD = d; best = e; }
    }
    if (bestD > 12) continue;
    if (best < 0) continue;

    const [x1, z1] = pts[best];
    const [x2, z2] = pts[(best + 1) % pts.length];
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 3.5) continue;
    const ux = (x2 - x1) / len;
    const uz = (z2 - z1) / len;
    const mx = (x1 + x2) / 2;
    const mz = (z1 + z2) / 2;
    if (world.nearestRoad(mx, mz).dist > road.halfWidth + 14) continue;

    // outward normal (away from the footprint centre)
    let nx = -uz;
    let nz = ux;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }

    const w = Math.min(len - 0.6, 7.5);
    const h = 2.9;
    const y0 = world.getElevation(mx, mz) + 0.05;
    const ox = mx + nx * 0.32;   // clear of the stone plinth so the photo is never buried in the wall
    const oz = mz + nz * 0.32;
    const hx = (ux * w) / 2;
    const hz = (uz * w) / 2;

    const b = buckets[i % buckets.length];
    const base = b.pos.length / 3;
    b.pos.push(
      ox - hx, y0, oz - hz,
      ox + hx, y0, oz + hz,
      ox + hx, y0 + h, oz + hz,
      ox - hx, y0 + h, oz - hz
    );
    b.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    count++;

    // a canvas awning over the shop, bolted to the same wall (no more awnings floating in the road)
    const ay = y0 + h + 0.15;
    const depth = 1.15;
    const ab = awn.pos.length / 3;
    const ax0 = ox - hx, az0 = oz - hz, ax1 = ox + hx, az1 = oz + hz;
    const bx0 = ax0 + nx * depth, bz0 = az0 + nz * depth;
    const bx1 = ax1 + nx * depth, bz1 = az1 + nz * depth;
    awn.pos.push(ax0, ay, az0, ax1, ay, az1, bx1, ay + 0.42, bz1, bx0, ay + 0.42, bz0);
    awn.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    awn.idx.push(ab, ab + 1, ab + 2, ab, ab + 2, ab + 3);
  }

  buckets.forEach((b, i) => {
    if (!b.idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setIndex(b.idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      map: textures[i], roughness: 0.9, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -3,
    }));
    m.name = 'shopfronts';
    world.scene.add(m);
  });
  if (awn.idx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(awn.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(awn.uv, 2));
    g.setIndex(awn.idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      color: '#8b1e1e', roughness: 0.88, side: THREE.DoubleSide,
    }));
    m.name = 'shop-awnings';
    world.scene.add(m);
  }
  console.log(`[city] ${count} real-photo shopfronts + awnings on the main streets`);
}
