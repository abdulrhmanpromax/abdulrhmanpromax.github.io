import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

/**
 * AAA Asset Loader (GLB + Draco + Meshopt + HDRI).
 * Auto-orients cars along +Z, normalizes real-world length/height, and caches clones.
 */
export class AssetLoader {
  constructor() {
    this.gltf = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/');
    this.gltf.setDRACOLoader(draco);
    this.gltf.setMeshoptDecoder(MeshoptDecoder);
    this.rgbe = new RGBELoader();
    this.cache = new Map();
    this.hdriCache = new Map();
  }

  /** Load & normalize a .glb model (by targetLength for vehicles, or targetHeight for humans) */
  async loadGLB(path, { targetHeight = null, targetLength = null, rotateY = 0, autoAlignZ = false } = {}) {
    const cacheKey = `${path}|${targetHeight}|${targetLength}|${rotateY}|${autoAlignZ}`;
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      return cached ? { scene: cached.scene.clone(true), animations: cached.animations } : null;
    }
    try {
      const res = await fetch(path, { method: 'HEAD' });
      if (!res.ok) {
        this.cache.set(cacheKey, null);
        return null;
      }
      const gltf = await this.gltf.loadAsync(path);
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material) {
            obj.material.envMapIntensity = 1.15;
          }
        }
      });

      const wrapper = new THREE.Group();
      if (rotateY) model.rotation.y = rotateY;
      wrapper.add(model);

      // Auto-align long axis of vehicle models along Z
      let box = new THREE.Box3().setFromObject(wrapper);
      let size = box.getSize(new THREE.Vector3());
      if (autoAlignZ && size.x > size.z * 1.12) {
        model.rotation.y += Math.PI / 2;
        box = new THREE.Box3().setFromObject(wrapper);
        size = box.getSize(new THREE.Vector3());
      }

      if (targetLength && size.z > 0.001) {
        model.scale.setScalar(targetLength / size.z);
      } else if (targetHeight && size.y > 0.001) {
        model.scale.setScalar(targetHeight / size.y);
      }

      box = new THREE.Box3().setFromObject(wrapper);
      const center = box.getCenter(new THREE.Vector3());
      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= box.min.y;

      this.cache.set(cacheKey, { scene: wrapper, animations: gltf.animations || [] });
      return { scene: wrapper.clone(true), animations: gltf.animations || [] };
    } catch (e) {
      console.warn('GLB load skipped:', path, e);
      this.cache.set(cacheKey, null);
      return null;
    }
  }

  /** Load & cache HDRI environment map for photorealistic sky & car reflections */
  async loadHDRI(path, scene, renderer) {
    try {
      if (this.hdriCache.has(path)) {
        const { env, bg } = this.hdriCache.get(path);
        scene.environment = env;
        scene.background = bg;
        return true;
      }
      const res = await fetch(path, { method: 'HEAD' });
      if (!res.ok) return false;
      const tex = await this.rgbe.loadAsync(path);
      tex.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromEquirectangular(tex).texture;
      pmrem.dispose();
      this.hdriCache.set(path, { env, bg: tex });
      scene.environment = env;
      scene.background = tex;
      return true;
    } catch {
      return false;
    }
  }
}
