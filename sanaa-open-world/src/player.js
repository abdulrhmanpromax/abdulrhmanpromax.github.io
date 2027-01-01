import * as THREE from 'three';
import { buildYemeniHuman } from './characters.js';

/** Player controlled character: uses real rigged GLB with Idle/Walk/Run animations + Yemeni outfit fallback */
export class Player {
  constructor(scene, world, spawnX, spawnZ) {
    this.scene = scene;
    this.world = world;
    this.group = new THREE.Group();
    this.yaw = 0;
    this.speed = 0;
    this.walkCycle = 0;
    this.inVehicle = null;
    this.outfit = 'thobe_coat';

    this.human = buildYemeniHuman(this.outfit, 0);
    this.group.add(this.human.root);
    this.mixer = null;
    this.actions = {};
    this.activeAction = null;
    this.useGLB = false;

    this.setPosition(spawnX, spawnZ);
    scene.add(this.group);
  }

  /** Load real rigged animated 3D human (assets/models/player.glb) with Idle / Walk / Run clips */
  async tryLoadCustomModel(assetLoader) {
    const glb = await assetLoader.loadGLB('./assets/models/player.glb', { targetHeight: 1.78, rotateY: Math.PI });
    if (!glb) return;
    this.group.remove(this.human.root);
    this.customModel = glb.scene;
    this.group.add(this.customModel);
    this.useGLB = true;

    if (glb.animations && glb.animations.length) {
      this.mixer = new THREE.AnimationMixer(this.customModel);
      for (const clip of glb.animations) {
        const name = clip.name.toLowerCase();
        if (name.includes('idle')) this.actions.idle = this.mixer.clipAction(clip);
        else if (name.includes('walk')) this.actions.walk = this.mixer.clipAction(clip);
        else if (name.includes('run')) this.actions.run = this.mixer.clipAction(clip);
      }
      if (!this.actions.idle) this.actions.idle = this.mixer.clipAction(glb.animations[0]);
      this._switchAction(this.actions.idle);
    }
  }

  _switchAction(next) {
    if (!next || this.activeAction === next) return;
    next.reset().fadeIn(0.18).play();
    if (this.activeAction) this.activeAction.fadeOut(0.18);
    this.activeAction = next;
  }

  setOutfit(outfitName) {
    this.outfit = outfitName;
    if (this.customModel) {
      this.group.remove(this.customModel);
      this.useGLB = false;
      this.mixer = null;
    }
    this.group.remove(this.human.root);
    this.human = buildYemeniHuman(outfitName, outfitName === 'maawis' ? 0 : 1);
    this.group.add(this.human.root);
  }

  setPosition(x, z) {
    const y = this.world.getElevation(x, z);
    this.group.position.set(x, y + 0.18, z);
  }

  setVisible(v) {
    this.group.visible = v;
  }

  update(dt, input, cameraYaw) {
    if (this.inVehicle) {
      const v = this.inVehicle;
      if (v.type === 'moto' && !this.useGLB) {
        this.group.visible = true;
        this.group.position.copy(v.group.position);
        this.group.position.y += 0.36;
        this.group.rotation.copy(v.group.rotation);
        this.human.poseMotoRider();
      } else {
        this.group.visible = false;
        this.group.position.copy(v.group.position);
      }
      return;
    }

    this.group.visible = true;
    this.group.rotation.x = 0;
    this.group.rotation.z = 0;

    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + input.joyY;
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.joyX;

    const mag = Math.hypot(moveX, moveZ);
    if (mag > 0.05) {
      const targetSpeed = input.sprint ? 9.5 : 4.8;
      const nx = moveX / Math.max(1, mag);
      const nz = moveZ / Math.max(1, mag);

      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const worldDirX = -sin * nz + cos * nx;
      const worldDirZ = -cos * nz - sin * nx;

      this.group.position.x += worldDirX * targetSpeed * dt;
      this.group.position.z += worldDirZ * targetSpeed * dt;

      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 12);

      if (this.mixer) {
        this._switchAction(input.sprint ? (this.actions.run || this.actions.walk) : (this.actions.walk || this.actions.run));
        this.mixer.update(dt);
      } else {
        this.walkCycle += dt * (input.sprint ? 12.5 : 7.8);
        this.human.animateWalk(this.walkCycle, input.sprint ? 1.0 : 0.72);
      }
      this.speed = targetSpeed;
    } else {
      if (this.mixer) {
        this._switchAction(this.actions.idle);
        this.mixer.update(dt);
      } else {
        this.human.animateWalk(0, 0);
      }
      this.speed = 0;
    }

    this.world.resolveCollision(this.group.position, 0.55);
    const groundY = this.world.getElevation(this.group.position.x, this.group.position.z);
    this.group.position.y = groundY + 0.18;
    this.group.rotation.y = this.yaw;
  }
}
