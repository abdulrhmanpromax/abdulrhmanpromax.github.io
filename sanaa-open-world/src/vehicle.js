import * as THREE from 'three';

function makeWheel(radius = 0.42, width = 0.28) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 16),
    new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.88 })
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  g.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 10),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.78 })
  );
  rim.rotation.z = Math.PI / 2;
  g.add(rim);
  return g;
}

/** Realistic Yemeni Vehicles: Shas Pickup, Sana'a Taxi, Dabab Minibus, and Motorcycle */
let _softShadowTex = null;
/** Soft radial contact shadow texture so vehicles never show a hard rectangle. */
function softShadowMaterial() {
  if (!_softShadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.34)');
    g.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _softShadowTex = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ map: _softShadowTex, transparent: true, depthWrite: false, opacity: 0.95 });
}

export class Vehicle {
  constructor(scene, world, type, x, z, yaw = 0) {
    this.world = world;
    this.type = type; // 'pickup' | 'taxi' | 'dabab' | 'moto'
    const labels = {
      pickup: 'تويوتا هيلكس / شاص',
      taxi: 'تويوتا كورولا',
      jeep: 'تويوتا جيب SW4',
      dabab: 'دباب سوزوكي',
      moto: 'موتور',
    };
    this.label = labels[type] || 'مركبة';
    this.group = new THREE.Group();
    this.yaw = yaw;
    this.speed = 0;
    this.wheels = [];

    this.maxSpeed = type === 'moto' ? 37 : type === 'taxi' ? 35 : type === 'pickup' ? 33 : 27;
    this.accel = type === 'moto' ? 19 : type === 'taxi' ? 16 : 14;
    this.turnRate = type === 'moto' ? 2.5 : 1.9;
    this.radius = type === 'moto' ? 0.85 : 1.85;

    if (type === 'pickup' || type === 'jeep') this.buildPickup();
    else if (type === 'taxi') this.buildTaxi();
    else if (type === 'dabab') this.buildDabab();
    else this.buildMoto();

    // Soft dark contact shadow under every vehicle
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(type === 'moto' ? 1.9 : 4.2, type === 'moto' ? 3.0 : 7.0),
      softShadowMaterial()
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.07;
    this.group.add(shadowPlane);

    this.setPosition(x, z, yaw);
    scene.add(this.group);
  }

  /** Automatically swap in real sculpted .glb Toyota/Suzuki models from assets/models/ */
  async tryLoadCustomModel(assetLoader) {
    const specs = {
      pickup: { file: 'shas.glb', len: 5.1 },
      taxi: { file: 'taxi.glb', len: 4.5 },
      jeep: { file: 'jeep.glb', len: 4.8 },
      camry: { file: 'camry.glb', len: 4.7 },
      dabab: { file: 'dabab.glb', len: 3.7 },
      moto: { file: 'moto.glb', len: 2.1 },
    };
    const spec = specs[this.type];
    if (!spec) return;
    const glb = await assetLoader.loadGLB(`./assets/models/${spec.file}`, { targetLength: spec.len, autoAlignZ: true });
    if (!glb) return;
    for (let i = this.group.children.length - 1; i >= 0; i--) {
      const ch = this.group.children[i];
      if (!ch.isLight && ch.geometry?.type !== 'PlaneGeometry') {
        this.group.remove(ch);
      }
    }
    this.wheels = [];
    this.group.add(glb.scene);
  }

