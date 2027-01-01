import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** High-detail weathered Yemeni asphalt with curbs & road markings */
export function createAsphaltTexture(hasDoubleLine = true) {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2b2e33';
  ctx.fillRect(0, 0, 512, 512);

  // Realistic road aggregate noise
  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 34 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle asphalt cracks & tire wear
  ctx.fillStyle = 'rgba(18, 20, 24, 0.28)';
  ctx.fillRect(105, 0, 76, 512);
  ctx.fillRect(331, 0, 76, 512);

  // Dusty Yemeni roadside sand drift
  const gradL = ctx.createLinearGradient(0, 0, 52, 0);
  gradL.addColorStop(0, 'rgba(176, 152, 120, 0.72)');
  gradL.addColorStop(1, 'rgba(176, 152, 120, 0)');
  ctx.fillStyle = gradL;
  ctx.fillRect(0, 0, 52, 512);

  const gradR = ctx.createLinearGradient(512, 0, 460, 0);
  gradR.addColorStop(0, 'rgba(176, 152, 120, 0.72)');
  gradR.addColorStop(1, 'rgba(176, 152, 120, 0)');
  ctx.fillStyle = gradR;
  ctx.fillRect(460, 0, 52, 512);

  if (hasDoubleLine) {
    // Yellow-and-black Yemeni painted curb edges
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#eab308' : '#18181b';
      ctx.fillRect(0, y, 10, 32);
      ctx.fillRect(502, y, 10, 32);
    }
    // Double yellow center line
    ctx.fillStyle = 'rgba(234, 179, 8, 0.85)';
    ctx.fillRect(247, 0, 6, 512);
    ctx.fillRect(259, 0, 6, 512);
    // Dashed lane dividers
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    for (let y = 16; y < 512; y += 96) {
      ctx.fillRect(132, y, 5, 44);
      ctx.fillRect(375, y, 5, 44);
    }
  } else {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (let y = 20; y < 512; y += 96) {
      ctx.fillRect(253, y, 6, 42);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Realistic Sana'a limestone & earth city ground texture */
export function createTerrainTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#bca78a';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 4;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(138, 118, 92, 0.28)' : 'rgba(218, 202, 175, 0.28)';
    ctx.fillRect(x, y, s, s);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 90);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 5 Authentic Sana'ani & Yemeni Architectural Facades (Diffuse + Night Emissive Map) */
export function createYemeniFacadeMaterials() {
  const palettes = [
    { wall: '#b88d65', stone: '#6b5a4d', trim: '#f8f5ee', shutter: '#1d4ed8', qamariya: true },  // Classic Sana'ani brick + Habash stone + Qamariya
    { wall: '#dfd5c3', stone: '#9e927f', trim: '#ffffff', shutter: '#15803d', qamariya: true },  // Sana'a white/cream limestone
    { wall: '#2e5d8f', stone: '#475569', trim: '#e2e8f0', shutter: '#1e293b', qamariya: true },  // Iconic painted Yemeni blue shop building (like Hizyaz!)
    { wall: '#c9a984', stone: '#7a6352', trim: '#f1ede4', shutter: '#991b1b', qamariya: false }, // Commercial ochre block with red shutters
    { wall: '#cbbba4', stone: '#57534e', trim: '#f5f5f4', shutter: '#0f766e', qamariya: false }, // Modern Sana'a residential stone
  ];

  return palettes.map((pal, pIdx) => {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');

    const emC = makeCanvas(512, 512);
    const emCtx = emC.getContext('2d');
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, 512, 512);

    // Upper facade wall
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, 0, 512, 368);

    // Lower stone base (أحجار صنعانية)
    ctx.fillStyle = pal.stone;
    ctx.fillRect(0, 368, 512, 144);

    // Stone & brick course lines
    ctx.fillStyle = 'rgba(0,0,0,0.11)';
    for (let y = 0; y < 512; y += 14) {
      ctx.fillRect(0, y, 512, 1.5);
    }
    for (let y = 368; y < 512; y += 14) {
      const off = ((y / 14) % 2) * 18;
      for (let x = off; x < 512; x += 36) {
        ctx.fillRect(x, y, 1.5, 14);
      }
    }

    // Intricate Sana'ani white gypsum decorative friezes (حزام جصي صنعاني)
    if (pal.qamariya) {
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, 14, 512, 10);
      ctx.fillRect(0, 132, 512, 6);
      ctx.fillRect(0, 248, 512, 6);
      ctx.fillRect(0, 362, 512, 8);
      // Decorative锯齿 triangles
      for (let x = 0; x < 512; x += 16) {
        ctx.fillRect(x, 26, 8, 5);
      }
    }

    // 3 Upper floors x 4 windows
    for (let floor = 0; floor < 3; floor++) {
      const wy = 48 + floor * 108;
      for (let col = 0; col < 4; col++) {
        const wx = 28 + col * 122;
        const lit = ((floor * 5 + col * 3 + pIdx) % 3) === 0;

        // Gypsum frame
        ctx.fillStyle = pal.trim;
        ctx.fillRect(wx - 5, wy - 4, 66, 68);

        // Window glass
        ctx.fillStyle = lit ? '#2b3a4a' : '#151d28';
        ctx.fillRect(wx, wy, 56, 60);

        // Window mullions (wooden bars)
        ctx.fillStyle = '#4a3525';
        ctx.fillRect(wx + 26, wy, 4, 60);
        ctx.fillRect(wx, wy + 28, 56, 4);

        // Qamariya stained-glass arch
        if (pal.qamariya) {
          ctx.beginPath();
          ctx.arc(wx + 28, wy, 28, Math.PI, 0);
          ctx.fillStyle = pal.trim;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(wx + 28, wy, 21, Math.PI, 0);
          ctx.fillStyle = lit ? '#f59e0b' : '#334155';
          ctx.fill();
        }

        // Warm night window emission
        if (lit) {
          emCtx.fillStyle = '#ffd580';
          emCtx.fillRect(wx + 2, wy + 2, 52, 56);
          if (pal.qamariya) {
            emCtx.beginPath();
            emCtx.arc(wx + 28, wy, 20, Math.PI, 0);
            emCtx.fillStyle = '#fb923c';
            emCtx.fill();
          }
        }
      }
    }

    // Ground floor Yemeni shopfronts (3 shops with rolling shutters + warm interior light)
    for (let s = 0; s < 3; s++) {
      const sx = 18 + s * 164;
      const openShop = (s + pIdx) % 2 === 0;
      if (openShop) {
        // Open lit Yemeni shop interior
        ctx.fillStyle = '#3b2f24';
        ctx.fillRect(sx, 392, 140, 120);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(sx + 8, 398, 124, 14);
        emCtx.fillStyle = '#ffdf9e';
        emCtx.fillRect(sx + 6, 396, 128, 108);
      } else {
        // Corrugated metal rolling shutter
        ctx.fillStyle = pal.shutter;
        ctx.fillRect(sx, 392, 140, 120);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (let ry = 400; ry < 512; ry += 10) {
          ctx.fillRect(sx, ry, 140, 2.5);
        }
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    const emissiveMap = new THREE.CanvasTexture(emC);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;

    return new THREE.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new THREE.Color('#ffcf75'),
      emissiveIntensity: 0.08,
      roughness: 0.84,
      metalness: 0.03,
    });
  });
}

