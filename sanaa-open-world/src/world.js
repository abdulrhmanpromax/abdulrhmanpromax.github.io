import * as THREE from 'three';
import {
  createAsphaltTexture,
  createTerrainTexture,
  createYemeniFacadeMaterials,
  createShopSignTexture,
} from './textures.js';

const ROAD_WIDTHS = {
  motorway: 15,
  trunk: 14,
  primary: 13,
  primary_link: 10,
  trunk_link: 10,
  secondary: 10.5,
  secondary_link: 8.5,
  tertiary: 8.5,
  tertiary_link: 7.5,
  unclassified: 6.5,
  residential: 6,
  living_street: 5.5,
  service: 4.5,
};

export class SanaaWorld {
  constructor(scene, data, options = {}) {
    this.scene = scene;
    this.data = data;
    this.quality = options.quality || 'high';   // 'low' trims geometry for software GL / weak phones
    this.width = data.meta.width_m;
    this.height = data.meta.height_m;
    this.halfW = this.width / 2;
    this.halfH = this.height / 2;

    this.rows = data.terrain.rows;
    this.cols = data.terrain.cols;
    this.elev = data.terrain.elev;

    this.cellSize = 20;
    this.colliders = new Map();
    this.facadeMats = [];
    this.drivableRoads = [];
    this.mainRoadSamples = [];
    this.roadSegments = [];          // every road segment with its width, for driving physics
    this.roadGrid = new Map();       // spatial hash of road segments
    this.roadCell = 40;
    this.landmarks = [];

    this.skylineTexture = options.skylineTexture || null;
    this.buildTerrain();
    if (this.skylineTexture) this.buildSkylineBackdrop();
    else this.buildHorizonMountains();
    this.buildRoads();
    this.buildRoadIndex();
    if (this.quality !== 'low') this.buildSidewalks();
    this.buildRealMicrosoftBuildings();
    this.buildStreetLifeAndProps();
    this.buildLandmarks();
    this.buildRoundaboutMonuments();
  }

  getElevation(x, z) {
    const u = Math.max(0, Math.min(1, (x + this.halfW) / this.width));
    const v = Math.max(0, Math.min(1, (this.halfH - z) / this.height));

    const fx = u * (this.cols - 1);
    const fz = v * (this.rows - 1);
    const c0 = Math.floor(fx);
    const r0 = Math.floor(fz);
    const c1 = Math.min(this.cols - 1, c0 + 1);
    const r1 = Math.min(this.rows - 1, r0 + 1);
    const tx = fx - c0;
    const tz = fz - r0;

    const e00 = this.elev[r0 * this.cols + c0];
    const e10 = this.elev[r0 * this.cols + c1];
    const e01 = this.elev[r1 * this.cols + c0];
    const e11 = this.elev[r1 * this.cols + c1];

    const e0 = e00 * (1 - tx) + e10 * tx;
    const e1 = e01 * (1 - tx) + e11 * tx;
    return (e0 * (1 - tz) + e1 * tz) * 0.65;
  }

  getTerrainNormal(x, z) {
    const d = 1.5;
    const hL = this.getElevation(x - d, z);
    const hR = this.getElevation(x + d, z);
    const hD = this.getElevation(x, z + d);
    const hU = this.getElevation(x, z - d);
    return new THREE.Vector3(hL - hR, 2 * d, hU - hD).normalize();
  }

