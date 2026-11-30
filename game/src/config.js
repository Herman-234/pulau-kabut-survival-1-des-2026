// PULAU KABUT — config: every number, name and table of the game in one place.
// Original survival game: stranded on a foggy island, survive 7 days until the
// rescue boat, or build a small boat yourself. All art, sounds and names are our own.

// ---- canvas & world ---------------------------------------------------------
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const TILE = 40;

// One in-game day lasts this long in real seconds. 7 days is the whole run.
export const DAY_SECONDS = 120;
export const TOTAL_DAYS = 7;

// ---- zones ------------------------------------------------------------------
export const ZONES = {
  pantai: { name: 'Pantai', color: '#d9c27a', dark: '#8a7a45', desc: 'Pasir hangat, laut di selatan, perahu dibangun di sini.' },
  hutan: { name: 'Hutan', color: '#4d7a3a', dark: '#2c4a22', desc: 'Pohon rapat, buah beri dan jamur tumbuh di teduh.' },
  rawa: { name: 'Rawa', color: '#5d7050', dark: '#3a4630', desc: 'Air keruh, ular bersembunyi, tanah liat melimpah.' },
  gua: { name: 'Gua', color: '#6b6560', dark: '#3d3a38', desc: 'Gelap dan berbatu, bijih besi hanya ada di sini.' },
};
// Zone rectangles: [x, y, w, h] inside the 2400x1600 world.
export const ZONE_RECTS = {
  hutan: [0, 0, 1500, 1250],
  rawa: [1500, 0, 900, 900],
  gua: [1500, 900, 900, 700],
  pantai: [0, 1250, 2400, 350],
};
// The sea is the strip at the very bottom of the beach.
export const SEA_Y = 1520;

// ---- resources (12) ---------------------------------------------------------
export const RESOURCES = {
  kayu: { name: 'Kayu', color: '#8b5a2b', icon: 'kayu', food: 0, drink: 0 },
  batu: { name: 'Batu', color: '#9a9a9a', icon: 'batu', food: 0, drink: 0 },
  daun: { name: 'Daun', color: '#5da24a', icon: 'daun', food: 0, drink: 0 },
  serat: { name: 'Serat', color: '#d8c98a', icon: 'serat', food: 0, drink: 0 },
  beri: { name: 'Buah Beri', color: '#c0392b', icon: 'beri', food: 12, drink: 4 },
  jamur: { name: 'Jamur', color: '#e67e22', icon: 'jamur', food: 8, drink: 0 },
  ikan: { name: 'Ikan', color: '#5dade2', icon: 'ikan', food: 18, drink: 0 },
  daging: { name: 'Daging', color: '#a93226', icon: 'daging', food: 25, drink: 0 },
  kulit: { name: 'Kulit', color: '#a67c52', icon: 'kulit', food: 0, drink: 0 },
  liat: { name: 'Tanah Liat', color: '#b5651d', icon: 'liat', food: 0, drink: 0 },
  air: { name: 'Air Tawar', color: '#2e86c1', icon: 'air', food: 0, drink: 30 },
  besi: { name: 'Besi Mentah', color: '#5d6d7e', icon: 'besi', food: 0, drink: 0 },
};
export const RESOURCE_IDS = Object.keys(RESOURCES);

