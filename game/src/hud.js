// Cherry Blossom Tokyo Street GP — heads-up display.
// One file, one job: everything drawn in screen space. Hierarchy first:
// LAP and SPEED are the biggest numbers on screen, POS next, then BEST LAP
// and the clock; the minimap shows the whole track outline with live dots.
// Nothing in the HUD ever covers the road ahead of the player.
import {
  VIEW_W, VIEW_H, TOTAL_LAPS, PALETTE, CONTROLS_HINT, GAME_TITLE,
  kmhOf, formatLapTime,
} from './config.js';
import { countdownLabel } from './race.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, weight, align) {
  ctx.font = (weight || '700') + ' ' + size + 'px system-ui, sans-serif';
  ctx.fillStyle = color || PALETTE.hudText;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export function drawMinimap(ctx, track, cars, x, y, w, h) {
  const b = track.bounds;
  const sx = w / (b.maxX - b.minX);
  const sy = h / (b.maxY - b.minY);
  const scale = Math.min(sx, sy) * 0.92;
  const ox = x + (w - (b.maxX - b.minX) * scale) / 2;
  const oy = y + (h - (b.maxY - b.minY) * scale) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ox + (track.points[0][0] - b.minX) * scale, oy + (track.points[0][1] - b.minY) * scale);
  for (const p of track.points) ctx.lineTo(ox + (p[0] - b.minX) * scale, oy + (p[1] - b.minY) * scale);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = PALETTE.hudAccent;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const car of cars) {
    const cx = ox + (car.x - b.minX) * scale;
    const cy = oy + (car.y - b.minY) * scale;
    ctx.fillStyle = car.slot === 0 ? '#ffffff' : car.color;
    ctx.beginPath();
    ctx.arc(cx, cy, car.slot === 0 ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (car.slot === 0) {
      ctx.strokeStyle = '#e5383b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawHud(ctx, race, player, cars, track, time) {
  const trackLabel = 'LAP ' + Math.min(player.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS;
  // Top-left: lap, clock, best lap.
  panel(ctx, 16, 14, 250, 108);
  text(ctx, trackLabel, 32, 56, 40, race.lapFlash > 0 ? PALETTE.hudGold : PALETTE.hudText, '800');
  text(ctx, 'TIME  ' + formatLapTime(race.raceTime), 32, 84, 17, '#dfe6ff', '600');
  text(ctx, 'BEST  ' + formatLapTime(player.bestLap), 32, 108, 17, PALETTE.hudAccent, '600');

  // Top-right: position + minimap.
  panel(ctx, VIEW_W - 266, 14, 250, 108);
  text(ctx, 'POS', VIEW_W - 250, 44, 18, '#dfe6ff', '700');
  text(ctx, player.position + '/8', VIEW_W - 196, 58, 40, PALETTE.hudGold, '800');
  text(ctx, player.drifting ? 'DRIFT!' : (player.offTrack ? 'OFF TRACK' : 'TOKYO • NIGHT'), VIEW_W - 250, 104, 15, player.drifting ? '#ffb7d5' : '#9fb2d8', '700');
  panel(ctx, VIEW_W - 266, 130, 250, 132);
  text(ctx, 'TRACK MAP', VIEW_W - 250, 152, 13, '#9fb2d8', '700');
  drawMinimap(ctx, track, cars, VIEW_W - 258, 158, 234, 98);

  // Bottom-right: speed, huge, with a bar under it.
  panel(ctx, VIEW_W - 226, VIEW_H - 96, 210, 80);
  text(ctx, String(kmhOf(player.speed)), VIEW_W - 104, VIEW_H - 34, 52, PALETTE.hudText, '800', 'right');
  text(ctx, 'km/h', VIEW_W - 28, VIEW_H - 34, 18, PALETTE.hudAccent, '700', 'right');
  const speedRatio = Math.min(1, Math.abs(player.speed) / 620);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(VIEW_W - 210, VIEW_H - 26, 178, 6);
  ctx.fillStyle = speedRatio > 0.85 ? PALETTE.hudGold : PALETTE.hudAccent;
  ctx.fillRect(VIEW_W - 210, VIEW_H - 26, 178 * speedRatio, 6);

  // Bottom-left: title + controls.
  text(ctx, GAME_TITLE, 18, VIEW_H - 56, 16, PALETTE.hudAccent, '800');
  text(ctx, CONTROLS_HINT, 18, VIEW_H - 30, 13, 'rgba(255,255,255,0.75)', '500');

  // Centre flash message (lap / finish).
  if (race.messageT > 0) {
    const alpha = Math.min(1, race.messageT);
    ctx.save();
    ctx.globalAlpha = alpha;
    text(ctx, race.message, VIEW_W / 2, 190, 54, PALETTE.hudGold, '800', 'center');
    ctx.restore();
  }

  // Countdown lights.
  if (race.state === 'countdown') {
    const label = countdownLabel(race);
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 18, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.shadowColor = '#ff8fbf';
    ctx.shadowBlur = 40;
    text(ctx, label, VIEW_W / 2, VIEW_H / 2 + 40, 150, '#ffffff', '800', 'center');
    ctx.restore();
    text(ctx, 'GET READY — 8 CARS, 3 LAPS', VIEW_W / 2, VIEW_H / 2 + 110, 22, PALETTE.hudAccent, '700', 'center');
  } else if (race.state === 'racing' && race.raceTime < 0.9) {
    ctx.save();
    ctx.shadowColor = '#7dffb0';
    ctx.shadowBlur = 40;
    text(ctx, 'GO!', VIEW_W / 2, VIEW_H / 2 + 40, 130, '#7dffb0', '800', 'center');
    ctx.restore();
  }

  // Pause veil.
  if (race.paused) {
    ctx.fillStyle = 'rgba(5, 8, 18, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED', VIEW_W / 2, VIEW_H / 2, 64, '#ffffff', '800', 'center');
    text(ctx, 'P to resume  •  R to restart', VIEW_W / 2, VIEW_H / 2 + 48, 20, PALETTE.hudAccent, '600', 'center');
  }
}

export function drawResults(ctx, race, order) {
  const w = 640;
  const h = 92 + order.length * 36;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2 - 10;
  ctx.fillStyle = 'rgba(5, 8, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, x, y, w, h);
  text(ctx, '🏁  RACE COMPLETE  —  TOKYO STREET GP', x + 28, y + 44, 22, PALETTE.hudGold, '800');
  text(ctx, 'Your time  ' + formatLapTime(race.finishTime) + '   •   Best lap  ' + formatLapTime(race.cars[0].bestLap), x + 28, y + 72, 16, '#dfe6ff', '600');
  order.forEach((car, i) => {
    const ry = y + 96 + i * 36;
    const isPlayer = car.slot === 0;
    text(ctx, String(i + 1), x + 28, ry + 12, 18, isPlayer ? PALETTE.hudGold : '#ffffff', '800');
    text(ctx, car.name + (isPlayer ? '  (YOU)' : ''), x + 64, ry + 12, 17, isPlayer ? '#ffb7d5' : '#ffffff', isPlayer ? '800' : '600');
    text(ctx, car.finished ? formatLapTime(car.finishTime) : 'DNF', x + w - 168, ry + 12, 17, '#dfe6ff', '600', 'right');
    text(ctx, 'BEST ' + formatLapTime(car.bestLap), x + w - 28, ry + 12, 14, '#9fb2d8', '600', 'right');
  });
  text(ctx, 'Press R to race again', VIEW_W / 2, y + h + 34, 18, PALETTE.hudAccent, '700', 'center');
}
