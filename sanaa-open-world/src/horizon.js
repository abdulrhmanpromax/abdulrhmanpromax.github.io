import * as THREE from 'three';

/**
 * The real mountains around Sana'a, built from the real SRTM 30 m elevation grid.
 *
 * The old horizon was a photograph wrapped round a cylinder with a few cones behind it.
 * This extrudes the actual terrain — Jabal Nuqum, Jabal Aiban, the Wadi Dahr ridge —
 * out to ~12 km in every direction, so the skyline you drive towards is the skyline
 * the city really sits in.
 */
export function buildRealMountains(world, grid) {
  if (!grid || !grid.elev || !grid.rows) return null;
  const { rows, cols, elev, bbox } = grid;
  const lat0 = world.data.meta.center[0];
  const lon0 = world.data.meta.center[1];
  const baseElev = world.data.meta.min_elev;

  const toX = (lon) => (lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180);
  const toZ = (lat) => -(lat - lat0) * 111320;

  const lats = [];
  const lons = [];
  for (let r = 0; r < rows; r++) lats.push(bbox[0] + (bbox[2] - bbox[0]) * (r / (rows - 1)));
  for (let c = 0; c < cols; c++) lons.push(bbox[1] + (bbox[3] - bbox[1]) * (c / (cols - 1)));

  const inside = (x, z) => Math.abs(x) < world.halfW - 30 && Math.abs(z) < world.halfH - 30;

  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const index = new Map();
  const col = new THREE.Color();
  const low = new THREE.Color('#b79b76');
  const rock = new THREE.Color('#8a7458');
  const high = new THREE.Color('#7d6b55');

  const vert = (r, c) => {
    const key = r * cols + c;
    if (index.has(key)) return index.get(key);
    const x = toX(lons[c]);
    const z = toZ(lats[r]);
    const y = (elev[key] - baseElev) * 0.9;
    const i = positions.length / 3;
    positions.push(x, y, z);
    const t = Math.min(1, Math.max(0, (elev[key] - baseElev) / 260));
    col.copy(low).lerp(rock, Math.min(1, t * 1.7)).lerp(high, Math.max(0, t - 0.55) * 1.4);
    colors.push(col.r, col.g, col.b);
    uvs.push(x / 220, z / 220);
    index.set(key, i);
    return i;
  };

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const x0 = toX(lons[c]);
      const x1 = toX(lons[c + 1]);
      const z0 = toZ(lats[r]);
      const z1 = toZ(lats[r + 1]);
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      if (inside(cx, cz)) continue;
      const a = vert(r, c);
      const b = vert(r, c + 1);
      const d = vert(r + 1, c);
      const e = vert(r + 1, c + 1);
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    flatShading: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = false;
  mesh.name = 'real-mountains';
  world.scene.add(mesh);
  world.mountains = mesh;
  console.log(`[world] real SRTM mountains: ${positions.length / 3} vertices out to ~12 km`);
  return mesh;
}