  _addLights(zFront, zRear, yPos, xSpan) {
    const hlMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.5 });
    [-xSpan, xSpan].forEach((xo) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), hlMat);
      hl.position.set(xo, yPos, zFront);
      this.group.add(hl);
    });

    this.headlight = new THREE.SpotLight('#fff7cc', 0, 62, Math.PI / 4.2, 0.55, 1.3);
    this.headlight.position.set(0, yPos + 0.15, zFront);
    const target = new THREE.Object3D();
    target.position.set(0, 0.15, zFront + 18);
    this.group.add(target);
    this.headlight.target = target;
    this.group.add(this.headlight);

    this.brakeMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.45 });
    [-xSpan, xSpan].forEach((xo) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.1), this.brakeMat);
      tl.position.set(xo, yPos - 0.04, zRear);
      this.group.add(tl);
    });
  }

  buildPickup() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#d4b47c', roughness: 0.38, metalness: 0.28 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#17212e', roughness: 0.12, metalness: 0.72 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e1e22', roughness: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.85 });

    // Lower body + sculpted hood
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.72, 4.85), bodyMat);
    chassis.position.set(0, 0.84, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.group.add(chassis);

    // Iconic red Yemeni Shas side stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.97, 0.12, 4.6), stripeMat);
    stripe.position.set(0, 0.88, 0);
    this.group.add(stripe);

    // Cabin + slanted windshield
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.82, 1.65), bodyMat);
    cab.position.set(0, 1.58, 0.28);
    cab.castShadow = true;
    this.group.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.60, 1.48), glassMat);
    glass.position.set(0, 1.60, 0.28);
    this.group.add(glass);

    // Front radiator grille + chrome bumper
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.08), darkMat);
    grille.position.set(0, 0.90, 2.43);
    this.group.add(grille);

    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.24, 0.24), chromeMat);
    fBumper.position.set(0, 0.56, 2.48);
    this.group.add(fBumper);

    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.2), chromeMat);
    rBumper.position.set(0, 0.56, -2.46);
    this.group.add(rBumper);

    // Side mirrors
    [-1.08, 1.08].forEach((mx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.12), darkMat);
      mirror.position.set(mx, 1.48, 0.96);
      this.group.add(mirror);
    });

    // Truck bed cargo (spare wheel + red & green Yemeni jerrycans!)
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 2.1), darkMat);
    bed.position.set(0, 1.16, -1.32);
    this.group.add(bed);

    const spare = makeWheel(0.42, 0.24);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.50, -0.78);
    this.group.add(spare);

    const redCan = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.24), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.5 }));
    redCan.position.set(-0.62, 1.42, -1.0);
    this.group.add(redCan);

    const greenCan = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.24), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 }));
    greenCan.position.set(0.62, 1.42, -1.0);
    this.group.add(greenCan);

    this._addLights(2.44, -2.44, 0.92, 0.72);

    for (const [wx, wy, wz] of [[-0.98, 0.42, 1.52], [0.98, 0.42, 1.52], [-0.98, 0.42, -1.44], [0.98, 0.42, -1.44]]) {
      const w = makeWheel(0.42, 0.28);
      w.position.set(wx, wy, wz);
      this.group.add(w);
      this.wheels.push(w);
    }
  }

  /** Iconic Sana'a White & Yellow Toyota Corolla/Camry Taxi */
  buildTaxi() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.25 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#17212e', roughness: 0.12, metalness: 0.75 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1e1e22', roughness: 0.8 });

    // Lower yellow taxi body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.44, 4.45), yellowMat);
    lower.position.set(0, 0.62, 0);
    lower.castShadow = true;
    this.group.add(lower);

    // Upper white hood & trunk
    const upper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 4.35), whiteMat);
    upper.position.set(0, 0.96, 0);
    upper.castShadow = true;
    this.group.add(upper);

    // White cabin roof + windows
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.15), whiteMat);
    cab.position.set(0, 1.38, -0.1);
    cab.castShadow = true;
    this.group.add(cab);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.98), glassMat);
    glass.position.set(0, 1.38, -0.1);
    this.group.add(glass);

    // Taxi roof sign
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.18, 0.24),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.9 })
    );
    sign.position.set(0, 1.78, -0.05);
    this.group.add(sign);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.24, 0.08), darkMat);
    grille.position.set(0, 0.72, 2.24);
    this.group.add(grille);

    this._addLights(2.24, -2.24, 0.76, 0.66);

    for (const [wx, wy, wz] of [[-0.90, 0.36, 1.38], [0.90, 0.36, 1.38], [-0.90, 0.36, -1.36], [0.90, 0.36, -1.36]]) {
      const w = makeWheel(0.36, 0.22);
      w.position.set(wx, wy, wz);
      this.group.add(w);
      this.wheels.push(w);
    }
  }

  /** Classic Yemeni White Dabab / Minibus */
  buildDabab() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.36, metalness: 0.2 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#17212e', roughness: 0.15, metalness: 0.7 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.48, 3.85), whiteMat);
    body.position.set(0, 1.12, 0);
    body.castShadow = true;
    this.group.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.71, 0.16, 3.87), stripeMat);
    stripe.position.set(0, 0.88, 0);
    this.group.add(stripe);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.56, 3.55), glassMat);
    glass.position.set(0, 1.44, 0.06);
    this.group.add(glass);

    this._addLights(1.94, -1.94, 0.76, 0.58);

    for (const [wx, wy, wz] of [[-0.82, 0.34, 1.24], [0.82, 0.34, 1.24], [-0.82, 0.34, -1.22], [0.82, 0.34, -1.22]]) {
      const w = makeWheel(0.34, 0.22);
      w.position.set(wx, wy, wz);
      this.group.add(w);
      this.wheels.push(w);
    }
  }

  /** Detailed Yemeni Street Motorcycle (like QTA-6) */
  buildMoto() {
    const tankMat = new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.28, metalness: 0.65 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.2, metalness: 0.88 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.75 });
    const seatMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.88 });

    // Engine & lower frame
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.54), chromeMat);
    engine.position.set(0, 0.52, 0.02);
    this.group.add(engine);

    // Sculpted fuel tank
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 6, 12), tankMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.88, 0.26);
    tank.castShadow = true;
    this.group.add(tank);

    // Seat + rear luggage bag
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.14, 0.72), seatMat);
    seat.position.set(0, 0.84, -0.26);
    this.group.add(seat);

    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.34), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 }));
    bag.position.set(0, 0.98, -0.68);
    this.group.add(bag);

    // Front forks + handlebars
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 8), chromeMat);
    forkL.position.set(-0.12, 0.74, 0.62);
    forkL.rotation.x = -0.32;
    this.group.add(forkL);
    const forkR = forkL.clone();
    forkR.position.x = 0.12;
    this.group.add(forkR);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.74, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.08, 0.50);
    this.group.add(bar);

    // Exhaust pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.95, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.20, 0.44, -0.32);
    this.group.add(exhaust);

    // Round headlight
    const hl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.5 })
    );
    hl.rotation.x = Math.PI / 2;
    hl.position.set(0, 0.94, 0.74);
    this.group.add(hl);

    this.headlight = new THREE.SpotLight('#fff7cc', 0, 46, Math.PI / 4, 0.5, 1.35);
    this.headlight.position.set(0, 0.96, 0.8);
    const target = new THREE.Object3D();
    target.position.set(0, 0.15, 16);
    this.group.add(target);
    this.headlight.target = target;
    this.group.add(this.headlight);

    this.brakeMat = new THREE.MeshStandardMaterial({ color: '#dc2626', emissive: '#ef4444', emissiveIntensity: 0.45 });
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.08), this.brakeMat);
    tl.position.set(0, 0.84, -0.84);
    this.group.add(tl);

    for (const wz of [0.74, -0.68]) {
      const w = makeWheel(0.34, 0.14);
      w.position.set(0, 0.34, wz);
      this.group.add(w);
      this.wheels.push(w);
    }
  }

  setPosition(x, z, yaw = this.yaw) {
    this.yaw = yaw;
    const y = this.world.getElevation(x, z);
    this.group.position.set(x, y + 0.18, z);
    this.group.rotation.set(0, yaw, 0);
  }

  setHeadlights(on) {
    if (this.headlight) this.headlight.intensity = on ? 32 : 0;
  }

  update(dt, input, isControlled) {
    let throttle = 0;
    let steer = 0;
    let braking = false;

    if (isControlled) {
      throttle = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY;
      steer = (input.left ? 1 : 0) - (input.right ? 1 : 0) - input.joyX;
      const boost = input.sprint ? 1.25 : 1.0;

      if (throttle > 0.05) {
        this.speed += this.accel * throttle * boost * dt;
      } else if (throttle < -0.05) {
        if (this.speed > 0.5) {
          this.speed -= 28 * dt;
          braking = true;
        } else {
          this.speed += this.accel * 0.55 * throttle * dt;
        }
      } else {
        this.speed *= Math.pow(0.45, dt);
        if (Math.abs(this.speed) < 0.08) this.speed = 0;
      }

      if (input.brake) {
        this.speed *= Math.pow(0.05, dt);
        braking = true;
      }

      this.speed = Math.max(-10, Math.min(this.maxSpeed * boost, this.speed));
    } else {
      this.speed *= Math.pow(0.15, dt);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    if (this.brakeMat) this.brakeMat.emissiveIntensity = braking ? 2.6 : 0.4;

    if (Math.abs(this.speed) > 0.2) {
      const dir = this.speed >= 0 ? 1 : -1;
      const speedFactor = Math.min(1, Math.abs(this.speed) / 6);
      this.yaw += steer * this.turnRate * speedFactor * dir * dt;
    }

    this.group.position.x += Math.sin(this.yaw) * this.speed * dt;
    this.group.position.z += Math.cos(this.yaw) * this.speed * dt;

    if (this.world.resolveCollision(this.group.position, this.radius)) {
      this.speed *= -0.25;
    }

    const groundY = this.world.getElevation(this.group.position.x, this.group.position.z);
    this.group.position.y = groundY + 0.18;

    const normal = this.world.getTerrainNormal(this.group.position.x, this.group.position.z);
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const pitch = Math.asin(Math.max(-0.35, Math.min(0.35, -forward.dot(normal))));
    const lean = this.type === 'moto' ? -steer * Math.min(0.28, Math.abs(this.speed) * 0.014) : 0;

    this.group.rotation.order = 'YXZ';
    this.group.rotation.y = this.yaw;
    this.group.rotation.x = pitch;
    this.group.rotation.z = lean;

    for (const w of this.wheels) {
      w.rotation.x += (this.speed * dt) / 0.38;
    }
  }
}
