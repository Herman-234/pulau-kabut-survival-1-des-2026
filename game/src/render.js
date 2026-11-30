// PULAU KABUT — render: everything drawn on one Canvas 2D, no images, no fonts
// from the network. Vector shapes only, so the game is a single self-contained page.
import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, ZONES, RESOURCES, ENEMIES, TOOLS, RECIPES,
  PLAYER, daylight, zoneAt, SEA_Y, FISH_SPOTS, SPRINGS, WEATHER, clockString,
} from './config.js';
import { invMaxSlots } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;
export const SCREEN_WIN = 3;

const TAU = Math.PI * 2;
let darkCanvas = null;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

// ---- terrain ----------------------------------------------------------------------
function drawTerrain(ctx, world, cam) {
  // Zone ground.
  ctx.fillStyle = ZONES.hutan.color;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = ZONES.rawa.color;
  ctx.fillRect(1500, 0, 900, 900);
  ctx.fillStyle = ZONES.gua.color;
  ctx.fillRect(1500, 900, 900, 700);
  ctx.fillStyle = ZONES.pantai.color;
  ctx.fillRect(0, 1250, WORLD_W, 350);
  // Sea.
  const seaGrad = ctx.createLinearGradient(0, SEA_Y, 0, WORLD_H);
  seaGrad.addColorStop(0, '#2e86c1');
  seaGrad.addColorStop(1, '#1a5276');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, SEA_Y, WORLD_W, WORLD_H - SEA_Y);
  // Wet sand line.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, SEA_Y - 6, WORLD_W, 6);
  // Zone borders (subtle).
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1500, 0, 900, 900);
  ctx.beginPath();
  ctx.moveTo(0, 1250);
  ctx.lineTo(2400, 1250);
  ctx.stroke();
  // Decor: pebbles, grass, shells, flowers.
  for (const d of world.decor) {
    if (d.x < cam.x - 60 || d.x > cam.x + VIEW_W + 60 || d.y < cam.y - 60 || d.y > cam.y + VIEW_H + 60) continue;
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.scale(d.s, d.s);
    if (d.kind === 'pebble') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 4, 0, 0, TAU);
      ctx.fill();
    } else if (d.kind === 'grass') {
      ctx.strokeStyle = 'rgba(20,60,20,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-5, -9);
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -11);
      ctx.moveTo(4, 0);
      ctx.lineTo(5, -8);
      ctx.stroke();
    } else if (d.kind === 'shell') {
      ctx.fillStyle = '#f5d6a0';
      ctx.beginPath();
      ctx.arc(0, 0, 5, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = '#f9e79f';
      ctx.beginPath();
      ctx.arc(0, -3, 3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#f39c12';
      ctx.beginPath();
      ctx.arc(0, -3, 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  // Fish spots: rippling water rings.
  for (const s of FISH_SPOTS) {
    const t = world.time;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i += 1) {
      const r = 10 + ((t * 14 + i * 14) % 28);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, TAU);
      ctx.stroke();
    }
  }
  // Springs: clear blue pools.
  for (const s of SPRINGS) {
    ctx.fillStyle = '#5dade2';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 26, 16, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#aed6f1';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 16, 9, 0, 0, TAU);
    ctx.fill();
  }
}

// ---- resource nodes -----------------------------------------------------------------
function drawNode(ctx, n, time) {
  const sway = Math.sin(time * 1.4 + n.wobble) * 0.05;
  ctx.save();
  ctx.translate(n.x, n.y);
  if (n.kind === 'pohon') {
    ctx.rotate(sway);
    ctx.fillStyle = '#6e4a1f';
    ctx.fillRect(-5, -6, 10, 22);
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(0, -22, 20, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#388e3c';
    ctx.beginPath();
    ctx.arc(-12, -12, 13, 0, TAU);
    ctx.arc(12, -12, 13, 0, TAU);
    ctx.fill();
  } else if (n.kind === 'batu' || n.kind === 'besi') {
    ctx.fillStyle = n.kind === 'besi' ? '#5d6d7e' : '#8d8d8d';
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-10, -12);
    ctx.lineTo(6, -16);
    ctx.lineTo(16, 2);
    ctx.lineTo(10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(2, -12);
    ctx.lineTo(6, -4);
    ctx.lineTo(-4, -2);
    ctx.closePath();
    ctx.fill();
  } else if (n.kind === 'semak') {
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(-8, 0, 11, 0, TAU);
    ctx.arc(8, -2, 11, 0, TAU);
    ctx.arc(0, -8, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    for (const [bx, by] of [[-8, -4], [6, -8], [0, 2], [10, 2]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, TAU);
      ctx.fill();
    }
  } else if (n.kind === 'jamur') {
    ctx.fillStyle = '#f5e6c8';
    ctx.fillRect(-3, -6, 6, 12);
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.arc(0, -6, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-5, -10, 2, 0, TAU);
    ctx.arc(4, -12, 2, 0, TAU);
    ctx.fill();
  } else if (n.kind === 'serat') {
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = -2; i <= 2; i += 1) {
      ctx.moveTo(i * 5, 6);
      ctx.quadraticCurveTo(i * 6, -8, i * 8, -14);
    }
    ctx.stroke();
  } else if (n.kind === 'daun') {
    ctx.fillStyle = '#58a34c';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * TAU;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 6 - 4, 8, 4, a, 0, TAU);
      ctx.fill();
    }
  } else if (n.kind === 'liat') {
    ctx.fillStyle = '#b5651d';
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8d4a14';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 8, 4, 0, 0, TAU);
    ctx.fill();
  }
  // Damage cracks as the node is worked.
  if (n.hp < n.maxHp) {
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(0, 2);
    ctx.lineTo(6, -2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- buildings -------------------------------------------------------------------------
function drawBuilding(ctx, b, world) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.type === 'api') {
    ctx.fillStyle = '#7d7d7d';
    ctx.beginPath();
    ctx.arc(-8, 6, 6, 0, TAU);
    ctx.arc(8, 6, 6, 0, TAU);
    ctx.arc(0, 10, 6, 0, TAU);
    ctx.fill();
    if (b.lit) {
      const f = 1 + Math.sin(world.time * 9) * 0.12;
      ctx.fillStyle = '#f39c12';
      ctx.beginPath();
      ctx.moveTo(0, -26 * f);
      ctx.quadraticCurveTo(12, -8, 6, 4);
      ctx.quadraticCurveTo(-6, 4, -6, -8);
      ctx.quadraticCurveTo(-10, -12, 0, -26 * f);
      ctx.fill();
      ctx.fillStyle = '#fde74c';
      ctx.beginPath();
      ctx.moveTo(0, -16 * f);
      ctx.quadraticCurveTo(7, -4, 3, 4);
      ctx.quadraticCurveTo(-3, 4, -3, -4);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#555';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -10);
      ctx.lineTo(6, 4);
      ctx.moveTo(6, -10);
      ctx.lineTo(-6, 4);
      ctx.stroke();
    }
  } else if (b.type === 'pondok') {
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(-26, -8, 52, 26);
    ctx.fillStyle = '#5da24a';
    ctx.beginPath();
    ctx.moveTo(-32, -8);
    ctx.lineTo(0, -34);
    ctx.lineTo(32, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a2f14';
    ctx.fillRect(-8, 4, 16, 14);
  } else if (b.type === 'pagar') {
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-20, 8);
    ctx.lineTo(20, 8);
    ctx.stroke();
    ctx.lineWidth = 4;
    for (const px of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(px, 8);
      ctx.lineTo(px, -12);
      ctx.stroke();
    }
  } else if (b.type === 'jaring') {
    ctx.strokeStyle = '#d8c98a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TAU);
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.fillStyle = '#5dade2';
    ctx.beginPath();
    ctx.arc(4, 4, 4, 0, TAU);
    ctx.fill();
  } else if (b.type === 'perahu') {
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.quadraticCurveTo(0, 18, 34, 0);
    ctx.quadraticCurveTo(0, -14, -34, 0);
    ctx.fill();
    ctx.strokeStyle = '#6e4a1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();
    ctx.fillStyle = '#f5f5f5';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -8);
    ctx.lineTo(20, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- enemies ------------------------------------------------------------------------------
function drawEnemy(ctx, e, world) {
  const def = ENEMIES[e.kind];
  const night = daylight(world.t) < 0.5;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.6;
  if (e.kind === 'serigala') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -6, 9, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -13);
    ctx.lineTo(13, -21);
    ctx.lineTo(17, -13);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-30, -8, -28, 6);
    ctx.quadraticCurveTo(-22, 2, -18, 4);
    ctx.fill();
  } else if (e.kind === 'ular') {
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const w = Math.sin(world.time * 6 + e.x) * 6;
    ctx.moveTo(-18, 6);
    ctx.quadraticCurveTo(-6, -8 + w, 6, 4);
    ctx.quadraticCurveTo(14, -6, 20, 0);
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(22, -2, 6, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'babi') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 13, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(19, -4, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f5d6a0';
    ctx.beginPath();
    ctx.ellipse(27, -2, 5, 4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(22, 2);
    ctx.lineTo(28, 6);
    ctx.lineTo(24, 8);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'kala') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 9, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-26, -14, -18, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-18, -24, 4, 0, TAU);
    ctx.fill();
  } else if (e.kind === 'gagak') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 8, 0, 0, TAU);
    ctx.fill();
    const flap = Math.sin(world.time * 14) * 8;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-14, -12 - flap, -22, -6 - flap);
    ctx.quadraticCurveTo(-12, 0, -4, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(13, -3, 6, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(25, -2);
    ctx.lineTo(18, 0);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'hantu') {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#eceff1';
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.quadraticCurveTo(16, -22, 16, -4);
    ctx.lineTo(16, 12);
    for (let i = 0; i < 3; i += 1) {
      ctx.quadraticCurveTo(11 - i * 10, 20, 6 - i * 10, 12);
    }
    ctx.lineTo(-16, 12);
    ctx.lineTo(-16, -4);
    ctx.quadraticCurveTo(-16, -22, 0, -22);
    ctx.fill();
  }
  // Glowing eyes at night (and always for the ghost).
  if (night || e.kind === 'hantu') {
    ctx.fillStyle = e.kind === 'hantu' ? '#7b1fa2' : '#ff2222';
    ctx.beginPath();
    ctx.arc(14, -8, 2.5, 0, TAU);
    ctx.arc(20, -8, 2.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  // HP bar when hurt.
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(e.x - 18, e.y - 30, 36, 5);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(e.x - 18, e.y - 30, 36 * (e.hp / e.maxHp), 5);
  }
}

// ---- player -----------------------------------------------------------------------------------
function drawPlayer(ctx, world) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.25, 1.25); // v2: karakter dibesarkan ~25% (v1 terasa kecil)
  if (p.hurtFlash > 0) ctx.globalAlpha = 0.5 + Math.sin(world.time * 40) * 0.3;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 14, 5, 0, 0, TAU);
  ctx.fill();
  // Body (green jacket) + head + hat.
  ctx.fillStyle = '#2e7d32';
  rr(ctx, -11, -4, 22, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(0, -12, 9, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.arc(0, -15, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-11, -16, 22, 3);
  // Facing: a small nose / tool in hand.
  const fx = Math.cos(p.facing);
  const fy = Math.sin(p.facing);
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(fx * 10, fy * 10);
  ctx.lineTo(fx * 20, fy * 20);
  ctx.stroke();
  // Attack swing arc.
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, p.facing - 0.9, p.facing + 0.9);
    ctx.stroke();
  }
  // Fishing line.
  if (p.fishingSpot) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx * 18, fy * 18 - 6);
    ctx.lineTo((p.fishingSpot.x - p.x) / 1.25, (p.fishingSpot.y - p.y) / 1.25);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc((p.fishingSpot.x - p.x) / 1.25, (p.fishingSpot.y - p.y) / 1.25, 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD ----------------------------------------------------------------------------------------
function drawHud(ctx, world, ui) {
  const p = world.player;
  const zone = zoneAt(p.x, p.y);
  // Top-left bars.
  bar(ctx, 16, 16, 230, 18, p.health / PLAYER.maxHealth, '#e74c3c', 'DARAH', `${Math.ceil(p.health)}`);
  bar(ctx, 16, 40, 230, 18, p.hunger / PLAYER.maxHunger, '#e67e22', 'LAPAR', `${Math.ceil(p.hunger)}`);
  bar(ctx, 16, 64, 230, 18, p.thirst / PLAYER.maxThirst, '#3498db', 'HAUS', `${Math.ceil(p.thirst)}`);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(clockString(world.day, world.t), 16, 108);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(ZONES[zone].name + '  •  ' + WEATHER[world.weather].name, 16, 128);
  ctx.fillStyle = '#fde74c';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`Skor ${world.score}   •   Bunuh ${world.kills}`, 16, 148);
  // Objective line.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  rr(ctx, 16, 158, 470, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Tujuan: bangun Perahu Kecil (tekan C) atau bertahan 7 hari.', 26, 176);
  // Toast.
  if (world.toastT > 0 && world.toast) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const w = ctx.measureText(world.toast).width + 24;
    rr(ctx, VIEW_W / 2 - w / 2, 16, w, 28, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.toast, VIEW_W / 2, 35);
    ctx.textAlign = 'left';
  }
  drawMinimap(ctx, world, VIEW_W - 196, 16, 180, 120);
  drawInventory(ctx, world, ui);
}

