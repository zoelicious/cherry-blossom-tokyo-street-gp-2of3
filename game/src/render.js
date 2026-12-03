// Cherry Blossom Tokyo Street GP — world rendering.
// One file, one job: paint the night city, the wet street, the neon signs,
// the falling petals and every car, under a camera that follows the player.
// The camera never rotates: north stays up, so the track's shape reads from
// a single screenshot.
import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, TRACK_HALF_WIDTH,
  PALETTE, NEON_SIGNS,
} from './config.js';
import { mulberry32, range, intRange } from './rng.js';
import { nearestOnTrack, trackPointAt } from './track.js';
import { drawCar } from './car.js';

// City blocks placed on a grid, skipping any block the road crosses.
export function createWorld(track) {
  const rng = mulberry32(20261202);
  const buildings = [];
  for (let gx = 0; gx < 9; gx++) {
    for (let gy = 0; gy < 6; gy++) {
      const x = 60 + gx * 310 + range(rng, -30, 30);
      const y = 60 + gy * 300 + range(rng, -30, 30);
      const w = range(rng, 170, 250);
      const h = range(rng, 150, 230);
      const cx = x + w / 2;
      const cy = y + h / 2;
      if (nearestOnTrack(track, cx, cy).dist < TRACK_HALF_WIDTH + 150) continue;
      const windows = [];
      const cols = intRange(rng, 3, 6);
      const rows = intRange(rng, 3, 5);
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          if (rng() < 0.55) windows.push([12 + c * ((w - 24) / cols), 12 + r * ((h - 24) / rows)]);
        }
      }
      buildings.push({ x, y, w, h, shade: rng() < 0.5 ? 0 : 1, windows });
    }
  }
  const petals = [];
  for (let i = 0; i < 110; i++) {
    petals.push({
      x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
      size: range(rng, 3, 7), speed: range(rng, 12, 34),
      sway: range(rng, 0.4, 1.4), phase: range(rng, 0, Math.PI * 2),
      pink: rng() < 0.75,
    });
  }
  return { buildings, petals, signs: NEON_SIGNS };
}

function drawBackground(ctx, world, cam) {
  ctx.fillStyle = PALETTE.nightSky;
  ctx.fillRect(cam.x - VIEW_W / 2 / cam.zoom - 40, cam.y - VIEW_H / 2 / cam.zoom - 40, VIEW_W / cam.zoom + 80, VIEW_H / cam.zoom + 80);
  // Faint street grid under everything, for the city feel.
  ctx.strokeStyle = 'rgba(120, 150, 220, 0.07)';
  ctx.lineWidth = 10;
  for (let x = 0; x <= WORLD_W; x += 310) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); ctx.stroke();
  }
  for (let y = 0; y <= WORLD_H; y += 300) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke();
  }
  for (const b of world.buildings) {
    ctx.fillStyle = b.shade === 0 ? PALETTE.cityBlock : PALETTE.cityBlock2;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = 'rgba(140, 170, 230, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    for (const [wx, wy] of b.windows) {
      ctx.fillStyle = 'rgba(255, 214, 120, 0.5)';
      ctx.fillRect(b.x + wx, b.y + wy, 10, 8);
    }
  }
}

function drawRoad(ctx, track) {
  const pts = track.points;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Kerb glow, then asphalt.
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.strokeStyle = '#3a4152';
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 14;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.road;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  ctx.stroke();
  // Wet-asphalt sheen: pale streaks down the middle of the straights.
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.10)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.stroke();
  // Centre dashes.
  ctx.strokeStyle = PALETTE.roadCentre;
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 34]);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  // White edge lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.stroke();
  // Red/white kerbs on the two tightest corners (hairpin + 90-degree).
  for (const s of [track.total * 0.62, track.total * 0.86]) {
    const p = trackPointAt(track, s);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    for (let i = -3; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? PALETTE.kerbRed : PALETTE.kerbWhite;
      ctx.fillRect(i * 16, -TRACK_HALF_WIDTH - 8, 16, 10);
      ctx.fillRect(i * 16, TRACK_HALF_WIDTH - 2, 16, 10);
    }
    ctx.restore();
  }
}

function drawStartLine(ctx, track) {
  const p = trackPointAt(track, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + Math.PI / 2);
  const half = TRACK_HALF_WIDTH;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(-half + c * (half * 2 / 8), -14 + r * 14, half * 2 / 8, 14);
    }
  }
  ctx.restore();
}

function drawSkids(ctx, skidMarks) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const m of skidMarks) {
    ctx.strokeStyle = 'rgba(12, 12, 16, ' + (0.55 * m.life).toFixed(2) + ')';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(m.x - Math.cos(m.angle) * 10, m.y - Math.sin(m.angle) * 10);
    ctx.lineTo(m.x + Math.cos(m.angle) * 10, m.y + Math.sin(m.angle) * 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSigns(ctx, world, time) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const sign of world.signs) {
    ctx.font = '800 ' + sign.size + 'px system-ui, sans-serif';
    ctx.shadowColor = sign.color;
    ctx.shadowBlur = 18 + Math.sin(time * 2 + sign.x) * 4;
    ctx.fillStyle = sign.color;
    ctx.fillText(sign.text, sign.x, sign.y);
  }
  ctx.restore();
}

// Wet asphalt mirrors the neon: soft coloured streaks on the road near signs.
function drawNeonReflections(ctx, world, track) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sign of world.signs) {
    const near = nearestOnTrack(track, sign.x, sign.y);
    if (near.dist > TRACK_HALF_WIDTH + 260) continue;
    const p = trackPointAt(track, near.s);
    const grad = ctx.createLinearGradient(p.x - 90, p.y, p.x + 90, p.y);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, sign.color + '2e');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-90, -TRACK_HALF_WIDTH + 8, 180, TRACK_HALF_WIDTH * 2 - 16);
    ctx.restore();
  }
  ctx.restore();
}

function drawPetals(ctx, world, cam, dt, time) {
  ctx.save();
  for (const p of world.petals) {
    p.y += p.speed * dt;
    p.x += Math.sin(time * p.sway + p.phase) * 14 * dt;
    if (p.y > cam.y + VIEW_H / 2 / cam.zoom + 30) {
      p.y = cam.y - VIEW_H / 2 / cam.zoom - 30;
      p.x = cam.x + (Math.random() - 0.5) * (VIEW_W / cam.zoom + 200);
    }
    if (p.x < cam.x - VIEW_W / 2 / cam.zoom - 40) p.x = cam.x + VIEW_W / 2 / cam.zoom + 40;
    if (p.x > cam.x + VIEW_W / 2 / cam.zoom + 40) p.x = cam.x - VIEW_W / 2 / cam.zoom - 40;
    ctx.fillStyle = p.pink ? 'rgba(255, 183, 213, 0.85)' : 'rgba(255, 143, 191, 0.85)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, Math.sin(time + p.phase) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWorld(ctx, world, track, cars, skidMarks, cam, dt, time) {
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawBackground(ctx, world, cam);
  drawRoad(ctx, track);
  drawNeonReflections(ctx, world, track);
  drawStartLine(ctx, track);
  drawSkids(ctx, skidMarks);
  drawSigns(ctx, world, time);
  const sorted = [...cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car, car.slot === 0, time);
  drawPetals(ctx, world, cam, dt, time);
  ctx.restore();
  // Night vignette, screen space.
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(2,4,12,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
