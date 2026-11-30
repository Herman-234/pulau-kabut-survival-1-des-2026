// PULAU KABUT — world: the whole simulation. Pure logic, no canvas here, so the
// rules can be stepped headlessly (tests, scripted screenshots) or live in the browser.
import {
  DAY_SECONDS, TOTAL_DAYS, WORLD_W, WORLD_H, PLAYER, NODE_DEFS, FISH_SPOTS, SPRINGS, RECIPES,
  ENEMIES, ENEMY_BUDGET, WEATHER, WEATHER_MIN_SEC, WEATHER_MAX_SEC, daylight,
  isNight, zoneAt, SEA_Y, FISH_TIME, RESPAWN_NODE_SEC, FENCE_BLOCK_RADIUS, NET_INTERVAL,
  TORCH_LIGHT, FIRE_LIGHT, PLAYER_LIGHT,
} from './config.js';
import { makeRng } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_WIN = 2;
export const EVENT_DAY = 4;
export const EVENT_NIGHT = 8;
export const EVENT_HURT = 16;
export const EVENT_GATHER = 32;
export const EVENT_CRAFT = 64;

function emptyInv() {
  return [];
}

export function createWorld(seed) {
  const rng = makeRng(seed || 1);
  const world = {
    seed: seed || 1,
    rng,
    day: 1,
    t: 0.08, // start in the morning
    time: 0,
    weather: 'cerah',
    weatherTimer: 55,
    over: false,
    won: false,
    cause: '',
    score: 0,
    kills: 0,
    gathered: 0,
    crafted: 0,
    bossSpawned: false,
    wasNight: false,
    spawnTimer: 3,
    log: [],
    toast: null,
    toastT: 0,
    player: {
      x: 700, y: 1400, facing: 0, // facing: radians, 0 = right
      health: 100, hunger: 100, thirst: 100,
      inv: emptyInv(),
      tools: { kapak: false, tombak: false, pancing: false, obor: false, tas: false },
      perban: 0,
      hotbar: [null, null, null],
      equipped: 0,
      attackCd: 0,
      interactCd: 0,
      fishing: 0,
      fishingSpot: null,
      sheltered: false,
      moving: false,
      swing: 0, // attack animation timer
      hurtFlash: 0,
    },
    nodes: [],
    enemies: [],
    buildings: [],
    decor: [],
  };
  generate(world);
  return world;
}

function say(world, text) {
  world.log.push({ text, t: world.time });
  if (world.log.length > 40) world.log.shift();
  world.toast = text;
  world.toastT = 3;
}

function randomPointInZone(rng, zone) {
  const rects = {
    hutan: [60, 60, 1380, 1130],
    rawa: [1560, 60, 780, 780],
    gua: [1560, 960, 780, 580],
    pantai: [60, 1310, 2280, 190],
  };
  const r = rects[zone];
  return { x: r[0] + rng.next() * r[2], y: r[1] + rng.next() * r[3] };
}

function generate(world) {
  const rng = world.rng;
  // Resource nodes, placed by the table in config.js.
  for (const def of NODE_DEFS) {
    for (let i = 0; i < def.count; i += 1) {
      const p = randomPointInZone(rng, def.zone);
      world.nodes.push({
        kind: def.kind, res: def.res, x: p.x, y: p.y,
        hp: def.hp, maxHp: def.hp, alive: true, respawnT: 0,
        wobble: rng.next() * Math.PI * 2,
      });
    }
  }
  // Decorative pebbles / grass tufts / shells, purely visual, seeded too.
  for (let i = 0; i < 260; i += 1) {
    const zone = rng.pick(['hutan', 'hutan', 'pantai', 'rawa', 'gua']);
    const p = randomPointInZone(rng, zone);
    world.decor.push({ x: p.x, y: p.y, kind: rng.pick(['pebble', 'grass', 'shell', 'flower']), s: rng.range(0.6, 1.4) });
  }
  // The player wakes up on the beach, near a broken boat plank.
  world.player.x = 700;
  world.player.y = 1400;
}