/** Crisp Arabic shopfront signboard (Yemeni commercial style) */
export function createShopSignTexture(text, variant = 0) {
  const themes = [
    { bg: '#1e40af', fg: '#ffffff', accent: '#facc15', sub: 'مواد بناء وكهرباء' },
    { bg: '#166534', fg: '#fef08a', accent: '#ffffff', sub: 'صنعاء — خدمات متكاملة' },
    { bg: '#991b1b', fg: '#ffffff', accent: '#fbbf24', sub: 'أفران ومعجنات طازجة' },
    { bg: '#0f172a', fg: '#f8fafc', accent: '#38bdf8', sub: 'تجارة عامة وقطع غيار' },
    { bg: '#b45309', fg: '#ffffff', accent: '#fef08a', sub: 'عصائر طازجة وبقالة' },
  ];
  const t = themes[variant % themes.length];
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');

  ctx.fillStyle = t.bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = t.accent;
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.fillStyle = t.fg;
  ctx.font = '800 44px Tajawal, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.fillText(text.slice(0, 24), 256, 52);

  ctx.fillStyle = t.accent;
  ctx.font = '700 22px Tajawal, sans-serif';
  ctx.fillText(t.sub, 256, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Authentic Yemeni Ma'awis striped fabric texture */
export function createMaawisTexture(baseColor = '#7c2d12', stripeColor = '#eab308') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 0; x < 128; x += 12) ctx.fillRect(x, 0, 4, 128);

  // Iconic decorative Yemeni lower border embroidery (حاشية المعوز)
  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 96, 128, 8);
  ctx.fillRect(0, 112, 128, 5);
  ctx.fillStyle = '#f8fafc';
  for (let x = 4; x < 128; x += 12) ctx.fillRect(x, 105, 6, 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
