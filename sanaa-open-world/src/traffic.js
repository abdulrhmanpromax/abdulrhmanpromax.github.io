import * as THREE from 'three';

/** Living Yemeni Traffic (30 moving real GLB cars) + 42 Parked real GLB cars beside shops */
export class TrafficSystem {
  constructor(scene, world, assetLoader, count = 30, focus = null) {
    this.scene = scene;
    this.world = world;
    this.focus = focus;                 // () => THREE.Vector3 of the player, so cars spawn where he is
    this.agents = [];
    this.parked = [];
    this._initAsync(assetLoader, count);
  }

  _focusXZ() {
    try {
      const p = this.focus && this.focus();
      if (p) return [p.x, p.z];
    } catch { /* before the player exists */ }
    return [0, 0];
  }

  /** Distance from a polyline to a point (sampled: good enough to sort streets). */
  _roadDist(road, x, z) {
    let best = Infinity;
    for (let i = 0; i < road.length; i += 3) {
      const d = Math.hypot(road[i][0] - x, road[i][1] - z);
      if (d < best) best = d;
    }
    return best;
  }

  async _initAsync(assetLoader, count) {
    const roads = this.world.drivableRoads.filter((r) => r.length >= 2);
    if (!roads.length) return;

    const specs = [
      { file: './assets/models/taxi.glb', len: 4.5 },
      { file: './assets/models/dabab.glb', len: 3.7 },
      { file: './assets/models/camry.glb', len: 4.7 },
      { file: './assets/models/shas.glb', len: 5.1 },
      { file: './assets/models/jeep.glb', len: 4.8 },
    ];

    const templates = [];
    for (const sp of specs) {
      const glb = await assetLoader.loadGLB(sp.file, { targetLength: sp.len, autoAlignZ: true });
      if (glb) templates.push(glb.scene);
    }
    if (!templates.length) return;

    const makeShadow = () => {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.3, 4.8),
        new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.05;
      return sh;
    };

    // Half the traffic stays on the streets around the player, the rest spreads over the city,
    // so a car is always in sight instead of every car being parked in one far corner.
    const [fx, fz] = this._focusXZ();
    const near = [...roads].sort((a, b) => this._roadDist(a, fx, fz) - this._roadDist(b, fx, fz)).slice(0, Math.max(8, Math.floor(roads.length * 0.12)));
    const far = roads.filter((r) => !near.includes(r));

    // Moving real GLB traffic on real Sana'a streets
    for (let i = 0; i < count; i++) {
      const useNear = i % 2 === 0 || !far.length;
      const pool = useNear ? near : far;
      const road = pool[(i * 7) % pool.length];
      const group = new THREE.Group();
      group.add(templates[i % templates.length].clone(true));
      group.add(makeShadow());
      this.scene.add(group);
      this.agents.push({
        group,
        road,
        segIdx: Math.floor(Math.random() * Math.max(1, road.length - 1)),
        t: Math.random(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 7.5 + (i % 5) * 2.2,
      });
    }

    // Parked real GLB cars along commercial avenues, concentrated where the player starts
    const allSamples = this.world.mainRoadSamples;
    const byDist = [...allSamples].sort((a, b) => Math.hypot(a.x - fx, a.z - fz) - Math.hypot(b.x - fx, b.z - fz));
    const samples = [];
    const stepNear = Math.max(1, Math.floor(byDist.length * 0.15 / 22));
    for (let i = 0; i < 22 && i * stepNear < byDist.length; i++) samples.push(byDist[i * stepNear]);
    for (let i = 0; i < 20 && i * 9 < allSamples.length; i++) samples.push(allSamples[(i * 37) % allSamples.length]);
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const perpX = -s.dirZ;
      const perpZ = s.dirX;
      const side = i % 2 === 0 ? 1 : -1;
      const px = s.x + perpX * side * (s.halfW + 1.9);
      const pz = s.z + perpZ * side * (s.halfW + 1.9);
      // never park on top of the player: the camera would start inside a car
      if (Math.hypot(px - fx, pz - fz) < 16) continue;
      const py = this.world.surfaceHeight ? this.world.surfaceHeight(px, pz) : this.world.getElevation(px, pz);

      const group = new THREE.Group();
      group.add(templates[(i + 1) % templates.length].clone(true));
      group.add(makeShadow());
      group.position.set(px, py, pz);
      group.rotation.y = Math.atan2(s.dirX, s.dirZ) + (side > 0 ? 0 : Math.PI);
      this.scene.add(group);
      this.parked.push(group);
    }
    console.log(`[traffic] ${this.agents.length} moving cars, ${this.parked.length} parked`);
  }

  update(dt) {
    for (const a of this.agents) {
      const pts = a.road;
      const idx0 = a.segIdx;
      const idx1 = Math.max(0, Math.min(pts.length - 1, idx0 + a.dir));
      if (idx0 === idx1) {
        a.dir *= -1;
        continue;
      }

      const [x0, z0] = pts[idx0];
      const [x1, z1] = pts[idx1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;

      a.t += (a.speed * dt) / len;
      if (a.t >= 1) {
        a.t = 0;
        a.segIdx = idx1;
        if (a.segIdx === 0 || a.segIdx === pts.length - 1) a.dir *= -1;
        continue;
      }

      const laneSign = a.dir > 0 ? 1 : -1;
      const nx = (-dz / len) * 2.5 * laneSign;
      const nz = (dx / len) * 2.5 * laneSign;
      const x = x0 + dx * a.t + nx;
      const z = z0 + dz * a.t + nz;
      a.frame = (a.frame || 0) + 1;
      if (a.frame % 6 === 1 || a.cachedY === undefined) {
        a.cachedY = this.world.surfaceHeight ? this.world.surfaceHeight(x, z) : this.world.getElevation(x, z);
      }
      const y = a.cachedY;

      a.group.position.set(x, y, z);
      a.group.rotation.y = Math.atan2(dx * a.dir, dz * a.dir);
    }
  }
}
