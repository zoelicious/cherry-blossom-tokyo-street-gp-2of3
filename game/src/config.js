// Cherry Blossom Tokyo Street GP — shared constants, palette and car roster.
// One file, one job: every tunable number of the game lives here so the other
// modules never hard-code a speed, a colour or a lap count.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2900;
export const WORLD_H = 1950;
export const TRACK_HALF_WIDTH = 96;
export const TOTAL_LAPS = 3;
export const CAR_COUNT = 8;
export const COUNTDOWN_SECONDS = 2.4;
export const PLAYER_TOP_SPEED = 620;
export const KMH_PER_PX = 0.42;

export const PALETTE = {
  nightSky: '#0a0e1e',
  cityBlock: '#10182e',
  cityBlock2: '#0d1526',
  road: '#232838',
  roadEdge: '#f2f2f2',
  roadCentre: '#ffd94a',
  kerbRed: '#d92638',
  kerbWhite: '#f5f5f5',
  grass: '#0c1a12',
  petal: '#ffb7d5',
  petalDeep: '#ff8fbf',
  hudPanel: 'rgba(8, 12, 26, 0.72)',
  hudBorder: 'rgba(255, 183, 213, 0.55)',
  hudText: '#ffffff',
  hudAccent: '#ffb7d5',
  hudGold: '#ffd94a',
};

export const NEON_SIGNS = [
  { x: 2360, y: 1240, text: '桜 SAKURA', color: '#ff8fbf', size: 34 },
  { x: 520, y: 180, text: 'TOKYO 東京', color: '#4dd8ff', size: 40 },
  { x: 2700, y: 700, text: 'ラーメン', color: '#ffd94a', size: 30 },
  { x: 150, y: 900, text: 'NEON ネオン', color: '#b78cff', size: 30 },
  { x: 1450, y: 180, text: 'GP • 3 LAPS', color: '#7dffb0', size: 26 },
  { x: 2050, y: 1760, text: '寿司 SUSHI', color: '#ff6b6b', size: 30 },
  { x: 700, y: 1780, text: 'DRIFT ドリフト', color: '#4dd8ff', size: 28 },
];

// The 8-car field. Index 0 is the player: a red sport sedan with a white
// stripe and a rear wing. Every rival differs in colour, body length/width,
// roof shape and top speed, so silhouettes stay apart at a glance.
export const ROSTER = [
  { name: 'SAKURA-7', color: '#e5383b', accent: '#ffffff', length: 46, width: 22, spoiler: true, stripe: true, topSpeed: 620, accel: 540, driver: 'YOU' },
  { name: 'NEON TAXI', color: '#ffc21c', accent: '#111111', length: 44, width: 22, spoiler: false, stripe: false, topSpeed: 595, accel: 520, driver: 'AI' },
  { name: 'MIDNIGHT', color: '#2f6df6', accent: '#9cc2ff', length: 48, width: 21, spoiler: true, stripe: false, topSpeed: 610, accel: 530, driver: 'AI' },
  { name: 'MATCHA', color: '#37c978', accent: '#d8ffe9', length: 52, width: 24, spoiler: false, stripe: true, topSpeed: 575, accel: 500, driver: 'AI' },
  { name: 'BUBBLE', color: '#ff7ad9', accent: '#ffffff', length: 38, width: 21, spoiler: false, stripe: false, topSpeed: 585, accel: 545, driver: 'AI' },
  { name: 'SUNSET', color: '#ff7a1a', accent: '#ffe1b0', length: 50, width: 24, spoiler: true, stripe: true, topSpeed: 600, accel: 515, driver: 'AI' },
  { name: 'VIOLET', color: '#8a5cff', accent: '#e3d4ff', length: 45, width: 22, spoiler: true, stripe: false, topSpeed: 590, accel: 525, driver: 'AI' },
  { name: 'PEARL', color: '#e8ecf2', accent: '#c33', length: 47, width: 22, spoiler: false, stripe: true, topSpeed: 605, accel: 535, driver: 'AI' },
];

export const CONTROLS_HINT = 'W / ↑ gas   •   S / ↓ brake   •   A D / ← → steer   •   SPACE drift   •   P pause   •   M mute   •   R restart';
export const GAME_TITLE = 'CHERRY BLOSSOM TOKYO STREET GP';

// Display helpers shared by the HUD and the results table.
export function kmhOf(speedPxPerSec) {
  return Math.round(Math.abs(speedPxPerSec) * KMH_PER_PX);
}
export function formatLapTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--.--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