export function reset(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
}

// ---- inventory ---------------------------------------------------------------
export function invCount(world, id) {
  let n = 0;
  for (const s of world.player.inv) if (s.id === id) n += s.count;
  return n;
}
export function invSlotsUsed(world) {
  return world.player.inv.length;
}
export function invMaxSlots(world) {
  return world.player.tools.tas ? PLAYER.invSlotsWithBag : PLAYER.invSlots;
}
export function addItem(world, id, count) {
  const p = world.player;
  for (const s of p.inv) {
    if (s.id === id && s.count < PLAYER.stackMax) {
      const room = PLAYER.stackMax - s.count;
      const add = Math.min(room, count);
      s.count += add;
      count -= add;
      if (count <= 0) return true;
    }
  }
  while (count > 0) {
    if (p.inv.length >= invMaxSlots(world)) return false;
    const add = Math.min(PLAYER.stackMax, count);
    p.inv.push({ id, count: add });
    count -= add;
  }
  return true;
}
export function takeItem(world, id, count) {
  let left = count;
  const p = world.player;
  for (let i = p.inv.length - 1; i >= 0 && left > 0; i -= 1) {
    const s = p.inv[i];
    if (s.id !== id) continue;
    const take = Math.min(s.count, left);
    s.count -= take;
    left -= take;
    if (s.count <= 0) p.inv.splice(i, 1);
  }
  return left === 0;
}
export function canAfford(world, cost) {
  return Object.entries(cost).every(([id, n]) => invCount(world, id) >= n);
}

// ---- crafting ------------------------------------------------------------------
export function craft(world, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe || world.over || world.won) return false;
  if (!canAfford(world, recipe.cost)) {
    say(world, 'Bahan kurang untuk ' + recipe.name + '!');
    return false;
  }
  for (const [id, n] of Object.entries(recipe.cost)) takeItem(world, id, n);
  const p = world.player;
  if (recipe.tool) {
    const tool = recipe.tool;
    if (tool === 'perban') {
      p.perban += 1;
    } else {
      p.tools[tool] = true;
      if (tool === 'kapak' && !p.hotbar.includes('kapak')) p.hotbar[0] = 'kapak';
      if (tool === 'tombak' && !p.hotbar.includes('tombak')) p.hotbar[1] = 'tombak';
      if (tool === 'pancing' && !p.hotbar.includes('pancing')) p.hotbar[2] = 'pancing';
    }
    say(world, recipe.name + ' selesai dibuat!');
  } else if (recipe.build) {
    const type = recipe.build;
    const spot = { x: p.x + Math.cos(p.facing) * 44, y: p.y + Math.sin(p.facing) * 44, type, lit: type === 'api', netT: 0 };
    if (type === 'perahu') {
      spot.x = Math.max(80, Math.min(2320, p.x));
      spot.y = 1470;
    }
    world.buildings.push(spot);
    say(world, recipe.name + ' selesai dibangun!');
    if (type === 'perahu') {
      world.won = true;
      world.cause = 'Perahu selesai — kapal penyelamat melihatmu dari laut!';
      world.score += 500;
      return true;
    }
  }
  world.crafted += 1;
  world.score += 5;
  return true;
}

