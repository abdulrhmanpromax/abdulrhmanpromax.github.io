import * as THREE from 'three';

/**
 * Live Sana'a weather: the highland city swings between hard sun, dust haze blown in from
 * the eastern desert, grey overcast and short heavy rain. States blend smoothly, rain falls
 * around the player, roads darken when wet and the sky, fog and light follow the weather.
 */

const STATES = {
  clear: { label: 'صحو', icon: '☀️', fog: 0.62, sun: 1.0, ambient: 1.0, cloud: 0.0, rain: 0.0, wind: 0.12, wet: 0.0, tint: '#ffffff' },
  hazy: { label: 'غبار خفيف', icon: '🌫️', fog: 1.5, sun: 0.86, ambient: 0.96, cloud: 0.3, rain: 0.0, wind: 0.45, wet: 0.0, tint: '#e9dcc6' },
  dusty: { label: 'عاصفة غبار', icon: '🌪️', fog: 3.1, sun: 0.52, ambient: 0.82, cloud: 0.55, rain: 0.0, wind: 0.95, wet: 0.0, tint: '#c9a97a' },
  overcast: { label: 'غائم', icon: '☁️', fog: 1.7, sun: 0.58, ambient: 0.86, cloud: 0.85, rain: 0.0, wind: 0.3, wet: 0.0, tint: '#cfd6dd' },
  rain: { label: 'مطر', icon: '🌧️', fog: 2.4, sun: 0.34, ambient: 0.72, cloud: 0.95, rain: 1.0, wind: 0.5, wet: 1.0, tint: '#a9b6c2' },
  storm: { label: 'عاصفة مطرية', icon: '⛈️', fog: 3.4, sun: 0.22, ambient: 0.6, cloud: 1.0, rain: 1.7, wind: 0.95, wet: 1.0, tint: '#8d9aa6' },
};

const ORDER = ['clear', 'hazy', 'dusty', 'overcast', 'rain', 'storm'];

export class Weather {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.state = 'clear';
    this.prev = 'clear';
    this.blend = 1;
    this.timer = 70 + Math.random() * 60;
    this.values = { ...STATES.clear };
    this.target = { ...STATES.clear };
    this.rainAmount = 0;
    this.wet = 0;
    this.flash = 0;

    this._buildRain();
  }

  _buildRain() {
    const COUNT = 2600;
    const positions = new Float32Array(COUNT * 6);   // 2 vertices per drop
    const speeds = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      const x = (Math.random() - 0.5) * 70;
      const y = Math.random() * 42;
      const z = (Math.random() - 0.5) * 70;
      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x;
      positions[i * 6 + 4] = y - 0.9 - Math.random() * 0.7;
      positions[i * 6 + 5] = z;
      speeds[i] = 26 + Math.random() * 16;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#c7d6e4', transparent: true, opacity: 0, depthWrite: false,
    });
    this.rain = new THREE.LineSegments(geo, mat);
    this.rain.frustumCulled = false;
    this.rainSpeeds = speeds;
    this.rainCount = COUNT;
    this.rain.visible = false;
    this.scene.add(this.rain);
  }

  /** Choose the next weather state with weights that fit Sana'a's highland climate. */
  _pickNext() {
    const weights = {
      clear: 34, hazy: 22, dusty: 12, overcast: 16, rain: 12, storm: 4,
    };
    if (this.state === 'rain' || this.state === 'storm') weights.overcast += 25;
    if (this.state === 'dusty') weights.clear += 25;
    let total = 0;
    for (const k of ORDER) total += weights[k];
    let r = Math.random() * total;
    for (const k of ORDER) {
      r -= weights[k];
      if (r <= 0) return k;
    }
    return 'clear';
  }

  setState(name, instant = false) {
    if (!STATES[name]) return;
    this.prev = this.state;
    this.state = name;
    this.target = { ...STATES[name] };
    this.blend = instant ? 1 : 0;
    if (instant) this.values = { ...this.target };
  }

  /**
   * @param {number} dt seconds
   * @param {THREE.Vector3} focus player position, so rain always surrounds them
   * @param {object} env base environment from the time preset
   */
  update(dt, focus, env) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.setState(this._pickNext());
      this.timer = 80 + Math.random() * 90;
    }
    this.blend = Math.min(1, this.blend + dt / 9);   // ~9s transition

    // ease every value toward the target
    const ease = Math.min(1, dt * 0.9);
    for (const k of Object.keys(this.target)) {
      if (typeof this.target[k] === 'number') {
        this.values[k] += (this.target[k] - this.values[k]) * ease;
      }
    }
    if (this.values.rain !== undefined) this.rainAmount = this.values.rain;

    // --- rain ---
    const amount = this.values.rain;
    this.rain.visible = amount > 0.05;
    if (this.rain.visible) {
      this.rain.material.opacity = Math.min(0.75, amount * 0.5);
      this.rain.position.set(focus.x, 0, focus.z);
      const pos = this.rain.geometry.attributes.position;
      const wind = this.values.wind * 6;
      for (let i = 0; i < this.rainCount; i++) {
        const iy = i * 6 + 1;
        const iy2 = i * 6 + 4;
        let y = pos.getY(iy) - this.rainSpeeds[i] * dt * Math.min(1.6, amount);
        let x = pos.getX(i * 6) + wind * dt;
        if (y < -2) {
          y = 40 + Math.random() * 6;
          x = (Math.random() - 0.5) * 70;
        }
        if (x > 35) x -= 70;
        pos.setX(i * 6, x);
        pos.setX(i * 6 + 3, x + wind * 0.02);
        pos.setY(iy, y);
        pos.setY(iy2, y - 0.9 - Math.random() * 0.5);
      }
      pos.needsUpdate = true;
    }

    // --- wet roads ---
    this.wet += (this.values.wet - this.wet) * Math.min(1, dt * 0.25);
    if (this.world.setWetness) this.world.setWetness(this.wet);

    // --- lightning in a storm ---
    if (this.state === 'storm' && Math.random() < dt * 0.12) this.flash = 1;
    this.flash = Math.max(0, this.flash - dt * 2.4);

    return {
      fogScale: this.values.fog,
      sunScale: this.values.sun,
      ambientScale: this.values.ambient,
      cloud: this.values.cloud,
      tint: new THREE.Color(this.values.tint),
      wind: this.values.wind,
      flash: this.flash,
      label: STATES[this.state].label,
      icon: STATES[this.state].icon,
      rain: amount,
    };
  }
}

export { STATES as WEATHER_STATES };