// Resource nodes scattered in the world: [node kind, resource, zone, count, yield, hp]
export const NODE_DEFS = [
  { kind: 'pohon', res: 'kayu', zone: 'hutan', count: 26, yield: [2, 3], hp: 3 },
  { kind: 'pohon', res: 'kayu', zone: 'pantai', count: 6, yield: [2, 3], hp: 3 },
  { kind: 'batu', res: 'batu', zone: 'hutan', count: 12, yield: [1, 2], hp: 2 },
  { kind: 'batu', res: 'batu', zone: 'gua', count: 10, yield: [1, 2], hp: 2 },
  { kind: 'batu', res: 'batu', zone: 'pantai', count: 6, yield: [1, 2], hp: 2 },
  { kind: 'semak', res: 'beri', zone: 'hutan', count: 14, yield: [2, 4], hp: 2 },
  { kind: 'jamur', res: 'jamur', zone: 'hutan', count: 10, yield: [1, 3], hp: 1 },
  { kind: 'jamur', res: 'jamur', zone: 'rawa', count: 8, yield: [1, 3], hp: 1 },
  { kind: 'serat', res: 'serat', zone: 'pantai', count: 12, yield: [1, 2], hp: 1 },
  { kind: 'serat', res: 'serat', zone: 'hutan', count: 8, yield: [1, 2], hp: 1 },
  { kind: 'daun', res: 'daun', zone: 'hutan', count: 12, yield: [2, 3], hp: 1 },
  { kind: 'liat', res: 'liat', zone: 'rawa', count: 10, yield: [1, 2], hp: 2 },
  { kind: 'liat', res: 'liat', zone: 'pantai', count: 4, yield: [1, 2], hp: 2 },
  { kind: 'besi', res: 'besi', zone: 'gua', count: 8, yield: [1, 2], hp: 3 },
];
// Fishing spots: {x, y, zone} — filled by world generation.
export const FISH_SPOTS = [
  { x: 300, y: 1545, zone: 'pantai' },
  { x: 900, y: 1545, zone: 'pantai' },
  { x: 1500, y: 1545, zone: 'pantai' },
  { x: 2100, y: 1545, zone: 'pantai' },
  { x: 1750, y: 300, zone: 'rawa' },
  { x: 2100, y: 600, zone: 'rawa' },
  { x: 1900, y: 150, zone: 'rawa' },
];
// Fresh-water springs where the player can fill Air Tawar.
export const SPRINGS = [
  { x: 1650, y: 450, zone: 'rawa' },
  { x: 2250, y: 250, zone: 'rawa' },
  { x: 700, y: 600, zone: 'hutan' },
];

// ---- tools (6) ---------------------------------------------------------------
export const TOOLS = {
  kapak: { name: 'Kapak Batu', key: '1', gatherMul: 2, dmg: 8, desc: 'Tebang 2x lebih cepat, senjata darurat.' },
  tombak: { name: 'Tombak', key: '2', gatherMul: 1, dmg: 18, desc: 'Senjata utama: jangkauan jauh, luka besar.' },
  pancing: { name: 'Pancing', key: '3', gatherMul: 1, dmg: 2, desc: 'Wajib untuk memancing di laut dan rawa.' },
  obor: { name: 'Obor', key: '', gatherMul: 1, dmg: 4, desc: 'Cahaya di malam hari, usir kabut.' },
  tas: { name: 'Tas Kulit', key: '', gatherMul: 1, dmg: 0, desc: 'Inventory +2 slot (8 jadi 10).' },
  perban: { name: 'Perban', key: '', gatherMul: 1, dmg: 0, desc: 'Pakai untuk pulih +30 darah.' },
};

// ---- crafting recipes (9) -----------------------------------------------------
export const RECIPES = [
  { id: 'api', name: 'Api Unggun', cost: { kayu: 5, batu: 3 }, build: 'api', desc: 'Cahaya + hangat. Masak di dekatnya, musuh takut api.' },
  { id: 'pondok', name: 'Pondok', cost: { kayu: 12, daun: 6 }, build: 'pondok', desc: 'Atap dari daun: hujan tak tembus, tidur di sini.' },
  { id: 'pagar', name: 'Pagar Kayu', cost: { kayu: 4 }, build: 'pagar', desc: 'Penghalang: serigala tak bisa lewat.' },
  { id: 'tombak', name: 'Tombak', cost: { kayu: 2, batu: 1 }, tool: 'tombak', desc: 'Senjata tajam dari kayu dan batu.' },
  { id: 'kapak', name: 'Kapak Batu', cost: { batu: 2, kayu: 1 }, tool: 'kapak', desc: 'Tebang pohon 2x lebih cepat.' },
  { id: 'obor', name: 'Obor', cost: { kayu: 1, serat: 1 }, tool: 'obor', desc: 'Bawa cahaya ke mana pun di malam hari.' },
  { id: 'perban', name: 'Perban', cost: { serat: 2, daun: 1 }, tool: 'perban', desc: 'Balut luka: pulih +30 darah.' },
  { id: 'jaring', name: 'Jaring Ikan', cost: { serat: 4 }, build: 'jaring', desc: 'Pasang di air: tiap 30 detik dapat 1 ikan.' },
  { id: 'perahu', name: 'Perahu Kecil', cost: { kayu: 20, serat: 8, kulit: 4 }, build: 'perahu', desc: 'SYARAT MENANG: selesai sebelum akhir hari ke-7.' },
];