function drawMinimap(ctx, world, x, y, w, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fill();
  const sx = w / WORLD_W;
  const sy = h / WORLD_H;
  ctx.fillStyle = ZONES.hutan.color;
  ctx.fillRect(x, y, 1500 * sx, 1250 * sy);
  ctx.fillStyle = ZONES.rawa.color;
  ctx.fillRect(x + 1500 * sx, y, 900 * sx, 900 * sy);
  ctx.fillStyle = ZONES.gua.color;
  ctx.fillRect(x + 1500 * sx, y + 900 * sy, 900 * sx, 700 * sy);
  ctx.fillStyle = ZONES.pantai.color;
  ctx.fillRect(x, y + 1250 * sy, 2400 * sx, 350 * sy);
  ctx.fillStyle = '#2e86c1';
  ctx.fillRect(x, y + SEA_Y * sy, 2400 * sx, (WORLD_H - SEA_Y) * sy);
  for (const b of world.buildings) {
    ctx.fillStyle = '#fde74c';
    ctx.fillRect(x + b.x * sx - 2, y + b.y * sy - 2, 4, 4);
  }
  for (const e of world.enemies) {
    ctx.fillStyle = '#ff2222';
    ctx.beginPath();
    ctx.arc(x + e.x * sx, y + e.y * sy, 2.5, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 3.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + world.player.x * sx, y + world.player.y * sy, 6, 0, TAU);
  ctx.stroke();
}

let invLayout = [];
function drawInventory(ctx, world, ui) {
  const p = world.player;
  const slots = invMaxSlots(world);
  const size = 46;
  const gap = 6;
  const totalW = slots * (size + gap) - gap;
  const x0 = (VIEW_W - totalW) / 2;
  const y0 = VIEW_H - size - 14;
  invLayout = [];
  for (let i = 0; i < slots; i += 1) {
    const x = x0 + i * (size + gap);
    const item = p.inv[i];
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, x, y0, size, size, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, y0, size, size, 6);
    ctx.stroke();
    if (item) {
      const def = RESOURCES[item.id];
      ctx.fillStyle = def ? def.color : '#9b59b6';
      ctx.beginPath();
      ctx.arc(x + size / 2, y0 + size / 2 - 4, 11, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const short = def ? def.name.slice(0, 7) : 'Perban';
      ctx.fillText(short, x + size / 2, y0 + size - 8);
      ctx.textAlign = 'right';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(String(item.count), x + size - 5, y0 + 15);
      ctx.textAlign = 'left';
    }
    invLayout.push({ x, y: y0, w: size, h: size, slot: i });
  }
  // Hotbar (tools) bottom-left.
  const tools = ['kapak', 'tombak', 'pancing'];
  for (let i = 0; i < 3; i += 1) {
    const x = 16 + i * 56;
    const y = VIEW_H - 60;
    const owned = world.player.tools[tools[i]];
    const equipped = world.player.hotbar[world.player.equipped] === tools[i];
    ctx.fillStyle = equipped ? 'rgba(253,231,76,0.85)' : 'rgba(0,0,0,0.6)';
    rr(ctx, x, y, 50, 50, 6);
    ctx.fill();
    ctx.strokeStyle = equipped ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = equipped ? 2.5 : 1.5;
    rr(ctx, x, y, 50, 50, 6);
    ctx.stroke();
    ctx.fillStyle = equipped ? '#111' : owned ? '#fff' : 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(TOOLS[tools[i]].name.split(' ')[0], x + 25, y + 22);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`[${i + 1}]`, x + 25, y + 40);
    ctx.textAlign = 'left';
  }
  // Perban + obor counts, bottom-right.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, VIEW_W - 220, VIEW_H - 60, 204, 50, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Perban: ${world.player.perban}  (klik di inventory)`, VIEW_W - 210, VIEW_H - 40);
  ctx.fillText(world.player.tools.obor ? 'Obor: menyala' : 'Obor: belum dibuat', VIEW_W - 210, VIEW_H - 20);
}

