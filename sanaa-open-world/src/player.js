import * as THREE from 'three';
import { buildYemeniHuman } from './characters.js?v=69';

/**
 * The player: a Sana'ani character with a real articulated rig and a distance-driven
 * walk/run cycle (no sliding feet), turning lean, and a seated pose on the motorcycle.
 */
export class Player {
  constructor(scene, world, spawnX, spawnZ) {
    this.scene = scene;
    this.world = world;
    this.group = new THREE.Group();
    this.yaw = 0;
    this.speed = 0;
    this.inVehicle = null;
    this.outfit = 'thobe_coat';
    this.time = 0;
    this.turnRate = 0;
    this.velocity = new THREE.Vector3();

    this.rig = buildYemeniHuman(this.outfit, 0);
    this.group.add(this.rig.root);

    this.setPosition(spawnX, spawnZ);
    scene.add(this.group);
  }

  /** The old sci-fi rig from assets/models/player.glb is not used: the character is Sana'ani. */
  async tryLoadCustomModel() {
    return false;
  }

  setOutfit(outfitName) {
    this.outfit = outfitName;
    this.group.remove(this.rig.root);
    this.rig = buildYemeniHuman(outfitName, outfitName === 'maawis' ? 1 : 0);
    this.group.add(this.rig.root);
  }

  setPosition(x, z) {
    const y = this.world.getElevation(x, z);
    this.group.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
  }

  setVisible(v) {
    this.group.visible = v;
  }

  update(dt, input, cameraYaw) {
    this.time += dt;

    if (this.inVehicle) {
      const v = this.inVehicle;
      this.group.position.copy(v.group.position);
      this.group.rotation.copy(v.group.rotation);
      if (v.type === 'moto') {
        this.group.visible = true;
        this.group.position.y += 0.06;
        this.rig.poseMotoRider();
      } else {
        this.group.visible = false;
      }
      return;
    }

    this.group.visible = true;

    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY;
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX;
    const mag = Math.hypot(moveX, moveZ);
    const before = this.group.position.clone();

    if (mag > 0.08) {
      const sprint = input.sprint;
      const targetSpeed = sprint ? 8.4 : 4.4;
      const nx = moveX / Math.max(1, mag);
      const nz = moveZ / Math.max(1, mag);

      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const worldDirX = -sin * nz + cos * nx;
      const worldDirZ = -cos * nz - sin * nx;

      // accelerate toward the wanted speed instead of snapping to it
      this.speed += (targetSpeed - this.speed) * Math.min(1, dt * (sprint ? 5 : 7));

      this.group.position.x += worldDirX * this.speed * dt;
      this.group.position.z += worldDirZ * this.speed * dt;

      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const step = diff * Math.min(1, dt * 10);
      this.yaw += step;
      this.turnRate = dt > 0 ? step / dt : 0;
    } else {
      this.speed += (0 - this.speed) * Math.min(1, dt * 12);
      this.turnRate *= 0.85;
    }

    this.world.resolveCollision(this.group.position, 0.42);
    const groundY = this.world.getElevation(this.group.position.x, this.group.position.z);
    this.group.position.y = groundY;
    this.group.rotation.y = this.yaw;

    const travelled = Math.hypot(
      this.group.position.x - before.x,
      this.group.position.z - before.z
    );

    // lean the whole body into a hard turn
    const leanZ = Math.max(-0.16, Math.min(0.16, -this.turnRate * 0.02 * Math.min(1, this.speed / 4)));
    this.rig.root.rotation.z = leanZ;

    if (this.speed > 0.35) {
      this.rig.step(dt, travelled, this.speed, this.turnRate);
    } else {
      this.rig.idle(this.time, 0);
    }
  }
}