// ---- eating / drinking / healing -------------------------------------------------
export function useItem(world, id) {
  const p = world.player;
  if (id === 'perban') {
    if (p.perban <= 0) return false;
    if (p.health >= PLAYER.maxHealth) return false;
    p.perban -= 1;
    p.health = Math.min(PLAYER.maxHealth, p.health + 30);
    say(world, 'Perban dipakai: +30 darah.');
    return true;
  }
  if (invCount(world, id) <= 0) return false;
  const def = { beri: { food: 12, drink: 4 }, jamur: { food: 8, drink: 0 }, ikan: { food: 18, drink: 0 }, daging: { food: 25, drink: 0 }, air: { food: 0, drink: 30 } }[id];
  if (!def) return false;
  if (def.food > 0 && p.hunger >= PLAYER.maxHunger && def.drink === 0) return false;
  if (def.drink > 0 && p.thirst >= PLAYER.maxThirst) return false;
  takeItem(world, id, 1);
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + def.food);
  p.thirst = Math.min(PLAYER.maxThirst, p.thirst + def.drink);
  if (id === 'jamur') p.health = Math.min(PLAYER.maxHealth, p.health + 2);
  say(world, { beri: 'Buah beri dimakan.', jamur: 'Jamur dimakan.', ikan: 'Ikan dimakan.', daging: 'Daging dimakan.', air: 'Air tawar diminum.' }[id]);
  return true;
}

// ---- enemies ----------------------------------------------------------------------
function spawnEnemy(world, kind) {
  const p = world.player;
  const def = ENEMIES[kind];
  const zone = world.rng.pick(def.zones);
  const pt = randomPointInZone(world.rng, zone);
  // Never spawn on top of the player: push it away to at least 420px.
  let x = pt.x;
  let y = pt.y;
  const d = Math.hypot(x - p.x, y - p.y);
  if (d < 420) {
    const a = Math.atan2(y - p.y, x - p.x);
    x = p.x + Math.cos(a) * 460;
    y = p.y + Math.sin(a) * 460;
    x = Math.max(40, Math.min(2360, x));
    y = Math.max(40, Math.min(1560, y));
  }
  world.enemies.push({
    kind, x, y, hp: def.hp, maxHp: def.hp, attackCd: 0,
    wanderA: world.rng.next() * Math.PI * 2, wanderT: 0, flash: 0,
  });
}

function pickSpawnKind(world) {
  const night = isNight(world.t);
  const pool = Object.entries(ENEMIES)
    .filter(([kind, def]) => (night ? true : !def.night) && !(kind === 'hantu'))
    .map(([kind]) => kind);
  return world.rng.pick(pool);
}