// ---- enemies (6) ---------------------------------------------------------------
export const ENEMIES = {
  serigala: { name: 'Serigala Kabut', hp: 40, speed: 95, dmg: 8, aggro: 260, color: '#7d8590', night: true, zones: ['hutan', 'pantai'], drops: { kulit: 2 }, score: 20 },
  ular: { name: 'Ular Rawa', hp: 25, speed: 70, dmg: 6, aggro: 180, color: '#2e7d32', night: false, zones: ['rawa'], drops: { daging: 1 }, score: 15 },
  babi: { name: 'Babi Hutan', hp: 60, speed: 80, dmg: 12, aggro: 130, color: '#6d4c41', night: false, zones: ['hutan'], drops: { daging: 2, kulit: 1 }, score: 25 },
  kala: { name: 'Kalajengking', hp: 30, speed: 55, dmg: 9, aggro: 170, color: '#bf360c', night: false, zones: ['gua'], drops: { daging: 1 }, score: 15 },
  gagak: { name: 'Gagak Malam', hp: 20, speed: 130, dmg: 5, aggro: 300, color: '#1a1a1a', night: true, zones: ['hutan', 'pantai', 'rawa'], drops: {}, score: 10 },
  hantu: { name: 'Hantu Kabut', hp: 150, speed: 85, dmg: 15, aggro: 420, color: '#cfd8dc', night: true, zones: ['hutan', 'pantai', 'rawa', 'gua'], drops: { kulit: 4 }, score: 100 },
};
// How many enemies may be alive at once, by day.
export const ENEMY_BUDGET = [2, 3, 3, 4, 5, 6, 8];

// ---- player -------------------------------------------------------------------
export const PLAYER = {
  speed: 165,
  radius: 16,
  maxHealth: 100,
  maxHunger: 100,
  maxThirst: 100,
  hungerDrain: 0.45, // per second — v2: diketatkan (v1 0.30 terasa longgar di playtest)
  thirstDrain: 0.38, // per second
  starveDps: 1.6,
  dehydrateDps: 2.0,
  regenPerSec: 0.9, // when hunger > 70 and thirst > 70
  gatherRange: 64,
  attackRange: 52,
  attackArc: 1.1, // radians, half-angle
  attackCooldown: 0.45,
  interactCooldown: 0.4,
  invSlots: 8,
  invSlotsWithBag: 10,
  stackMax: 99,
};

// ---- weather --------------------------------------------------------------------
export const WEATHER = {
  cerah: { name: 'Cerah', fog: 0, rain: false, thirstPerSec: 0 },
  kabut: { name: 'Berkabut', fog: 1, rain: false, thirstPerSec: 0 },
  hujan: { name: 'Hujan', fog: 0.4, rain: true, thirstPerSec: 0.45 },
};
export const WEATHER_MIN_SEC = 40;
export const WEATHER_MAX_SEC = 75;

// ---- tuning ----------------------------------------------------------------------
export const TORCH_LIGHT = 190;
export const FIRE_LIGHT = 230;
export const PLAYER_LIGHT = 120;
export const FOG_VIEW = 260;
export const FENCE_BLOCK_RADIUS = 26;
export const NET_INTERVAL = 30;
export const FISH_TIME = 2.2; // seconds of fishing per catch
export const RESPAWN_NODE_SEC = 90;

// Day/night: t in [0,1) across one day. Light is 1 by day, 0 deep at night.
export function daylight(t) {
  if (t < 0.04) return 0.15;
  if (t < 0.1) return 0.15 + ((t - 0.04) / 0.06) * 0.85; // dawn
  if (t < 0.52) return 1; // day
  if (t < 0.62) return 1 - ((t - 0.52) / 0.1); // dusk
  if (t < 0.94) return 0; // night
  return ((t - 0.94) / 0.06) * 0.15; // pre-dawn
}
export function isNight(t) {
  return daylight(t) < 0.5;
}
export function clockString(day, t) {
  const hour = Math.floor(6 + t * 24) % 24;
  const minute = Math.floor(((6 + t * 24) % 1) * 60);
  return `Hari ${day} — ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

// Zone lookup for any world point.
export function zoneAt(x, y) {
  if (y >= 1250) return 'pantai';
  if (x >= 1500 && y >= 900) return 'gua';
  if (x >= 1500) return 'rawa';
  return 'hutan';
}
export function inRect(x, y, r) {
  return x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
}
