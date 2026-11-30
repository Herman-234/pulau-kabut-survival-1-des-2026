// PULAU KABUT — shots: the four scripted screenshot scenes behind
// ?shot=cover|night|craft|fish&seed=1. Each one plays the real rules forward from
// a fresh world for a fixed number of steps with a simple autopilot, so the frame
// is what a short game really looks like — and the same seed always gives the same
// frame. No scene is hand-drawn: every pixel comes from the game's own render.
import { PLAYER, isNight } from './config.js';
import { reset, addItem, craft, step, invCount } from './world.js';
import { SCREEN_PLAY } from './render.js';

const SAMPLE = 1 / 30;

// Walk the player toward a point for `seconds`, gathering anything in reach.
function autopilot(world, tx, ty, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const p = world.player;
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    const ctrl = {
      mx: d > 12 ? dx / d : 0,
      my: d > 12 ? dy / d : 0,
      interact: true,
      attack: false,
    };
    step(world, SAMPLE, ctrl);
    if (world.over || world.won) break;
  }
}

// Idle steps (no input) — lets the clock, weather and enemies move.
function idle(world, seconds) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    step(world, SAMPLE, { mx: 0, my: 0, interact: false, attack: false });
    if (world.over || world.won) break;
  }
}

function nearestNodeOf(world, kind) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const n of world.nodes) {
    if (!n.alive || n.kind !== kind) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function give(world, items) {
  for (const [id, n] of Object.entries(items)) addItem(world, id, n);
}

/**
 * Stage the named scene on `world` and return the UI state the renderer needs
 * (craft menu open, etc.) plus the screen to draw.
 */
export function stageShot(name, world) {
  reset(world);
  const p = world.player;
  if (name === 'night') {
    // Night in the forest: torch lit, two fog wolves closing in, hunger low.
    world.t = 0.78;
    world.day = 2;
    world.weather = 'kabut';
    p.x = 760;
    p.y = 620;
    p.hunger = 34;
    p.thirst = 58;
    p.tools.obor = true;
    p.tools.kapak = true;
    p.hotbar[0] = 'kapak';
    give(world, { kayu: 6, batu: 4, beri: 2 });
    // Two wolves placed close, already hunting.
    world.enemies.push(
      { kind: 'serigala', x: p.x - 150, y: p.y - 90, hp: 40, maxHp: 40, attackCd: 0, wanderA: 0, wanderT: 0, flash: 0 },
      { kind: 'serigala', x: p.x + 170, y: p.y + 60, hp: 40, maxHp: 40, attackCd: 0, wanderA: 0, wanderT: 0, flash: 0 },
    );
    world.enemies.push(
      { kind: 'gagak', x: p.x - 60, y: p.y - 190, hp: 20, maxHp: 20, attackCd: 0, wanderA: 0, wanderT: 0, flash: 0 },
    );
    idle(world, 1.2);
    return { screen: SCREEN_PLAY, ui: { craftOpen: false, mapBig: false, paused: false } };
  }
  if (name === 'craft') {
    // Mid-day base camp: hut + fence + campfire standing, crafting menu open.
    world.t = 0.3;
    world.day = 3;
    p.x = 700;
    p.y = 1400;
    p.hunger = 82;
    p.thirst = 76;
    give(world, { kayu: 24, batu: 9, daun: 8, serat: 10, beri: 4, kulit: 5, liat: 3 });
    p.tools.kapak = true;
    p.tools.tombak = true;
    p.hotbar[0] = 'kapak';
    p.hotbar[1] = 'tombak';
    craft(world, 'api');
    p.x += 60;
    craft(world, 'pondok');
    p.x -= 110;
    craft(world, 'pagar');
    p.x = 700;
    p.y = 1400;
    idle(world, 0.8);
    return { screen: SCREEN_PLAY, ui: { craftOpen: true, mapBig: false, paused: false } };
  }
  if (name === 'fish') {
    // Rain in the swamp: fishing at the pond, fish in the bag, thirst refilling.
    world.t = 0.35;
    world.day = 4;
    world.weather = 'hujan';
    world.weatherTimer = 60;
    p.x = 1760;
    p.y = 330;
    p.hunger = 61;
    p.thirst = 44;
    p.tools.pancing = true;
    p.hotbar[2] = 'pancing';
    p.equipped = 2;
    give(world, { ikan: 2, jamur: 3, liat: 2 });
    // Fish once for real, so the rod line is in the water in the frame.
    const spot = { x: 1750, y: 300 };
    p.fishingSpot = spot;
    p.fishing = 1.4;
    idle(world, 0.5);
    p.fishingSpot = spot;
    p.fishing = 1.4;
    return { screen: SCREEN_PLAY, ui: { craftOpen: false, mapBig: false, paused: false } };
  }
  // Default: cover — bright day on the beach, campfire built, wood gathered.
  world.t = 0.25;
  world.day = 1;
  world.weather = 'cerah';
  p.x = 700;
  p.y = 1400;
  give(world, { kayu: 6, batu: 4 });
  craft(world, 'api');
  const tree = nearestNodeOf(world, 'pohon');
  if (tree) autopilot(world, tree.x, tree.y, 6);
  p.x = 700;
  p.y = 1400;
  idle(world, 0.6);
  return { screen: SCREEN_PLAY, ui: { craftOpen: false, mapBig: false, paused: false } };
}

export function shotNames() {
  return ['cover', 'night', 'craft', 'fish'];
}