function updateEnemies(world, dt) {
  const p = world.player;
  const budget = ENEMY_BUDGET[Math.min(world.day, 7) - 1];
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    world.spawnTimer = 2;
    if (world.enemies.length < budget) spawnEnemy(world, pickSpawnKind(world));
  }
  // The Fog Ghost boss: midnight of day 7.
  if (world.day === 7 && isNight(world.t) && !world.bossSpawned) {
    world.bossSpawned = true;
    spawnEnemy(world, 'hantu');
    say(world, 'Hantu Kabut muncul dari kabut! Bertahanlah sampai pagi!');
  }
  for (let i = world.enemies.length - 1; i >= 0; i -= 1) {
    const e = world.enemies[i];
    const def = ENEMIES[e.kind];
    e.attackCd -= dt;
    e.flash -= dt;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    let mx = 0;
    let my = 0;
    if (d < def.aggro) {
      mx = dx / d;
      my = dy / d;
    } else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = world.rng.range(2, 4);
        e.wanderA = world.rng.next() * Math.PI * 2;
      }
      mx = Math.cos(e.wanderA) * 0.4;
      my = Math.sin(e.wanderA) * 0.4;
    }
    let nx = e.x + mx * def.speed * dt;
    let ny = e.y + my * def.speed * dt;
    // Fences block enemies: slide around the fence circle.
    for (const b of world.buildings) {
      if (b.type !== 'pagar') continue;
      const bd = Math.hypot(nx - b.x, ny - b.y);
      if (bd < FENCE_BLOCK_RADIUS + 12) {
        const a = Math.atan2(ny - b.y, nx - b.x);
        nx = b.x + Math.cos(a) * (FENCE_BLOCK_RADIUS + 12);
        ny = b.y + Math.sin(a) * (FENCE_BLOCK_RADIUS + 12);
      }
    }
    // Stay out of the deep sea.
    if (ny > 1545) ny = 1545;
    e.x = Math.max(30, Math.min(2370, nx));
    e.y = Math.max(30, Math.min(1570, ny));
    // Attack the player up close.
    if (d < 36 && e.attackCd <= 0) {
      e.attackCd = 1.1;
      p.health -= def.dmg;
      p.hurtFlash = 0.35;
      say(world, def.name + ' menyerangmu! -' + def.dmg + ' darah.');
      if (def.kind === 'serigala' && world.rng.chance(0.4)) {
        // wolf howl is only a sound cue, handled by the renderer hook
      }
    }
  }
  // Separate overlapping enemies.
  for (let i = 0; i < world.enemies.length; i += 1) {
    for (let j = i + 1; j < world.enemies.length; j += 1) {
      const a = world.enemies[i];
      const b = world.enemies[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 30) {
        const push = (30 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// ---- gathering & interaction ---------------------------------------------------------
function nearestNode(world, range) {
  const p = world.player;
  let best = null;
  let bestD = range;
  for (const n of world.nodes) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}

function nearestSpot(list, x, y, range) {
  let best = null;
  let bestD = range;
  for (const s of list) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function doInteract(world) {
  const p = world.player;
  if (p.interactCd > 0) return 0;
  p.interactCd = PLAYER.interactCooldown;
  // 1. Sleep in the hut at night.
  const hut = world.buildings.find((b) => b.type === 'pondok' && Math.hypot(b.x - p.x, b.y - p.y) < 90);
  if (hut && isNight(world.t)) {
    world.t = 0.05;
    world.day += 1;
    p.health = Math.min(PLAYER.maxHealth, p.health + 15);
    p.hunger = Math.max(0, p.hunger - 10);
    say(world, 'Kamu tidur di pondok sampai pagi. +15 darah.');
    if (world.day > TOTAL_DAYS) {
      world.won = true;
      world.cause = 'Kamu bertahan 7 hari penuh — kapal penyelamat datang!';
      world.score += 500;
    }
    return EVENT_DAY;
  }
  // 2. Fresh-water spring.
  const spring = nearestSpot(SPRINGS, p.x, p.y, 70);
  if (spring) {
    if (addItem(world, 'air', 1)) {
      say(world, '+1 Air Tawar.');
      world.gathered += 1;
      return EVENT_GATHER;
    }
    say(world, 'Inventory penuh!');
    return 0;
  }
  // 3. Fishing spot (needs the rod equipped).
  const spot = nearestSpot(FISH_SPOTS, p.x, p.y, 80);
  if (spot) {
    if (!p.tools.pancing || p.hotbar[p.equipped] !== 'pancing') {
      say(world, 'Butuh Pancing (buat di menu crafting, lalu tekan 3).');
      return 0;
    }
    p.fishingSpot = spot;
    p.fishing = 0.01;
    return 0;
  }
  // 4. Gather a resource node.
  const node = nearestNode(world, PLAYER.gatherRange);
  if (node) {
    let power = 1;
    if (p.hotbar[p.equipped] === 'kapak' && (node.kind === 'pohon' || node.kind === 'batu')) power = 2;
    node.hp -= power;
    const def = NODE_DEFS.find((d) => d.kind === node.kind);
    const amount = world.rng.int(def.yield[0], def.yield[1]);
    if (addItem(world, node.res, amount)) {
      world.gathered += 1;
      world.score += 1;
      say(world, `+${amount} ${node.res === 'kayu' ? 'Kayu' : node.res}.`);
    } else {
      say(world, 'Inventory penuh!');
    }
    if (node.hp <= 0) {
      node.alive = false;
      node.respawnT = RESPAWN_NODE_SEC;
    }
    return EVENT_GATHER;
  }
  return 0;
}

function doAttack(world) {
  const p = world.player;
  if (p.attackCd > 0) return 0;
  p.attackCd = PLAYER.attackCooldown;
  p.swing = 0.25;
  const tool = p.hotbar[p.equipped];
  const dmg = tool === 'tombak' ? 18 : tool === 'kapak' ? 8 : tool === 'obor' ? 4 : tool === 'pancing' ? 2 : 4;
  let hitAny = false;
  for (let i = world.enemies.length - 1; i >= 0; i -= 1) {
    const e = world.enemies[i];
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > PLAYER.attackRange + 14) continue;
    const ang = Math.atan2(dy, dx);
    let diff = Math.abs(ang - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.attackArc) continue;
    e.hp -= dmg;
    e.flash = 0.15;
    // Knockback.
    e.x += (dx / (d || 1)) * 26;
    e.y += (dy / (d || 1)) * 26;
    hitAny = true;
    if (e.hp <= 0) {
      const def = ENEMIES[e.kind];
      for (const [res, n] of Object.entries(def.drops)) addItem(world, res, n);
      world.kills += 1;
      world.score += def.score;
      say(world, def.name + ' dikalahkan! +' + def.score + ' poin.');
      world.enemies.splice(i, 1);
    }
  }
  return hitAny ? EVENT_HURT : 0;
}

// ---- main step ------------------------------------------------------------------------
export function step(world, dt, ctrl) {
  if (world.over || world.won) return 0;
  let events = 0;
  const p = world.player;
  world.time += dt;
  if (world.toastT > 0) world.toastT -= dt;

  // --- clock & day/night ---
  const nightBefore = isNight(world.t);
  world.t += dt / DAY_SECONDS;
  if (world.t >= 1) {
    world.t -= 1;
    world.day += 1;
    events |= EVENT_DAY;
    if (world.day > TOTAL_DAYS) {
      world.won = true;
      world.cause = 'Kamu bertahan 7 hari penuh — kapal penyelamat datang!';
      world.score += 500;
      return events | EVENT_WIN;
    }
  }
  const nightNow = isNight(world.t);
  if (nightNow && !nightBefore) events |= EVENT_NIGHT;

  // --- weather ---
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    const r = world.rng.next();
    world.weather = r < 0.55 ? 'cerah' : r < 0.8 ? 'kabut' : 'hujan';
    world.weatherTimer = world.rng.range(WEATHER_MIN_SEC, WEATHER_MAX_SEC);
    say(world, 'Cuaca berubah: ' + WEATHER[world.weather].name + '.');
  }

  // --- movement ---
  let mx = ctrl.mx || 0;
  let my = ctrl.my || 0;
  const len = Math.hypot(mx, my);
  if (len > 1) {
    mx /= len;
    my /= len;
  }
  p.moving = len > 0.1;
  if (p.moving) p.facing = Math.atan2(my, mx);
  let nx = p.x + mx * PLAYER.speed * dt;
  let ny = p.y + my * PLAYER.speed * dt;
  // Deep sea blocks walking.
  if (ny > SEA_Y) ny = SEA_Y;
  p.x = Math.max(24, Math.min(WORLD_W - 24, nx));
  p.y = Math.max(24, Math.min(WORLD_H - 24, ny));
  p.attackCd -= dt;
  p.interactCd -= dt;
  p.swing -= dt;
  p.hurtFlash -= dt;

  // --- shelter check (inside a hut's roof radius) ---
  p.sheltered = world.buildings.some((b) => b.type === 'pondok' && Math.hypot(b.x - p.x, b.y - p.y) < 110);

  // --- hunger / thirst / health ---
  const nearFire = world.buildings.some((b) => b.type === 'api' && b.lit && Math.hypot(b.x - p.x, b.y - p.y) < 100);
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrain * dt * (nearFire ? 0.8 : 1));
  p.thirst = Math.max(0, p.thirst - PLAYER.thirstDrain * dt);
  if (world.weather === 'hujan' && !p.sheltered) {
    p.thirst = Math.min(PLAYER.maxThirst, p.thirst + WEATHER.hujan.thirstPerSec * dt);
  }
  if (p.hunger <= 0) p.health -= PLAYER.starveDps * dt;
  if (p.thirst <= 0) p.health -= PLAYER.dehydrateDps * dt;
  if (p.hunger > 70 && p.thirst > 70 && p.health > 0) {
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.regenPerSec * dt);
  }

  // --- rain puts out campfires unless a hut is near ---
  for (const b of world.buildings) {
    if (b.type !== 'api' || !b.lit) continue;
    if (world.weather === 'hujan') {
      const roofed = world.buildings.some((h) => h.type === 'pondok' && Math.hypot(h.x - b.x, h.y - b.y) < 140);
      if (!roofed) {
        b.lit = false;
        say(world, 'Hujan memadamkan api unggun!');
      }
    }
  }

  // --- fishing nets drip fish over time ---
  for (const b of world.buildings) {
    if (b.type !== 'jaring') continue;
    b.netT += dt;
    if (b.netT >= NET_INTERVAL) {
      b.netT = 0;
      if (addItem(world, 'ikan', 1)) say(world, 'Jaring ikan dapat 1 Ikan!');
    }
  }

  // --- fishing (hold E near water with the rod) ---
  if (p.fishingSpot) {
    const stillNear = Math.hypot(p.fishingSpot.x - p.x, p.fishingSpot.y - p.y) < 90;
    if (!stillNear || !ctrl.interact) {
      p.fishingSpot = null;
      p.fishing = 0;
    } else {
      p.fishing += dt;
      if (p.fishing >= FISH_TIME) {
        p.fishing = 0;
        p.fishingSpot = null;
        const n = world.rng.int(1, 2);
        if (addItem(world, 'ikan', n)) {
          world.gathered += 1;
          world.score += 2;
          say(world, `Dapat ${n} Ikan!`);
          events |= EVENT_GATHER;
        } else {
          say(world, 'Inventory penuh!');
        }
      }
    }
  }

  // --- controls ---
  if (ctrl.interact) events |= doInteract(world);
  if (ctrl.attack) events |= doAttack(world);
  if (ctrl.craft) {
    if (craft(world, ctrl.craft)) events |= EVENT_CRAFT;
  }
  if (ctrl.useItem) useItem(world, ctrl.useItem);
  if (ctrl.equip !== undefined && ctrl.equip !== null) {
    const slot = ctrl.equip;
    if (slot >= 0 && slot < 3 && world.player.hotbar[slot]) {
      world.player.equipped = slot;
    }
  }

  // --- nodes respawn ---
  for (const n of world.nodes) {
    if (!n.alive) {
      n.respawnT -= dt;
      if (n.respawnT <= 0) {
        n.alive = true;
        n.hp = n.maxHp;
      }
    }
  }

  // --- enemies ---
  updateEnemies(world, dt);

  // --- death ---
  if (p.health <= 0) {
    p.health = 0;
    world.over = true;
    world.cause = `Kamu tumbang di hari ke-${world.day}. Pulau kabut menelanmu.`;
    return events | EVENT_OVER;
  }
  if (world.won) return events | EVENT_WIN;
  return events;
}

// ---- helpers for the renderer -------------------------------------------------------
export function lightSources(world) {
  const p = world.player;
  const lights = [{ x: p.x, y: p.y, r: PLAYER_LIGHT * 0.9 }];
  if (p.tools.obor) lights.push({ x: p.x, y: p.y, r: TORCH_LIGHT });
  for (const b of world.buildings) {
    if (b.type === 'api' && b.lit) lights.push({ x: b.x, y: b.y, r: FIRE_LIGHT });
    if (b.type === 'pondok') lights.push({ x: b.x, y: b.y, r: 90 });
  }
  return lights;
}

export function zoneNameAt(x, y) {
  return zoneAt(x, y);
}