export function invHitTest(x, y) {
  for (const r of invLayout) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r.slot;
  }
  return -1;
}

// ---- crafting menu ---------------------------------------------------------------------
let craftLayout = [];
function drawCraftMenu(ctx, world) {
  const W = 660;
  const H = 534;
  const x0 = (VIEW_W - W) / 2;
  const y0 = (VIEW_H - H) / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#1e2b1e';
  rr(ctx, x0, y0, W, H, 12);
  ctx.fill();
  ctx.strokeStyle = '#fde74c';
  ctx.lineWidth = 2;
  rr(ctx, x0, y0, W, H, 12);
  ctx.stroke();
  ctx.fillStyle = '#fde74c';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CRAFTING — 9 Resep', VIEW_W / 2, y0 + 36);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Klik resep untuk membuat. Bahanmu:', x0 + 24, y0 + 62);
  // Own stock line.
  const stock = Object.keys(RESOURCES)
    .filter((id) => {
      for (const s of world.player.inv) if (s.id === id && s.count > 0) return true;
      return false;
    })
    .map((id) => `${RESOURCES[id].name} ${world.player.inv.filter((s) => s.id === id).reduce((a, s) => a + s.count, 0)}`)
    .join('  •  ');
  ctx.fillStyle = '#aed6a0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(stock || 'Inventory kosong — kumpulkan dulu (E).', x0 + 24, y0 + 80);
  craftLayout = [];
  let y = y0 + 96;
  for (const r of RECIPES) {
    const afford = Object.entries(r.cost).every(([id, n]) => {
      let have = 0;
      for (const s of world.player.inv) if (s.id === id) have += s.count;
      return have >= n;
    });
    const owned = r.tool ? world.player.tools[r.tool] || (r.tool === 'perban' && world.player.perban > 0) : false;
    ctx.fillStyle = afford ? 'rgba(46,125,50,0.85)' : 'rgba(60,60,60,0.85)';
    rr(ctx, x0 + 20, y, W - 40, 38, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(r.name + (owned ? '  ✓' : ''), x0 + 32, y + 16);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#d5dbdb';
    ctx.fillText(r.desc, x0 + 32, y + 32);
    const costText = Object.entries(r.cost).map(([id, n]) => {
      let have = 0;
      for (const s of world.player.inv) if (s.id === id) have += s.count;
      return `${RESOURCES[id].name} ${have}/${n}`;
    }).join('  ');
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#a9dfbf' : '#f1948a';
    ctx.fillText(costText, x0 + W - 32, y + 24);
    ctx.textAlign = 'left';
    craftLayout.push({ x: x0 + 20, y, w: W - 40, h: 38, id: r.id });
    y += 44;
  }
  ctx.fillStyle = '#ccc';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tutup dengan C atau Esc', VIEW_W / 2, y0 + H - 14);
  ctx.textAlign = 'left';
}

