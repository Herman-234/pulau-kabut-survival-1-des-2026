// PULAU KABUT — main: boot, game loop, screens, and the wiring between input,
// world and render. Also exposes window.__game for headless playtests.
import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, step, useItem, craft, EVENT_DAY, EVENT_NIGHT, EVENT_OVER, EVENT_WIN, EVENT_HURT } from './world.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN, invHitTest, craftHitTest } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);

let screen = SCREEN_TITLE;
let craftOpen = false;
let mapBig = false;
let paused = false;
let shotUi = null;

if (shot) {
  shotUi = stageShot(shot, world);
  screen = shotUi.screen;
  craftOpen = shotUi.ui.craftOpen;
  mapBig = shotUi.ui.mapBig;
}

function restart() {
  const w = createWorld(seed);
  Object.keys(w).forEach((k) => { world[k] = w[k]; });
  screen = SCREEN_PLAY;
  craftOpen = false;
  mapBig = false;
  paused = false;
}

function onEvents(events) {
  if (events & EVENT_DAY) sfx.day();
  if (events & EVENT_NIGHT) sfx.night();
  if (events & EVENT_OVER) {
    screen = SCREEN_OVER;
    sfx.lose();
  }
  if (events & EVENT_WIN) {
    screen = SCREEN_WIN;
    sfx.win();
  }
  if (events & EVENT_HURT) sfx.hurt();
}

let last = performance.now();
// In ?shot= mode the staged scene is frozen: the frame loop renders it but never
// steps the world, so the screenshot is exactly the staged frame.
const frozen = !!shot;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // --- global keys ---
  if (input.take('enter')) {
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
      restart();
      sfx.click();
    }
  }
  if (input.take('escape')) {
    if (craftOpen) craftOpen = false;
    else if (mapBig) mapBig = false;
    else if (screen === SCREEN_PLAY) paused = !paused;
  }
  if (input.take('craft') && screen === SCREEN_PLAY && !paused) {
    craftOpen = !craftOpen;
    sfx.click();
  }
  if (input.take('map') && screen === SCREEN_PLAY && !paused) {
    mapBig = !mapBig;
    sfx.click();
  }

  // --- mouse clicks (crafting buttons, inventory use) ---
  const click = input.takeClick();
  if (click && screen === SCREEN_PLAY && !paused) {
    if (craftOpen) {
      const recipe = craftHitTest(click.x, click.y);
      if (recipe) {
        const before = world.crafted;
        if (craft(world, recipe)) sfx.craft();
        else if (world.crafted === before) sfx.deny();
      }
    } else {
      const slot = invHitTest(click.x, click.y);
      if (slot >= 0) {
        const item = world.player.inv[slot];
        if (item) {
          if (useItem(world, item.id)) sfx.eat();
          else sfx.deny();
        }
      }
    }
  }

  // --- hotbar equip ---
  if (input.take('slot1')) world.player.equipped = 0;
  if (input.take('slot2')) world.player.equipped = 1;
  if (input.take('slot3')) world.player.equipped = 2;

  // --- step the world ---
  if (!frozen && screen === SCREEN_PLAY && !paused && !craftOpen && !mapBig) {
    const { mx, my } = input.move();
    const ctrl = {
      mx, my,
      interact: input.held('interact'),
      attack: input.take('attack'),
      craft: null,
      useItem: null,
      equip: null,
    };
    const events = step(world, dt, ctrl);
    onEvents(events);
  }

  render(ctx, world, screen, { craftOpen, mapBig, paused });
  requestAnimationFrame(frame);
}

// Debug / test hook: headless playtests drive the game through this.
window.__game = {
  world,
  get screen() { return screen; },
  get craftOpen() { return craftOpen; },
  restart,
  step(dt, ctrl) {
    const events = step(world, dt, ctrl || { mx: 0, my: 0, interact: false, attack: false });
    onEvents(events);
    return events;
  },
  render() {
    render(ctx, world, screen, { craftOpen, mapBig, paused });
  },
};

requestAnimationFrame(frame);
