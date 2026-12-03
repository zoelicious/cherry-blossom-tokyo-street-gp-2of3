// Cherry Blossom Tokyo Street GP — the street circuit.
// One file, one job: the centreline, its geometry (nearest point, distance
// along the lap, curvature) and the road painting. The track is a closed
// Tokyo street loop: a long bottom straight with the start/finish, a tight
// 90-degree right-hander, an S-chicane across the top, and a hairpin down
// the left side that rewards braking early.
import { TRACK_HALF_WIDTH } from './config.js';

// Control points, clockwise around the loop (y grows downwards).
export const TRACK_POINTS = [
  [420, 1560], [1000, 1640], [1750, 1640], [2320, 1580],
  [2560, 1420], [2600, 950], [2520, 480], [2280, 320],
  [1700, 300], [1480, 330], [1360, 500], [1180, 540],
  [1020, 380], [700, 300], [430, 340], [290, 540],
  [260, 1050], [300, 1380],
];

const SAMPLES_PER_SPAN = 26;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Sample the closed Catmull-Rom spline, then rotate the samples so index 0
// sits on the start/finish straight (nearest the bottom-straight point).
export function buildTrack() {
  const n = TRACK_POINTS.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = TRACK_POINTS[(i - 1 + n) % n];
    const p1 = TRACK_POINTS[i];
    const p2 = TRACK_POINTS[(i + 1) % n];
    const p3 = TRACK_POINTS[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SPAN; k++) {
      raw.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SPAN));
    }
  }
  let startIdx = 0;
  let best = Infinity;
  for (let i = 0; i < raw.length; i++) {
    const dx = raw[i][0] - 1000;
    const dy = raw[i][1] - 1640;
    const d = dx * dx + dy * dy;
    if (d < best) { best = d; startIdx = i; }
  }
  const points = raw.slice(startIdx).concat(raw.slice(0, startIdx));
  const cum = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1];
    const b = points[i % points.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[points.length];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]);
    minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
  }
  return { points, cum, total, bounds: { minX, minY, maxX, maxY } };
}

// Closest sample index + distance, by projecting onto every segment.
export function nearestOnTrack(track, x, y) {
  const pts = track.points;
  let bestIdx = 0;
  let bestDist = Infinity;
  let bestS = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const len2 = abx * abx + aby * aby || 1;
    let t = ((x - a[0]) * abx + (y - a[1]) * aby) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = a[0] + abx * t;
    const py = a[1] + aby * t;
    const d = (x - px) * (x - px) + (y - py) * (y - py);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
      bestS = track.cum[i] + Math.sqrt(len2) * t;
    }
  }
  return { index: bestIdx, dist: Math.sqrt(bestDist), s: bestS };
}

// Centreline point + heading at distance s along the lap (wraps).
export function trackPointAt(track, s) {
  const total = track.total;
  let d = ((s % total) + total) % total;
  let lo = 0;
  let hi = track.cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] <= d) lo = mid; else hi = mid;
  }
  const a = track.points[lo];
  const b = track.points[(lo + 1) % track.points.length];
  const segLen = track.cum[lo + 1] - track.cum[lo] || 1;
  const t = (d - track.cum[lo]) / segLen;
  const x = a[0] + (b[0] - a[0]) * t;
  const y = a[1] + (b[1] - a[1]) * t;
  return { x, y, angle: Math.atan2(b[1] - a[1], b[0] - a[0]), index: lo };
}

// How sharply the road turns ahead: 0 on a straight, up to ~1 in the hairpin.
export function curvatureAhead(track, s, lookAhead) {
  const a = trackPointAt(track, s + lookAhead * 0.4);
  const b = trackPointAt(track, s + lookAhead);
  let diff = b.angle - a.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function isOnTrack(track, x, y) {
  return nearestOnTrack(track, x, y).dist <= TRACK_HALF_WIDTH;
}

// Starting-grid pose for slot n (two cars per row, rows 52 px apart behind
// the line, alternating left/right of the centreline).
export function startPose(track, slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -1 : 1;
  const back = 46 + row * 54;
  const p = trackPointAt(track, -back);
  const nx = Math.cos(p.angle + Math.PI / 2) * side * 42;
  const ny = Math.sin(p.angle + Math.PI / 2) * side * 42;
  return { x: p.x + nx, y: p.y + ny, angle: p.angle };
}

// Distance from the start line measured the short way round, for the minimap.
export function lapFraction(track, s) {
  return (((s % track.total) + track.total) % track.total) / track.total;
}
