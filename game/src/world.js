// The simulation: the ship, the Kestrel Deep, fuel and samples, the scan that charts a site, the
// survey log, the autopilot and the two ways a run ends. Nothing here touches the DOM or draws.
import { SHIP, SITES, START, STEP, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createSurface, stepSurface } from './surface.js';

const TAU = Math.PI * 2;

export function siteById(id) {
  for (let i = 0; i < SITES.length; i += 1) if (SITES[i].id === id) return SITES[i];
  return null;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function createWorld(seed) {
  const world = {
    seed,
    random: createRandom(seed),
    time: 0,
    screen: 'map',
    completed: false,
    fuel: START.fuel,
    maxFuel: START.maxFuel,
    samples: START.samples,
    keys: START.keys,
    ship: { x: 520, y: 1120, vx: 0, vy: 0, angle: 0, thrust: 0 },
    camera: { x: 820, y: 1020, zoom: 0.9 },
    targetId: null,
    autopilot: false,
    charted: {},
    scanSiteId: null,
    scanProgress: {},
    log: [],
    nextLog: 1,
    message: '',
    messageUntil: 0,
    towTimer: 0,
    surface: null,
    stats: { scans: 0, samples: 0, distance: 0 },
  };
  resetWorld(world, seed);
  return world;
}

export function resetWorld(world, seed) {
  world.seed = seed ?? world.seed;
  world.random = createRandom(world.seed);
  world.time = 0;
  world.screen = 'map';
  world.completed = false;
  world.fuel = START.fuel;
  world.samples = START.samples;
  world.keys = START.keys;
  world.ship = { x: 520, y: 1120, vx: 0, vy: 0, angle: 0, thrust: 0 };
  world.camera = { x: 820, y: 1020, zoom: 0.9 };
  world.targetId = null;
  world.autopilot = false;
  world.charted = {};
  world.scanSiteId = null;
  world.scanProgress = {};
  world.log = [];
  world.nextLog = 1;
  world.message = '';
  world.messageUntil = 0;
  world.towTimer = 0;
  world.surface = null;
  world.stats = { scans: 0, samples: 0, distance: 0 };
  addLog(world, 'Port Meridian', 'Survey cutter Meridian released from dry dock. The Kestrel Deep is open ahead.');
  addLog(world, 'Kestrel Deep', 'Three archive keys will wake the Pale Beacon. Chart what you can on the way.');
  world.charted.port = true;
}

export function addLog(world, site, text) {
  world.log.push({ n: world.nextLog++, site, text, t: world.time });
  if (world.log.length > 40) world.log.shift();
}

export function setMessage(world, text, seconds = 3.2) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

/** The site whose hull is within scanning reach, or null. */
export function scannableSite(world) {
  let best = null;
  let bestDistance = Infinity;
  for (let i = 0; i < SITES.length; i += 1) {
    const site = SITES[i];
    const d = distance(world.ship, site) - site.r;
    if (d < SHIP.scanRange && d < bestDistance) {
      best = site;
      bestDistance = d;
    }
  }
  return best;
}

export function nearSite(world, id, range = 150) {
  const site = siteById(id);
  return site !== null && distance(world.ship, site) - site.r < range;
}

export function setTarget(world, id) {
  world.targetId = id;
  world.autopilot = false;
  const site = siteById(id);
  if (site) setMessage(world, `Course laid for ${site.name}. F engages the autopilot.`, 2.6);
}

export function engageAutopilot(world) {
  if (world.targetId === null) {
    setMessage(world, 'Pick a site on the chart first.');
    return;
  }
  world.autopilot = true;
  setMessage(world, `Autopilot engaged for ${siteById(world.targetId).name}.`, 2.4);
}

/** Chart a site: pay its yield, write its log line and open the next decision. */
export function chartSite(world, site) {
  if (world.charted[site.id]) return;
  if (site.id === 'beacon' && world.keys < 3) {
    setMessage(world, `The cradle is empty. ${3 - world.keys} archive ${3 - world.keys === 1 ? 'key' : 'keys'} still missing.`, 4);
    addLog(world, site.name, 'The beacon answers the scan but will not wake: its cradle wants three archive keys.');
    return;
  }
  world.charted[site.id] = true;
  world.stats.scans += 1;
  const yieldLine = site.yield ?? {};
  if (yieldLine.fuel) world.fuel = Math.min(world.maxFuel, world.fuel + yieldLine.fuel);
  if (yieldLine.samples) {
    world.samples += yieldLine.samples;
    world.stats.samples += yieldLine.samples;
  }
  if (yieldLine.keys) world.keys += yieldLine.keys;
  addLog(world, site.name, site.log);
  setMessage(world, `${site.name} charted.`, 3);

  if (site.id === 'beacon' && world.keys >= 3) {
    world.completed = true;
    world.screen = 'won';
    world.autopilot = false;
    addLog(world, 'The Pale Beacon', 'The three keys turn. The beacon wakes, and the colony ships answer from the dark.');
  }
}

/** Trade five samples for a fuel cell at Port Meridian. */
export function tradeAtPort(world) {
  if (!nearSite(world, 'port', 160)) return false;
  if (world.samples < 5) {
    setMessage(world, 'Port Meridian: five samples buy a fuel cell.');
    return true;
  }
  if (world.fuel >= world.maxFuel - 1) {
    setMessage(world, 'Port Meridian: tanks are already full.');
    return true;
  }
  world.samples -= 5;
  world.fuel = Math.min(world.maxFuel, world.fuel + 30);
  addLog(world, 'Port Meridian', 'Five samples traded for a fuel cell. The dock crew waves the cutter out again.');
  setMessage(world, 'Fuel cell loaded. Tanks at ' + Math.round(world.fuel) + '.', 3);
  return true;
}

/** Burn one archive key for an emergency fuel reserve. */
export function burnReserve(world) {
  if (world.keys <= 0) {
    setMessage(world, 'No archive key left to burn.');
    return false;
  }
  world.keys -= 1;
  world.fuel = Math.min(world.maxFuel, world.fuel + 30);
  addLog(world, 'Meridian', 'Emergency reserve: one archive key fed to the reactor. The tanks take thirty.');
  setMessage(world, 'One key burned for thirty fuel.', 3);
  return true;
}

export function startSurface(world, site) {
  world.screen = 'surface';
  world.surface = createSurface(world, site);
  world.autopilot = false;
}

export function endSurface(world) {
  const state = world.surface;
  if (state === null) return;
  world.samples += state.samples;
  world.stats.samples += state.samples;
  addLog(world, state.siteName, `Surface survey complete: ${state.samples} core${state.samples === 1 ? '' : 's'} cut and stowed.`);
  setMessage(world, `Back in orbit over ${state.siteName}. ${state.samples} cores stowed.`, 3.4);
  world.screen = 'map';
  world.surface = null;
  world.ship.vx = 0;
  world.ship.vy = 0;
}

function stepShip(world, dt, controls) {
  const ship = world.ship;
  const manual = controls.thrust !== 0 || controls.turn !== 0;

  if (manual) world.autopilot = false;

  if (world.autopilot && world.targetId !== null) {
    const target = siteById(world.targetId);
    if (target) {
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const dist = Math.hypot(dx, dy) - target.r;
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      const turn = Math.max(-1, Math.min(1, diff * 2.4));
      ship.angle += turn * SHIP.turnRate * dt;
      if (dist > SHIP.autopilotStop && Math.abs(diff) < 0.42 && world.fuel > 0) {
        const a = SHIP.accel * 0.9;
        ship.vx += Math.cos(ship.angle) * a * dt;
        ship.vy += Math.sin(ship.angle) * a * dt;
        world.fuel = Math.max(0, world.fuel - SHIP.autopilotBurn * dt);
        ship.thrust = 1;
      } else {
        ship.thrust = 0;
        if (dist <= SHIP.autopilotStop) {
          world.autopilot = false;
          ship.vx *= 0.82;
          ship.vy *= 0.82;
          setMessage(world, `${target.name}: station keeping.`, 2.4);
        }
      }
    }
  } else {
    ship.angle += controls.turn * SHIP.turnRate * dt;
    ship.thrust = 0;
    if (controls.thrust !== 0 && world.fuel > 0) {
      const power = controls.thrust > 0 ? SHIP.accel : SHIP.retro;
      ship.vx += Math.cos(ship.angle) * power * controls.thrust * dt;
      ship.vy += Math.sin(ship.angle) * power * controls.thrust * dt;
      world.fuel = Math.max(0, world.fuel - SHIP.fuelBurn * dt);
      ship.thrust = controls.thrust;
    }
  }

  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  world.stats.distance += speed * dt;

  if (ship.x < 60) { ship.x = 60; ship.vx = Math.abs(ship.vx) * 0.35; }
  if (ship.x > WORLD.width - 60) { ship.x = WORLD.width - 60; ship.vx = -Math.abs(ship.vx) * 0.35; }
  if (ship.y < 60) { ship.y = 60; ship.vy = Math.abs(ship.vy) * 0.35; }
  if (ship.y > WORLD.height - 60) { ship.y = WORLD.height - 60; ship.vy = -Math.abs(ship.vy) * 0.35; }
}

export function update(world, dt, controls) {
  world.time += dt;
  if (world.screen === 'won') return;

  if (world.screen === 'surface') {
    stepSurface(world, dt, controls);
    if (world.surface !== null && world.surface.done && world.surface.time - world.surface.doneAt > 1.6) {
      endSurface(world);
    }
    return;
  }

  stepShip(world, dt, controls);

  // The scan: hold Space inside a site's reach, and keep the ship steady while the ring closes.
  const site = scannableSite(world);
  world.scanSiteId = site === null ? null : site.id;
  if (site !== null && controls.scan && !world.charted[site.id]) {
    const blocked = site.id === 'beacon' && world.keys < 3;
    if (blocked) {
      setMessage(world, `The beacon cradle wants three archive keys. ${world.keys} aboard.`, 2.4);
    } else {
      const progress = (world.scanProgress[site.id] ?? 0) + dt / SHIP.scanSeconds;
      world.scanProgress[site.id] = progress;
      if (progress >= 1) {
        world.scanProgress[site.id] = 0;
        chartSite(world, site);
      }
    }
  } else {
    for (const id in world.scanProgress) {
      if (world.scanProgress[id] > 0) world.scanProgress[id] = Math.max(0, world.scanProgress[id] - dt * 0.28);
    }
  }

  if (controls.interact) {
    if (nearSite(world, 'port', 160)) tradeAtPort(world);
    else if (site !== null && site.surface) startSurface(world, site);
    else {
      const landing = SITES.find((s) => s.surface && distance(world.ship, s) - s.r < 160);
      if (landing) startSurface(world, landing);
      else setMessage(world, 'Nothing to land on inside this orbit.');
    }
  }
  if (controls.reserve) burnReserve(world);
  if (controls.autopilot) engageAutopilot(world);

  // Out of fuel and barely moving: a port tug answers, so a run never dead-ends in the dark.
  const speed = Math.hypot(world.ship.vx, world.ship.vy);
  if (world.fuel <= 0 && speed < 10) {
    world.towTimer += dt;
    if (world.towTimer > 4) {
      world.towTimer = 0;
      world.ship.x = 520;
      world.ship.y = 1120;
      world.ship.vx = 0;
      world.ship.vy = 0;
      world.fuel = 18;
      world.samples = Math.max(0, world.samples - 2);
      addLog(world, 'Port Meridian', 'A port tug answers the distress call. Towed home, two samples lighter, with a splash of fuel.');
      setMessage(world, 'Towed to Port Meridian. Two samples lighter, tanks at 18.', 4);
    }
  } else {
    world.towTimer = 0;
  }

  const follow = Math.min(1, dt * 2.4);
  world.camera.x += (world.ship.x - world.camera.x) * follow;
  world.camera.y += (world.ship.y - world.camera.y) * follow;
}

/** Elapsed time as T+mm:ss, the survey log's clock. */
export function clock(world) {
  const total = Math.floor(world.time);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `T+${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export { STEP };