export function craftHitTest(x, y) {
  for (const r of craftLayout) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r.id;
  }
  return null;
}

// ---- weather & darkness -------------------------------------------------------------------
function drawWeather(ctx, world) {
  const t = world.time;
  if (world.weather === 'hujan') {
    ctx.strokeStyle = 'rgba(174,214,241,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 137 + t * 420) % (VIEW_W + 40)) - 20;
      const y = ((i * 89 + t * 700) % (VIEW_H + 40)) - 20;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
    }
    ctx.stroke();
  }
  if (world.weather === 'kabut' || world.weather === 'hujan') {
    const fogA = world.weather === 'kabut' ? 0.30 : 0.14;
    ctx.fillStyle = `rgba(220,225,230,${fogA})`;
    for (let i = 0; i < 6; i += 1) {
      const fx = ((i * 331 + t * 12) % (VIEW_W + 400)) - 200;
      const fy = 60 + i * 120;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 320, 85, 0, 0, TAU);
      ctx.fill();
    }
  }
}

function drawDarkness(ctx, world) {
  const light = daylight(world.t);
  if (light > 0.95) return;
  if (!darkCanvas) {
    darkCanvas = document.createElement('canvas');
    darkCanvas.width = VIEW_W;
    darkCanvas.height = VIEW_H;
  }
  const d = darkCanvas.getContext('2d');
  d.clearRect(0, 0, VIEW_W, VIEW_H);
  const alpha = (1 - light) * 0.93;
  d.fillStyle = `rgba(4,8,24,${alpha})`;
  d.fillRect(0, 0, VIEW_W, VIEW_H);
  // Punch light holes: player, torch, fires, huts.
  const cam = currentCam;
  d.globalCompositeOperation = 'destination-out';
  const holes = [];
  const p = world.player;
  holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: 120 });
  if (p.tools.obor) holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: 200 });
  for (const b of world.buildings) {
    if (b.type === 'api' && b.lit) holes.push({ x: b.x - cam.x, y: b.y - cam.y, r: 230 });
    if (b.type === 'pondok') holes.push({ x: b.x - cam.x, y: b.y - cam.y, r: 100 });
  }
  for (const h of holes) {
    const g = d.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g;
    d.beginPath();
    d.arc(h.x, h.y, h.r, 0, TAU);
    d.fill();
  }
  d.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCanvas, 0, 0);
}

