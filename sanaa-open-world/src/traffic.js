import * as THREE from 'three';

/** Living Yemeni Traffic (30 moving real GLB cars) + 42 Parked real GLB cars beside shops */
export class TrafficSystem {
  constructor(scene, world, assetLoader, count = 30) {
    this.scene = scene;
    this.world = world;
    this.agents = [];
    this.parked = [];
    this._initAsync(assetLoader, count);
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

    // Moving real GLB traffic on real Sana'a streets
    for (let i = 0; i < count; i++) {
      const road = roads[(i * 7) % roads.length];
      const group = new THREE.Group();
      group.add(templates[i % templates.length].clone(true));
      group.add(makeShadow());
      this.scene.add(group);
      this.agents.push({
        group,
        road,
        segIdx: i % (road.length - 1),
        t: Math.random(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 7.5 + (i % 5) * 2.2,
      });
    }

    // Parked real GLB cars along commercial avenues
    const samples = this.world.mainRoadSamples;
    for (let i = 0; i < Math.min(42, Math.floor(samples.length / 4)); i++) {
      const s = samples[i * 4];
      const perpX = -s.dirZ;
      const perpZ = s.dirX;
      const side = i % 2 === 0 ? 1 : -1;
      const px = s.x + perpX * side * (s.halfW + 1.9);
      const pz = s.z + perpZ * side * (s.halfW + 1.9);
      const py = this.world.surfaceHeight ? this.world.surfaceHeight(px, pz) : this.world.getElevation(px, pz);

      const group = new THREE.Group();
      group.add(templates[(i + 1) % templates.length].clone(true));
      group.add(makeShadow());
      group.position.set(px, py, pz);
      group.rotation.y = Math.atan2(s.dirX, s.dirZ) + (side > 0 ? 0 : Math.PI);
      this.scene.add(group);
      this.parked.push(group);
    }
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
