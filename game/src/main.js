// Boot and the one loop. Input is read every frame, the world advances in fixed 1/60 s steps,
// the renderer paints it, and the HUD writes the words around it. ?seed=N fixes the sector;
// ?shot=cover|surface|beacon stages a frame and sets window.__shotReady for a screenshot.
import { SITES, STEP } from './config.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, distance, resetWorld, setTarget, update } from './world.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : (Date.now() & 0xffffffff);

const canvas = document.getElementById('game');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const hud = createHud();
// A read handle for local play-testing and the screenshot harness; the game never reads it.
window.__paleBeacon = world;

const input = createInput(canvas, (x, y) => {
  if (world.screen !== 'map') return;
  const point = renderer.screenToWorld(x, y);
  let picked = null;
  let best = Infinity;
  for (let i = 0; i < SITES.length; i += 1) {
    const site = SITES[i];
    const d = distance(point, site);
    if (d < site.r + 110 && d < best) {
      picked = site;
      best = d;
    }
  }
  if (picked) setTarget(world, picked.id);
  else {
    world.targetId = null;
    world.autopilot = false;
  }
});

function runShot(name) {
  stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world);
    hud.update(world);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  const MAX_FRAME = 0.25;

  function frame(now) {
    requestAnimationFrame(frame);
    const actions = input.take();

    if (actions.restart && (world.screen === 'won' || world.completed)) {
      resetWorld(world, Date.now() & 0xffffffff);
      accumulator = 0;
      last = now;
      return;
    }

    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    let first = true;
    while (accumulator >= STEP) {
      // A key pressed this frame acts once, on the first fixed step; holding still drives the ship.
      const stepActions = first
        ? actions
        : { ...actions, interact: false, autopilot: false, reserve: false, restart: false, sample: false, back: false };
      if (world.screen !== 'won') update(world, STEP, stepActions);
      accumulator -= STEP;
      first = false;
    }
    renderer.draw(world);
    hud.update(world);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
