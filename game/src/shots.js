// The three staged frames behind ?shot=cover|surface|beacon. Each is a real state of the real
// game, built through its own functions, so the frame is what play looks like at that moment.
import { SITES } from './config.js';
import { addLog, startSurface } from './world.js';

function chart(world, id) {
  const site = SITES.find((s) => s.id === id);
  if (!site) return;
  world.charted[id] = true;
  world.stats.scans += 1;
  if (site.yield?.fuel) world.fuel = Math.min(world.maxFuel, world.fuel + site.yield.fuel);
  if (site.yield?.samples) world.samples += site.yield.samples;
  if (site.yield?.keys) world.keys += site.yield.keys;
  addLog(world, site.name, site.log);
}

function pointAt(world, id) {
  const site = SITES.find((s) => s.id === id);
  world.ship.angle = Math.atan2(site.y - world.ship.y, site.x - world.ship.x);
}

export function stageShot(name, world) {
  if (name === 'surface') return stageSurface(world);
  if (name === 'beacon') return stageBeacon(world);
  return stageCover(world);
}

function stageCover(world) {
  world.time = 734;
  world.fuel = 63;
  world.samples = 9;
  world.keys = 1;
  chart(world, 'halcyon');
  chart(world, 'cinder');
  chart(world, 'loom');
  world.keys = 1;
  world.samples = 9;
  world.fuel = 63;
  world.ship.x = 820;
  world.ship.y = 842;
  world.ship.vx = 26;
  world.ship.vy = -18;
  pointAt(world, 'vesper');
  world.targetId = 'vesper';
  world.camera.x = 1000;
  world.camera.y = 990;
  world.camera.zoom = 0.76;
  world.scanSiteId = 'vesper';
  world.scanProgress.vesper = 0.68;
  addLog(world, 'Vesper', 'The ring plane catches the engine light. A survey stake is ready at the terminator.');
  return { screen: 'map' };
}

function stageSurface(world) {
  world.time = 1104;
  chart(world, 'vesper');
  chart(world, 'halcyon');
  world.keys = 1;
  world.samples = 8;
  world.fuel = 58;
  startSurface(world, SITES.find((s) => s.id === 'vesper'));
  const state = world.surface;
  state.samples = 1;
  state.nodes[0].taken = true;
  state.roverX = state.nodes[1].x - 24;
  state.roverVx = 38;
  state.roverTilt = 0.02;
  state.cameraX = Math.max(0, state.roverX - 430);
  state.time = 31;
  state.message = 'Core 1 stowed. Two more inside the ridge line.';
  state.messageUntil = 33;
  addLog(world, 'Vesper', 'Surface team on the terminator shelf. One core cut, two to go.');
  return { screen: 'surface' };
}

function stageBeacon(world) {
  world.time = 2146;
  for (const id of ['vesper', 'cinder', 'halcyon', 'loom', 'orrery', 'salt', 'ember', 'kite', 'tallow', 'vault', 'hush']) chart(world, id);
  world.keys = 3;
  world.samples = 17;
  world.fuel = 38;
  world.charted.beacon = true;
  world.stats.scans += 1;
  world.completed = true;
  world.ship.x = 3328;
  world.ship.y = 862;
  world.ship.vx = 18;
  world.ship.vy = -6;
  pointAt(world, 'beacon');
  world.targetId = 'beacon';
  world.camera.x = 3320;
  world.camera.y = 920;
  world.camera.zoom = 0.8;
  addLog(world, 'The Pale Beacon', 'The three keys turn. The beacon wakes, and the colony ships answer from the dark.');
  addLog(world, 'Kestrel Deep', 'A light at the edge of the chart. Somewhere beyond it, the colony fleet changes course.');
  return { screen: 'map' };
}