  buildTerrain() {
    const geo = new THREE.PlaneGeometry(this.width + 800, this.height + 800, 76, 76);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const cLow = new THREE.Color('#c8b69c');
    const cHigh = new THREE.Color('#9c8468');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getElevation(x, z);
      pos.setY(i, y);
      const t = Math.min(1, y / 45);
      const c = cLow.clone().lerp(cHigh, t);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: createTerrainTexture(),
        vertexColors: true,
        roughness: 0.95,
      })
    );
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  /** Real Sana'a skyline (free-licensed photograph) wrapped around the horizon. */
  buildSkylineBackdrop() {
    const radius = Math.max(this.width, this.height) * 0.78;
    const height = 340;
    const geo = new THREE.CylinderGeometry(radius, radius, height, 72, 1, true);
    const tex = this.skylineTexture.clone();
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(4, 1);
    tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.y = height * 0.42;
    ring.renderOrder = -1;
    this.scene.add(ring);
    this.skylineRing = ring;
  }

  buildHorizonMountains() {
    const mat = new THREE.MeshStandardMaterial({
      color: '#8f7963',
      roughness: 0.98,
      flatShading: true,
    });
    const radius = Math.max(this.width, this.height) * 0.9;
    const count = 28;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const dist = radius + (i % 3) * 200;
      const h = 160 + ((i * 73) % 240);
      const r = 250 + ((i * 41) % 200);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      cone.position.set(Math.cos(angle) * dist, h * 0.42, Math.sin(angle) * dist);
      cone.rotation.y = i * 1.1;
      this.scene.add(cone);
    }
  }

  buildRoads() {
    const mainTex = createAsphaltTexture(true);
    const subTex = createAsphaltTexture(false);

    const mainPos = [], mainUv = [], mainIdx = [];
    let mainV = 0;
    const subPos = [], subUv = [], subIdx = [];
    let subV = 0;

    for (const road of this.data.roads) {
      const pts = road.p;
      if (pts.length < 2) continue;

      const w = ROAD_WIDTHS[road.t] || 6;
      const halfW = w * 0.5;
      this.roadSegments.push({ pts, halfWidth: halfW, type: road.t, name: road.n || '', offset: w >= 8.5 ? 0.24 : 0.15 });
      const isMain = w >= 8.5;
      const yOff = isMain ? 0.24 : 0.15;

      if (isMain) this.drivableRoads.push(pts);

      const positions = isMain ? mainPos : subPos;
      const uvs = isMain ? mainUv : subUv;
      const indices = isMain ? mainIdx : subIdx;
      let vOffset = isMain ? mainV : subV;

      let accumDist = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 0.5) continue;

        const steps = Math.max(1, Math.ceil(segLen / 16));
        const nx = (-dz / segLen) * halfW;
        const nz = (dx / segLen) * halfW;

        for (let s = 0; s < steps; s++) {
          const t0 = s / steps;
          const t1 = (s + 1) / steps;
          const ax = x1 + dx * t0, az = z1 + dz * t0;
          const bx = x1 + dx * t1, bz = z1 + dz * t1;
          const subLen = segLen / steps;

          const ya = this.getElevation(ax, az) + yOff;
          const yb = this.getElevation(bx, bz) + yOff;

          if (isMain && s === 0 && segLen > 10) {
            this.mainRoadSamples.push({
              x: (ax + bx) * 0.5,
              z: (az + bz) * 0.5,
              dirX: dx / segLen,
              dirZ: dz / segLen,
              halfW,
            });
          }

          const u0 = accumDist / 14;
          const u1 = (accumDist + subLen) / 14;
          accumDist += subLen;

          positions.push(
            ax + nx, ya, az + nz,
            ax - nx, ya, az - nz,
            bx + nx, yb, bz + nz,
            bx - nx, yb, bz - nz
          );
          uvs.push(0, u0, 1, u0, 0, u1, 1, u1);
          indices.push(vOffset, vOffset + 2, vOffset + 1, vOffset + 1, vOffset + 2, vOffset + 3);
          vOffset += 4;
        }
      }

      if (isMain) mainV = vOffset;
      else subV = vOffset;
    }

    const addRoadMesh = (posArr, uvArr, idxArr, map) => {
      if (!idxArr.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      g.setIndex(idxArr);
      g.computeVertexNormals();
      const m = new THREE.Mesh(
        g,
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.86,
          metalness: 0.05,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      );
      m.receiveShadow = true;
      this.scene.add(m);
    };

    addRoadMesh(mainPos, mainUv, mainIdx, mainTex);
    addRoadMesh(subPos, subUv, subIdx, subTex);
  }

  /** Spatial hash of the real road network: drives surface height and off-road physics. */
  buildRoadIndex() {
    const cell = this.roadCell;
    const put = (key, item) => {
      if (!this.roadGrid.has(key)) this.roadGrid.set(key, []);
      this.roadGrid.get(key).push(item);
    };
    for (const road of this.roadSegments) {
      const pts = road.pts;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len < 0.6) continue;
        const seg = {
          x1, z1, x2, z2, len,
          dx: (x2 - x1) / len,
          dz: (z2 - z1) / len,
          halfWidth: road.halfWidth,
          offset: road.offset,
          name: road.name,
          type: road.type,
        };
        // register in every cell the segment touches
        const steps = Math.max(1, Math.ceil(len / cell));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const cx = Math.floor((x1 + (x2 - x1) * t) / cell);
          const cz = Math.floor((z1 + (z2 - z1) * t) / cell);
          put(`${cx},${cz}`, seg);
        }
      }
    }
  }

  /** Distance to the nearest road centre line, and that road's width. */
  nearestRoad(x, z) {
    const cell = this.roadCell;
    const cx = Math.floor(x / cell);
    const cz = Math.floor(z / cell);
    let best = null;
    let bestDist = Infinity;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.roadGrid.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const s of list) {
          const vx = x - s.x1;
          const vz = z - s.z1;
          const t = Math.max(0, Math.min(s.len, vx * s.dx + vz * s.dz));
          const px = s.x1 + s.dx * t;
          const pz = s.z1 + s.dz * t;
          const d = Math.hypot(x - px, z - pz);
          if (d < bestDist) {
            bestDist = d;
            best = s;
          }
        }
      }
    }
    if (!best) return { dist: 999, halfWidth: 0, name: '', type: '' };
    return { dist: bestDist, halfWidth: best.halfWidth, name: best.name, type: best.type };
  }

  /** Ground height that takes the tarmac into account, so wheels sit on the road, not under it. */
  surfaceHeight(x, z) {
    const base = this.getElevation(x, z);
    if (!this.roadGrid.size) return base;
    const road = this.nearestRoad(x, z);
    const edge = road.halfWidth + 0.35;
    if (road.dist >= edge) return base;
    const blend = Math.min(1, Math.max(0, (edge - road.dist) / 1.2));
    return base + (road.offset || 0.2) * blend;
  }

  /** Raised pavements, kerbs and street furniture along the real streets. */
  buildSidewalks() {
    const kerbMat = new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.92 });
    const kerbMatDark = new THREE.MeshStandardMaterial({ color: '#8f887c', roughness: 0.94 });
    const dummy = new THREE.Object3D();
    const strips = [];

    for (const road of this.roadSegments) {
      const width = road.halfWidth * 2;
      if (width < 8.5) continue;   // pavements on the avenues, not every alley
      const pts = road.pts;
      const pavWidth = width >= 12 ? 2.6 : 1.8;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const len = Math.hypot(dx, dz);
        if (len < 1.2 || len > 90) continue;
        const nx = (-dz / len) * (road.halfWidth + pavWidth / 2 + 0.25);
        const nz = (dx / len) * (road.halfWidth + pavWidth / 2 + 0.25);
        const rotY = Math.atan2(dx, dz);
        for (const side of [-1, 1]) {
          const mx = (x1 + x2) / 2 + nx * side;
          const mz = (z1 + z2) / 2 + nz * side;
          strips.push({
            x: mx, z: mz, len: len + 0.5, width: pavWidth, rotY,
            y: this.getElevation(mx, mz) + (road.offset || 0.2) + 0.07,
            dark: (i + (side > 0 ? 1 : 0)) % 5 === 0,
          });
        }
      }
    }

    if (!strips.length) return;
    const geo = new THREE.BoxGeometry(1, 0.14, 1);
    const light = strips.filter((s) => !s.dark);
    const dark = strips.filter((s) => s.dark);

    const make = (list, material) => {
      if (!list.length) return;
      const inst = new THREE.InstancedMesh(geo, material, list.length);
      inst.receiveShadow = true;
      inst.castShadow = false;
      list.forEach((s, idx) => {
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.width, 1, s.len);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    };
    make(light, kerbMat);
    make(dark, kerbMatDark);
  }

  /** Real Sana'a landmarks: mosques with domes and minarets, fuel stations, hospitals, market halls. */
  buildLandmarks() {
    const stone = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.86 });
    const trim = new THREE.MeshStandardMaterial({ color: '#f4efe3', roughness: 0.8 });
    const domeMat = new THREE.MeshStandardMaterial({ color: '#d8cbb0', roughness: 0.55, metalness: 0.15 });
    const greenDome = new THREE.MeshStandardMaterial({ color: '#2f6b4f', roughness: 0.5, metalness: 0.2 });
    const gold = new THREE.MeshStandardMaterial({ color: '#d4a017', roughness: 0.3, metalness: 0.7 });
    const glass = new THREE.MeshStandardMaterial({ color: '#2b3a45', roughness: 0.15, metalness: 0.6 });

    const pois = this.data.pois || [];
    const used = [];
    const tooClose = (x, z) => used.some((u) => Math.hypot(u.x - x, u.z - z) < 140);

    const isMosque = (p) => /mosque|place_of_worship|مسجد|جامع/.test(`${p.c} ${p.n}`);
    const isFuel = (p) => /fuel|وقود|محطة/.test(`${p.c} ${p.n}`);
    const isHospital = (p) => /hospital|clinic|مستشفى|مستوصف|صحي/.test(`${p.c} ${p.n}`);
    const isMarket = (p) => /market|supermarket|سوق|بقال/.test(`${p.c} ${p.n}`);

    const buildMosque = (x, z, name) => {
      const y = this.getElevation(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);

      const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 12), stone);
      hall.position.y = 4;
      hall.castShadow = true;
      hall.receiveShadow = true;
      g.add(hall);

      const band = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.7, 12.4), trim);
      band.position.y = 7.4;
      g.add(band);

      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), greenDome);
      dome.position.y = 8;
      dome.castShadow = true;
      g.add(dome);

      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 8), gold);
      finial.position.y = 12.6;
      g.add(finial);

      const minaret = new THREE.Group();
      minaret.position.set(9.4, 0, 4.4);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 20, 12), stone);
      shaft.position.y = 10;
      shaft.castShadow = true;
      minaret.add(shaft);
      const balcony = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.5, 12), trim);
      balcony.position.y = 17;
      minaret.add(balcony);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 4.2, 10), stone);
      top.position.y = 19.6;
      minaret.add(top);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), greenDome);
      cap.position.y = 21.6;
      minaret.add(cap);
      g.add(minaret);

      // arched entrance
      const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 0.4), trim);
      door.position.set(0, 2.1, 6.1);
      g.add(door);
      const arch = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.4, 14, 1, false, 0, Math.PI), trim);
      arch.rotation.x = Math.PI / 2;
      arch.rotation.z = Math.PI;
      arch.position.set(0, 4.2, 6.1);
      g.add(arch);

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(9, 1.6, 0.25),
        new THREE.MeshStandardMaterial({
          map: createShopSignTexture(name || 'مسجد', 3),
          emissiveMap: createShopSignTexture(name || 'مسجد', 3),
          emissive: '#ffffff',
          emissiveIntensity: 0.4,
          roughness: 0.5,
        })
      );
      sign.position.set(0, 6.6, 6.3);
      g.add(sign);

      this.scene.add(g);
      this._addCollider(x, z, 9, 7);
      used.push({ x, z });
      this.landmarks.push({ name, kind: 'mosque', x, z });
    };

    const buildFuelStation = (x, z, name) => {
      const y = this.getElevation(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const canopyMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.6 });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 9), canopyMat);
      canopy.position.y = 5.6;
      canopy.castShadow = true;
      g.add(canopy);
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(14.4, 1.1, 9.4), redMat);
      fascia.position.y = 5.0;
      g.add(fascia);
      for (const [px, pz] of [[-5, -3], [5, -3], [-5, 3], [5, 3]]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.2, 8), canopyMat);
        col.position.set(px, 2.6, pz);
        g.add(col);
      }
      for (const [px, pz] of [[-2.4, 0], [2.4, 0]]) {
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.7), redMat);
        pump.position.set(px, 0.95, pz);
        g.add(pump);
      }
      this.scene.add(g);
      this._addCollider(x, z, 7.4, 5);
      used.push({ x, z });
      this.landmarks.push({ name, kind: 'fuel', x, z });
    };

    const buildHospital = (x, z, name) => {
      const y = this.getElevation(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const wall = new THREE.MeshStandardMaterial({ color: '#f4f4f5', roughness: 0.75 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(18, 14, 14), wall);
      body.position.y = 7;
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(18.5, 1.1, 14.5), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.6 }));
      band.position.y = 9.5;
      g.add(band);
      const crossMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.9 });
      const cv = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5, 0.4), crossMat);
      cv.position.set(0, 12, 7.1);
      g.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 0.4), crossMat);
      ch.position.set(0, 12, 7.1);
      g.add(ch);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(12, 1.7, 0.3),
        new THREE.MeshStandardMaterial({
          map: createShopSignTexture(name || 'مستشفى', 5),
          emissiveMap: createShopSignTexture(name || 'مستشفى', 5),
          emissive: '#ffffff',
          emissiveIntensity: 0.35,
        })
      );
      sign.position.set(0, 7.6, 7.2);
      g.add(sign);
      this.scene.add(g);
      this._addCollider(x, z, 9.2, 7.2);
      used.push({ x, z });
      this.landmarks.push({ name, kind: 'hospital', x, z });
    };

    const buildMarketHall = (x, z, name) => {
      const y = this.getElevation(x, z);
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const wall = new THREE.MeshStandardMaterial({ color: '#dcc9a8', roughness: 0.85 });
      const hall = new THREE.Mesh(new THREE.BoxGeometry(13, 6.5, 10), wall);
      hall.position.y = 3.25;
      hall.castShadow = true;
      g.add(hall);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.5, 10.6), new THREE.MeshStandardMaterial({ color: '#8b1e1e', roughness: 0.8 }));
      roof.position.y = 6.6;
      g.add(roof);
      // market awnings out front
      const canvasMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.9, side: THREE.DoubleSide });
      for (let i = -2; i <= 2; i++) {
        const aw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 3.4), canvasMat);
        aw.position.set(i * 2.4, 2.9, 6.6);
        aw.rotation.x = -0.18;
        g.add(aw);
        const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.9, 6), new THREE.MeshStandardMaterial({ color: '#57534e' }));
        leg1.position.set(i * 2.4 - 1, 1.45, 7.9);
        g.add(leg1);
        const leg2 = leg1.clone();
        leg2.position.x = i * 2.4 + 1;
        g.add(leg2);
        // crates of produce
        const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.9 }));
        crate.position.set(i * 2.4, 0.25, 6.2);
        g.add(crate);
      }
      this.scene.add(g);
      this._addCollider(x, z, 6.6, 5.1);
      used.push({ x, z });
      this.landmarks.push({ name, kind: 'market', x, z });
    };

    let mosques = 0, fuels = 0, hospitals = 0, markets = 0;
    for (const poi of pois) {
      if (!poi.n || tooClose(poi.x, poi.z)) continue;
      const road = this.nearestRoad(poi.x, poi.z);
      if (road.dist > 26) continue;   // keep landmarks on the street network, never inside blocks
      if (isMosque(poi) && mosques < 14) { buildMosque(poi.x, poi.z, poi.n); mosques++; }
      else if (isFuel(poi) && fuels < 8) { buildFuelStation(poi.x, poi.z, poi.n); fuels++; }
      else if (isHospital(poi) && hospitals < 8) { buildHospital(poi.x, poi.z, poi.n); hospitals++; }
      else if (isMarket(poi) && markets < 10) { buildMarketHall(poi.x, poi.z, poi.n); markets++; }
    }
    console.log(`[world] landmarks: ${mosques} mosques, ${fuels} fuel, ${hospitals} hospitals, ${markets} markets`);
  }

  _addCollider(x, z, hw, hd) {
    const cx = Math.floor(x / this.cellSize);
    const cz = Math.floor(z / this.cellSize);
    const key = `${cx},${cz}`;
    if (!this.colliders.has(key)) this.colliders.set(key, []);
    this.colliders.get(key).push({ x, z, hw, hd });
  }

  /** Renders all 3,800 REAL Microsoft Global ML Buildings with Sana'ani facades + rooftop water tanks! */
  buildRealMicrosoftBuildings() {
    this.facadeMats = createYemeniFacadeMaterials();
    const roofMat = new THREE.MeshStandardMaterial({ color: '#9c8a74', roughness: 0.95 });
    const tankMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.2 });

    let msBuildings = this.data.ms_buildings || [];
    if (this.quality === 'low') msBuildings = msBuildings.filter((_, i) => i % 2 === 0);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    const tankGeo = new THREE.CylinderGeometry(0.65, 0.65, 1.35, 8);
    const dummy = new THREE.Object3D();

    // Group 3,800 real buildings by architectural style (only 5 draw calls for the ENTIRE city!)
    const buckets = Array.from({ length: this.facadeMats.length }, () => []);
    const tankSpots = [];

    for (let i = 0; i < msBuildings.length; i++) {
      const [x, z, w, d, rotY, h, style] = msBuildings[i];
      const sIdx = style % this.facadeMats.length;
      buckets[sIdx].push({ x, z, w, d, rotY, h });
      this._addCollider(x, z, Math.max(w, d) * 0.44, Math.max(w, d) * 0.44);

      if (i % 3 === 0) {
        tankSpots.push({ x, z, y: this.getElevation(x, z) + h + 0.65 });
      }
    }

    buckets.forEach((group, sIdx) => {
      if (!group.length) return;
      const mats = [
        this.facadeMats[sIdx],
        this.facadeMats[sIdx],
        roofMat,
        roofMat,
        this.facadeMats[sIdx],
        this.facadeMats[sIdx],
      ];
      const inst = new THREE.InstancedMesh(unitBox, mats, group.length);
      inst.castShadow = true;
      inst.receiveShadow = true;

      group.forEach((b, idx) => {
        const groundY = this.getElevation(b.x, b.z);
        dummy.position.set(b.x, groundY + b.h * 0.5 - 1.2, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.w, b.h + 2.4, b.d);
        dummy.updateMatrix();
        inst.setMatrixAt(idx, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.scene.add(inst);
    });

    // Roof parapets + stone base course give every block the real Sana'ani silhouette
    const parapetMat = new THREE.MeshStandardMaterial({ color: '#c9b393', roughness: 0.9 });
    const baseMat = new THREE.MeshStandardMaterial({ color: '#7d6a56', roughness: 0.95 });
    const all = [];
    for (const b of buckets.flat()) all.push(b);
    if (all.length && this.quality !== 'low') {
      const parapet = new THREE.InstancedMesh(unitBox, parapetMat, all.length);
      const base = new THREE.InstancedMesh(unitBox, baseMat, all.length);
      parapet.castShadow = true;
      parapet.receiveShadow = true;
      base.receiveShadow = true;
      all.forEach((b, idx) => {
        const groundY = this.getElevation(b.x, b.z);
        dummy.position.set(b.x, groundY + b.h + 0.55, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.w + 0.5, 0.85, b.d + 0.5);
        dummy.updateMatrix();
        parapet.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(b.x, groundY + 0.65, b.z);
        dummy.scale.set(b.w + 0.35, 1.5, b.d + 0.35);
        dummy.updateMatrix();
        base.setMatrixAt(idx, dummy.matrix);
      });
      parapet.instanceMatrix.needsUpdate = true;
      base.instanceMatrix.needsUpdate = true;
      this.scene.add(parapet, base);
    }

    // Iconic Yemeni rooftop water tanks (خزانات المياه فوق الأسطح)
    if (tankSpots.length) {
      const tankInst = new THREE.InstancedMesh(tankGeo, tankMat, tankSpots.length);
      tankSpots.forEach((t, idx) => {
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tankInst.setMatrixAt(idx, dummy.matrix);
      });
      tankInst.instanceMatrix.needsUpdate = true;
      this.scene.add(tankInst);
    }
  }

  /** Streetlights, Trees, Yemeni Shop Awnings, Billboards, Market Bunting & Real Arabic Signs */
  buildStreetLifeAndProps() {
    const dummy = new THREE.Object3D();
    const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6, metalness: 0.45 });
    const lightPositions = [];
    const treePositions = [];
    const awningPositions = [];
    const billboardPositions = [];

    for (let i = 0; i < this.mainRoadSamples.length; i++) {
      const s = this.mainRoadSamples[i];
      const perpX = -s.dirZ;
      const perpZ = s.dirX;
      const rotY = Math.atan2(s.dirX, s.dirZ);

      if (i % 3 === 0) {
        const side = i % 6 === 0 ? 1 : -1;
        lightPositions.push({
          x: s.x + perpX * side * (s.halfW + 1.4),
          z: s.z + perpZ * side * (s.halfW + 1.4),
          rotY,
        });
      }
      if (i % 5 === 1) {
        const side = i % 10 === 1 ? 1 : -1;
        treePositions.push({
          x: s.x + perpX * side * (s.halfW + 2.8),
          z: s.z + perpZ * side * (s.halfW + 2.8),
        });
      }
      if (i % 4 === 2) {
        // Colorful Yemeni shopfront awnings along commercial streets!
        const side = i % 8 === 2 ? 1 : -1;
        awningPositions.push({
          x: s.x + perpX * side * (s.halfW + 4.8),
          z: s.z + perpZ * side * (s.halfW + 4.8),
          rotY,
          side,
        });
      }
      if (i % 24 === 8) {
        billboardPositions.push({
          x: s.x + perpX * (s.halfW + 3.2),
          z: s.z + perpZ * (s.halfW + 3.2),
          rotY,
        });
      }
    }

    // Streetlights
    if (lightPositions.length) {
      const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 8.4, 6), poleMat, lightPositions.length);
      this.bulbMat = new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 0.25,
      });
      const bulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.22, 0.45), this.bulbMat, lightPositions.length);

      lightPositions.forEach((lp, idx) => {
        const y = this.getElevation(lp.x, lp.z);
        dummy.position.set(lp.x, y + 4.2, lp.z);
        dummy.rotation.set(0, lp.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(lp.x, y + 8.3, lp.z);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(idx, dummy.matrix);
      });
      poleInst.instanceMatrix.needsUpdate = true;
      bulbInst.instanceMatrix.needsUpdate = true;
      this.scene.add(poleInst, bulbInst);
    }

    // Roadside Trees (Multi-tiered more natural canopy)
    if (treePositions.length) {
      const trunkInst = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.2, 0.3, 3.0, 6),
        new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.95 }),
        treePositions.length
      );
      const crownInst = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(2.1, 1),
        new THREE.MeshStandardMaterial({ color: '#2f5e2c', roughness: 0.9 }),
        treePositions.length
      );
      crownInst.castShadow = true;

      treePositions.forEach((tp, idx) => {
        const y = this.getElevation(tp.x, tp.z);
        dummy.position.set(tp.x, y + 1.5, tp.z);
        dummy.rotation.set(0, idx, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(tp.x, y + 4.0, tp.z);
        dummy.scale.set(1.1, 0.95 + (idx % 3) * 0.12, 1.1);
        dummy.updateMatrix();
        crownInst.setMatrixAt(idx, dummy.matrix);
      });
      trunkInst.instanceMatrix.needsUpdate = true;
      crownInst.instanceMatrix.needsUpdate = true;
      this.scene.add(trunkInst, crownInst);
    }

    // Red/Maroon Yemeni Market Shop Awnings (مظلات المحلات اليمنية)
    if (awningPositions.length) {
      const awningMat = new THREE.MeshStandardMaterial({ color: '#8b1e1e', roughness: 0.85, side: THREE.DoubleSide });
      const awningInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 0.14, 5.2), awningMat, awningPositions.length);
      awningInst.castShadow = true;
      awningPositions.forEach((ap, idx) => {
        const y = this.getElevation(ap.x, ap.z);
        dummy.position.set(ap.x, y + 3.2, ap.z);
        dummy.rotation.set(0, ap.rotY, ap.side * 0.28);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        awningInst.setMatrixAt(idx, dummy.matrix);
      });
      awningInst.instanceMatrix.needsUpdate = true;
      this.scene.add(awningInst);
    }

    // Large Roadside Billboards (لوحات إعلانية على الشارع العام مثل محاكي اليمن)
    const boardMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 });
    for (const bp of billboardPositions.slice(0, 14)) {
      const y = this.getElevation(bp.x, bp.z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 9.5, 8), poleMat);
      pole.position.set(bp.x, y + 4.75, bp.z);
      const board = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.2, 0.35), boardMat);
      board.position.set(bp.x, y + 10.6, bp.z);
      board.rotation.y = bp.rotY + Math.PI / 2;
      board.castShadow = true;
      this.scene.add(pole, board);
    }

    // Real Arabic Shop Signboards from OpenStreetMap POIs
    const signGeo = new THREE.BoxGeometry(6.4, 1.55, 0.26);
    const poiLimit = Math.min(this.data.pois.length, 85);
    for (let i = 0; i < poiLimit; i++) {
      const poi = this.data.pois[i];
      if (!poi.n || poi.n.length < 2) continue;
      const y = this.getElevation(poi.x, poi.z);
      const tex = createShopSignTexture(poi.n, i);
      const signMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.38,
        roughness: 0.4,
      });
      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(poi.x, y + 4.2, poi.z);
      signMesh.rotation.y = (i * 0.9) % Math.PI;
      this.scene.add(signMesh);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 4.2, 6), poleMat);
      pole.position.set(poi.x, y + 2.1, poi.z);
      this.scene.add(pole);
    }
  }

  buildRoundaboutMonuments() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#d6c4a4', roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.3, metalness: 0.72 });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
    const grassMat = new THREE.MeshStandardMaterial({ color: '#3b6b35', roughness: 0.92 });

    for (const anchor of this.data.anchors.slice(0, 2)) {
      const y = this.getElevation(anchor.x, anchor.z);
      const group = new THREE.Group();
      group.position.set(anchor.x, y + 0.18, anchor.z);

      const curb = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.85, 28), curbMat);
      curb.position.y = 0.42;
      curb.receiveShadow = true;
      group.add(curb);

      const lawn = new THREE.Mesh(new THREE.CylinderGeometry(10.6, 10.6, 0.92, 24), grassMat);
      lawn.position.y = 0.46;
      group.add(lawn);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.4, 3.0, 8), stoneMat);
      base.position.y = 2.3;
      base.castShadow = true;
      group.add(base);

      const tower = new THREE.Mesh(new THREE.ConeGeometry(2.2, 9.2, 6), stoneMat);
      tower.position.y = 8.4;
      tower.castShadow = true;
      group.add(tower);

      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(1.25), goldMat);
      finial.position.y = 13.8;
      group.add(finial);

      const signTex = createShopSignTexture(anchor.name, 0);
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(7.6, 1.85, 0.3),
        new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: '#ffffff', emissiveIntensity: 0.45 })
      );
      sign.position.set(0, 4.8, 4.5);
      group.add(sign);

      this.scene.add(group);
      this._addCollider(anchor.x, anchor.z, 11.6, 11.6);
    }
  }

  setNightMode(isNight) {
    if (this.bulbMat) {
      this.bulbMat.emissiveIntensity = isNight ? 2.6 : 0.2;
    }
    for (const mat of this.facadeMats) {
      mat.emissiveIntensity = isNight ? 1.15 : 0.06;
    }
  }

  resolveCollision(pos, radius = 0.8) {
    const cx = Math.floor(pos.x / this.cellSize);
    const cz = Math.floor(pos.z / this.cellSize);
    let hit = false;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = this.colliders.get(`${cx + dx},${cz + dz}`);
        if (!list) continue;
        for (const c of list) {
          const minX = c.x - c.hw - radius;
          const maxX = c.x + c.hw + radius;
          const minZ = c.z - c.hd - radius;
          const maxZ = c.z + c.hd + radius;

          if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
            const penL = pos.x - minX;
            const penR = maxX - pos.x;
            const penT = pos.z - minZ;
            const penB = maxZ - pos.z;
            const m = Math.min(penL, penR, penT, penB);
            if (m === penL) pos.x = minX;
            else if (m === penR) pos.x = maxX;
            else if (m === penT) pos.z = minZ;
            else pos.z = maxZ;
            hit = true;
          }
        }
      }
    }

    pos.x = Math.max(-this.halfW + 10, Math.min(this.halfW - 10, pos.x));
    pos.z = Math.max(-this.halfH + 10, Math.min(this.halfH - 10, pos.z));
    return hit;
  }
}
