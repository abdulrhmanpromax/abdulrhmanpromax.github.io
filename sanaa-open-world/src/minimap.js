/** Crisp circular 2D radar minimap showing real OSM roads, vehicles & mission marker */
export class Minimap {
  constructor(canvas, worldData) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.roads = worldData.roads;
    this.anchors = worldData.anchors;
    this.scale = 0.28; // pixels per meter (~290m radius visible)
  }

  render(playerPos, playerYaw, vehicles, missionPos) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Draw real roads around player
    for (const r of this.roads) {
      const isMain = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(r.t);
      ctx.beginPath();
      let started = false;
      for (const [rx, rz] of r.p) {
        const sx = cx + (rx - playerPos.x) * this.scale;
        const sy = cy + (rz - playerPos.z) * this.scale;
        if (!started) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
      ctx.strokeStyle = isMain ? '#64748b' : '#334155';
      ctx.lineWidth = isMain ? 3.2 : 1.4;
      ctx.stroke();
    }

    // Draw anchor roundabouts
    for (const a of this.anchors) {
      const sx = cx + (a.x - playerPos.x) * this.scale;
      const sy = cy + (a.z - playerPos.z) * this.scale;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw parked vehicles
    for (const v of vehicles) {
      const sx = cx + (v.group.position.x - playerPos.x) * this.scale;
      const sy = cy + (v.group.position.z - playerPos.z) * this.scale;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
    }

    // Draw mission target (clamped to radar edge if far)
    if (missionPos) {
      let dx = (missionPos.x - playerPos.x) * this.scale;
      let dy = (missionPos.z - playerPos.z) * this.scale;
      const dist = Math.hypot(dx, dy);
      const maxR = cx - 9;
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw player directional arrow in center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
