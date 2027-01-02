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
    // subtle worn edge line (the raised pavements carry the real kerb)
    ctx.fillStyle = 'rgba(226,232,240,0.20)';
    ctx.fillRect(0, 0, 4, 512);
    ctx.fillRect(508, 0, 4, 512);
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

  // gravel, patches of packed earth and faint vehicle tracks
  for (let i = 0; i < 24000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const s = 1 + Math.random() * 4;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(128, 108, 84, 0.30)' : 'rgba(224, 210, 184, 0.30)';
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 12 + Math.random() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${Math.random() > 0.5 ? '160,140,112' : '205,188,160'},0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(120,102,80,0.12)';
  ctx.lineWidth = 6;
  for (let t = 0; t < 5; t++) {
    ctx.beginPath();
    const y0 = Math.random() * 512;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + 40, 340, y0 - 30, 512, y0 + 10);
    ctx.stroke();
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
  // Real Sana'ani palettes: mud brick, whitewashed limestone, muted blue shop block,
  // ochre commercial block, modern concrete-and-stone residential.
  const palettes = [
    { wall: '#b08b63', wall2: '#a37f59', stone: '#6d5c4c', trim: '#f2ebdc', shutter: '#2f5d3f', qamariya: true },
    { wall: '#ddd2bd', wall2: '#cfc2a9', stone: '#9a8d78', trim: '#fbf7ec', shutter: '#1f4d6b', qamariya: true },
    { wall: '#3c6076', wall2: '#35566a', stone: '#4c5b66', trim: '#e8eef2', shutter: '#22323c', qamariya: true },
    { wall: '#c3a37c', wall2: '#b5946f', stone: '#7a6553', trim: '#f4ecdd', shutter: '#8c2f24', qamariya: false },
    { wall: '#c9bda8', wall2: '#b9ad98', stone: '#6b6155', trim: '#f6f2e8', shutter: '#2d6a63', qamariya: false },
  ];

  return palettes.map((pal, pIdx) => {
    const W = 512, H = 512;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    const emC = makeCanvas(W, H);
    const emCtx = emC.getContext('2d');
    emCtx.fillStyle = '#000000';
    emCtx.fillRect(0, 0, W, H);

    // ---- plaster / brick wall ----
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, 0, W, H);

    // fine plaster grain
    for (let i = 0; i < 26000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const a = Math.random() * 0.06;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,45,30,${a})`;
      ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }

    // mud-brick courses (thin, uneven) on the upper wall
    for (let y = 0; y < H; y += 9) {
      ctx.fillStyle = `rgba(90,68,46,${0.05 + (y % 27 === 0 ? 0.05 : 0)})`;
      ctx.fillRect(0, y, W, 1);
    }

    // large soft plaster patches (repairs, weathering)
    for (let i = 0; i < 16; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const r = 24 + Math.random() * 70;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${Math.random() > 0.5 ? '255,255,255' : '70,54,38'},0.05)`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- floors ----
    const floors = 4;
    const floorH = H / floors;
    const winCols = 5;
    const winW = 46;
    const winH = 58;

    for (let f = 0; f < floors; f++) {
      const top = f * floorH;
      const groundFloor = f === floors - 1;

      // white gypsum string course between floors
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, top + floorH - 7, W, 6);
      ctx.fillStyle = 'rgba(0,0,0,0.10)';
      ctx.fillRect(0, top + floorH - 1, W, 2);

      if (groundFloor) {
        // stone base course
        ctx.fillStyle = pal.stone;
        ctx.fillRect(0, top + 40, W, floorH - 40);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        for (let y = top + 40; y < H; y += 16) ctx.fillRect(0, y, W, 1.6);
        for (let y = top + 40; y < H; y += 16) {
          const off = ((y / 16) % 2) * 20;
          for (let x = off; x < W; x += 40) ctx.fillRect(x, y, 1.6, 16);
        }

        // shopfronts / doors along the street
        for (let s = 0; s < 3; s++) {
          const sx = 16 + s * 166;
          const open = (s + pIdx) % 2 === 0;
          if (open) {
            ctx.fillStyle = '#2a2118';
            ctx.fillRect(sx, top + 74, 148, floorH - 80);
            ctx.fillStyle = '#e8c07a';
            ctx.fillRect(sx + 10, top + 84, 128, 12);
            emCtx.fillStyle = 'rgba(255,214,150,0.85)';
            emCtx.fillRect(sx + 8, top + 80, 132, floorH - 88);
            // goods on shelves
            for (let g = 0; g < 4; g++) {
              ctx.fillStyle = ['#b91c1c', '#166534', '#1d4ed8', '#a16207'][g];
              ctx.fillRect(sx + 16 + g * 32, top + 108, 24, 18);
            }
          } else {
            ctx.fillStyle = pal.shutter;
            ctx.fillRect(sx, top + 74, 148, floorH - 80);
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            for (let ry = top + 80; ry < H; ry += 9) ctx.fillRect(sx, ry, 148, 2);
          }
          // lintel
          ctx.fillStyle = pal.trim;
          ctx.fillRect(sx - 6, top + 64, 160, 10);
        }
        continue;
      }

      for (let col = 0; col < winCols; col++) {
        const wx = 16 + col * ((W - 32) / winCols) + ((W - 32) / winCols - winW) / 2;
        const wy = top + (floorH - winH) / 2 + 6;
        const lit = ((f * 7 + col * 5 + pIdx * 3) % 4) === 0;

        // recessed shadow around the opening
        ctx.fillStyle = 'rgba(40,28,18,0.35)';
        ctx.fillRect(wx - 7, wy - 7, winW + 14, winH + 14);

        // white gypsum frame
        ctx.fillStyle = pal.trim;
        ctx.fillRect(wx - 5, wy - 5, winW + 10, winH + 10);

        // dark interior
        ctx.fillStyle = lit ? '#3a2b1c' : '#161c22';
        ctx.fillRect(wx, wy, winW, winH);

        // wooden shutters, half open
        ctx.fillStyle = '#6b4a2c';
        const shutterOpen = (col + f) % 3;
        if (shutterOpen !== 2) {
          ctx.fillRect(wx, wy, winW * 0.34, winH);
          ctx.fillRect(wx + winW * 0.66, wy, winW * 0.34, winH);
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          for (let sy = wy + 4; sy < wy + winH; sy += 7) {
            ctx.fillRect(wx, sy, winW * 0.34, 1.4);
            ctx.fillRect(wx + winW * 0.66, sy, winW * 0.34, 1.4);
          }
        }

        // qamariya fan-light arch above the window
        if (pal.qamariya) {
          ctx.beginPath();
          ctx.arc(wx + winW / 2, wy - 2, winW / 2 + 3, Math.PI, 0);
          ctx.fillStyle = pal.trim;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(wx + winW / 2, wy - 2, winW / 2 - 2, Math.PI, 0);
          const gcol = lit ? '#f0b429' : (col % 2 ? '#2f4f6b' : '#6b3a3a');
          ctx.fillStyle = gcol;
          ctx.fill();
          // stained-glass rays
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.2;
          for (let a = 1; a < 6; a++) {
            const ang = Math.PI + (a / 6) * Math.PI;
            ctx.beginPath();
            ctx.moveTo(wx + winW / 2, wy - 2);
            ctx.lineTo(wx + winW / 2 + Math.cos(ang) * (winW / 2), wy - 2 + Math.sin(ang) * (winW / 2));
            ctx.stroke();
          }
          if (lit) {
            emCtx.fillStyle = 'rgba(255,190,110,0.9)';
            emCtx.beginPath();
            emCtx.arc(wx + winW / 2, wy - 2, winW / 2 - 2, Math.PI, 0);
            emCtx.fill();
          }
        }

        if (lit) {
          emCtx.fillStyle = 'rgba(255,214,150,0.85)';
          emCtx.fillRect(wx + 1, wy + 1, winW - 2, winH - 2);
        }

        // rain streaks below the sill
        ctx.fillStyle = 'rgba(60,45,30,0.10)';
        for (let st = 0; st < 3; st++) {
          ctx.fillRect(wx + 6 + st * 14, wy + winH + 6, 2, 14 + Math.random() * 26);
        }
      }

      // AC units / satellite dishes on some facades
      if ((f + pIdx) % 3 === 0) {
        const ax = 40 + ((pIdx * 97 + f * 53) % (W - 120));
        ctx.fillStyle = '#d7d9dc';
        ctx.fillRect(ax, top + floorH - 42, 34, 22);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        for (let g = 0; g < 6; g++) ctx.fillRect(ax + 3, top + floorH - 40 + g * 3, 28, 1.2);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(ax + 4, top + floorH - 20, 26, 4);
      }
    }

    // dirt and damp at the very bottom of the facade
    const baseGrad = ctx.createLinearGradient(0, H - 70, 0, H);
    baseGrad.addColorStop(0, 'rgba(70,55,40,0)');
    baseGrad.addColorStop(1, 'rgba(70,55,40,0.30)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, H - 70, W, 70);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    // walls are longer than one tile: without repeat the last column smears into a blank wall
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;

    const emissiveMap = new THREE.CanvasTexture(emC);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;

    return new THREE.MeshStandardMaterial({
      map,
      emissiveMap,
      emissive: new THREE.Color('#ffcf75'),
      emissiveIntensity: 0.05,
      roughness: 0.88,
      metalness: 0.02,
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

/** Plain weathered asphalt for the merged road network (no baked lane lines). */
export function createRoadTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#33363b';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 38 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v + 2})`;
    ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  // tar seams and patches
  for (let i = 0; i < 12; i++) {
    ctx.strokeStyle = `rgba(20,21,24,${0.25 + Math.random() * 0.25})`;
    ctx.lineWidth = 1 + Math.random() * 3;
    ctx.beginPath();
    const y0 = Math.random() * 512;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + 30, 340, y0 - 24, 512, y0 + 8);
    ctx.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const w = 30 + Math.random() * 90, h = 20 + Math.random() * 60;
    ctx.fillStyle = `rgba(${Math.random() > 0.5 ? '24,26,30' : '58,60,64'},0.20)`;
    ctx.fillRect(x, y, w, h);
  }
  // pale dust film, the way Sana'a roads look after a dry week
  ctx.fillStyle = 'rgba(196,178,146,0.10)';
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Lane markings for a whole carriageway: white edge lines, double yellow centre, dashed lanes. */
export function createMarkingTexture() {
  const W = 256, H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  // worn white edge lines
  ctx.fillStyle = 'rgba(240,242,238,0.72)';
  ctx.fillRect(5, 0, 5, H);
  ctx.fillRect(W - 10, 0, 5, H);

  // double solid yellow centre line
  ctx.fillStyle = 'rgba(226,178,38,0.9)';
  ctx.fillRect(W / 2 - 9, 0, 5, H);
  ctx.fillRect(W / 2 + 4, 0, 5, H);

  // dashed white lane dividers
  ctx.fillStyle = 'rgba(238,241,245,0.6)';
  for (let y = 0; y < H; y += 128) {
    ctx.fillRect(W / 4, y + 10, 4, 72);
    ctx.fillRect((W * 3) / 4, y + 10, 4, 72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