let currentCam = { x: 0, y: 0 };

// ---- screens -------------------------------------------------------------------------------
function drawTitle(ctx, world) {
  drawWorld(ctx, world, { x: 700 - VIEW_W / 2, y: 1400 - VIEW_H / 2 });
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fde74c';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PULAU KABUT', VIEW_W / 2, 200);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('7 Hari  •  12 Resource  •  9 Resep  •  6 Musuh  •  4 Zona', VIEW_W / 2, 248);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#d5dbdb';
  ctx.fillText('Terdampar di pulau berkabut. Bertahan 7 hari sampai kapal penyelamat datang,', VIEW_W / 2, 300);
  ctx.fillText('atau bangun Perahu Kecil dan kabur lebih cepat.', VIEW_W / 2, 324);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  const lines = [
    'WASD / Panah — bergerak      E — kumpul / interaksi      Spasi — serang',
    '1-3 — pilih alat      C — crafting      M — peta      Esc — jeda',
    'Makan buah & ikan (klik di inventory), minum air tawar, hati-hati di malam hari.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 380 + i * 26));
  ctx.fillStyle = '#fde74c';
  ctx.font = 'bold 22px system-ui, sans-serif';
  if (Math.floor(world.time * 2) % 2 === 0) ctx.fillText('Tekan ENTER untuk mulai', VIEW_W / 2, 500);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, win) {
  ctx.fillStyle = win ? 'rgba(20,60,30,0.82)' : 'rgba(60,10,10,0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(win ? 'SELAMAT! KAMU HIDUP' : 'KAMU TUMBANG', VIEW_W / 2, 260);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(world.cause, VIEW_W / 2, 310);
  ctx.fillStyle = '#fde74c';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Skor ${world.score}   •   Hari ${world.day}   •   Musuh dikalahkan ${world.kills}   •   Dikumpulkan ${world.gathered}`, VIEW_W / 2, 360);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  if (Math.floor(world.time * 2) % 2 === 0) ctx.fillText('Tekan ENTER untuk main lagi', VIEW_W / 2, 420);
  ctx.textAlign = 'left';
}

// ---- world pass --------------------------------------------------------------------------------
function drawWorld(ctx, world, cam) {
  currentCam = cam;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, world, cam);
  for (const b of world.buildings) drawBuilding(ctx, b, world);
  for (const n of world.nodes) {
    if (!n.alive) continue;
    if (n.x < cam.x - 60 || n.x > cam.x + VIEW_W + 60 || n.y < cam.y - 60 || n.y > cam.y + VIEW_H + 60) continue;
    drawNode(ctx, n, world.time);
  }
  // Interact prompt: nearest node / spot label.
  drawPlayer(ctx, world);
  for (const e of world.enemies) drawEnemy(ctx, e, world);
  ctx.restore();
}

// ---- main render entry ---------------------------------------------------------------------------
export function render(ctx, world, screen, ui) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const p = world.player;
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2)),
  };
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
    return;
  }
  drawWorld(ctx, world, cam);
  drawDarkness(ctx, world);
  drawWeather(ctx, world);
  drawHud(ctx, world, ui);
  if (screen === SCREEN_OVER) drawEnd(ctx, world, false);
  else if (screen === SCREEN_WIN) drawEnd(ctx, world, true);
  else if (ui.craftOpen) drawCraftMenu(ctx, world);
  else if (ui.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Esc untuk lanjut  •  M untuk peta  •  C untuk crafting', VIEW_W / 2, VIEW_H / 2 + 30);
    ctx.textAlign = 'left';
  }
  if (ui.mapBig) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawMinimap(ctx, world, VIEW_W / 2 - 300, VIEW_H / 2 - 200, 600, 400);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PETA PULAU KABUT — M untuk tutup', VIEW_W / 2, VIEW_H / 2 - 220);
    ctx.textAlign = 'left';
  }
}
