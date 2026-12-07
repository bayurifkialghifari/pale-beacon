// The surface survey: a rover on a planet's skin, three sample cores, and the drive back to the
// lander. It has its own small world and its own painter, so the map renderer stays about space.
import { FIELD, PALETTE, SURFACE } from './config.js';
import { createRandom } from './random.js';

const TAU = Math.PI * 2;
const GROUND = 566;

function heightAt(state, x) {
  return (
    GROUND -
    Math.sin(x * 0.0042 + state.phase) * 26 -
    Math.sin(x * 0.011 + state.phase * 1.7) * 11 -
    Math.sin(x * 0.021 + state.phase * 0.4) * 4
  );
}

export function createSurface(world, site) {
  const random = createRandom((world.seed ^ 0x9e3779b9) + site.x);
  const nodes = [];
  for (let i = 0; i < SURFACE.nodeCount; i += 1) {
    nodes.push({ x: 520 + i * 430 + random() * 120, taken: false, id: i + 1 });
  }
  return {
    siteId: site.id,
    siteName: site.name,
    accent: site.accent ?? PALETTE.cyan,
    terrain: site.terrain ?? 'dust',
    phase: random() * TAU,
    roverX: 250,
    roverVx: 0,
    roverTilt: 0,
    nodes,
    samples: 0,
    time: 0,
    done: false,
    doneAt: 0,
    cameraX: 0,
    dust: [],
    message: 'Drive with A and D. Sample a core with Space.',
    messageUntil: 4,
  };
}

function spawnDust(state, amount) {
  for (let i = 0; i < amount; i += 1) {
    state.dust.push({
      x: state.roverX - 18 + Math.random() * 8,
      y: heightAt(state, state.roverX) - 4,
      vx: -20 - Math.random() * 70,
      vy: -12 - Math.random() * 34,
      life: 0.4 + Math.random() * 0.5,
      size: 1 + Math.random() * 2.2,
    });
  }
  if (state.dust.length > 90) state.dust.splice(0, state.dust.length - 90);
}

export function stepSurface(world, dt, controls) {
  const state = world.surface;
  state.time += dt;
  if (state.messageUntil < state.time) state.message = '';

  if (state.done) return;

  const drive = controls.drive;
  state.roverVx += drive * SURFACE.roverAccel * dt;
  state.roverVx *= Math.exp(-SURFACE.roverDrag * dt);
  if (Math.abs(state.roverVx) > SURFACE.roverMax) {
    state.roverVx = Math.sign(state.roverVx) * SURFACE.roverMax;
  }
  if (drive === 0 && Math.abs(state.roverVx) < 2) state.roverVx = 0;
  state.roverX += state.roverVx * dt;
  if (state.roverX < 90) { state.roverX = 90; state.roverVx = 0; }
  if (state.roverX > SURFACE.width - 90) { state.roverX = SURFACE.width - 90; state.roverVx = 0; }
  state.roverTilt += (Math.max(-0.12, Math.min(0.12, state.roverVx / 1600)) - state.roverTilt) * Math.min(1, dt * 8);

  if (Math.abs(state.roverVx) > 30 && Math.random() < dt * 18) spawnDust(state, 1);

  for (let i = 0; i < state.dust.length; i += 1) {
    const p = state.dust[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 42 * dt;
    p.life -= dt;
  }
  state.dust = state.dust.filter((p) => p.life > 0);

  if (controls.sample) {
    let picked = false;
    for (let i = 0; i < state.nodes.length; i += 1) {
      const node = state.nodes[i];
      if (!node.taken && Math.abs(node.x - state.roverX) < SURFACE.sampleRange) {
        node.taken = true;
        state.samples += 1;
        spawnDust(state, 16);
        picked = true;
        state.message = `Core ${node.id} stowed. ${state.samples} of ${state.nodes.length} aboard.`;
        state.messageUntil = state.time + 2.4;
        break;
      }
    }
    if (!picked && !state.done) {
      state.message = 'No core inside the arm\'s reach. Drive closer.';
      state.messageUntil = state.time + 2;
    }
  }

  if (controls.back) {
    state.done = true;
    state.doneAt = state.time - 1.2;
  }

  if (state.samples >= state.nodes.length && !state.done) {
    state.done = true;
    state.doneAt = state.time;
    state.message = 'All cores stowed. The lander is warming its engines.';
    state.messageUntil = state.time + 3;
  }

  const cameraTarget = Math.max(0, Math.min(SURFACE.width - FIELD.width, state.roverX - 430));
  state.cameraX += (cameraTarget - state.cameraX) * Math.min(1, dt * 4);
}

/** Paint the surface scene in the 1280x720 logical frame. */
export function drawSurface(ctx, world) {
  const state = world.surface;
  const offset = state.cameraX;

  const sky = ctx.createLinearGradient(0, 0, 0, GROUND + 60);
  sky.addColorStop(0, '#050810');
  sky.addColorStop(0.55, '#0b1420');
  sky.addColorStop(1, '#17202a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Stars thin out near the horizon, as they do under an atmosphere.
  const stars = createRandom(world.seed ^ 0x51ed270b);
  for (let i = 0; i < 150; i += 1) {
    const x = stars() * FIELD.width;
    const y = stars() * 360;
    const a = (1 - y / 420) * 0.7;
    ctx.fillStyle = `rgba(220, 235, 250, ${a.toFixed(3)})`;
    ctx.fillRect(x, y, stars() < 0.12 ? 2 : 1, 1);
  }

  // The world the rover came from, hanging over the ridge.
  const px = 990 - offset * 0.06;
  const py = 168;
  const glow = ctx.createRadialGradient(px, py, 40, px, py, 190);
  glow.addColorStop(0, 'rgba(140, 205, 220, 0.18)');
  glow.addColorStop(1, 'rgba(140, 205, 220, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(px, py, 190, 0, TAU);
  ctx.fill();
  const planet = ctx.createRadialGradient(px - 38, py - 44, 8, px, py, 112);
  planet.addColorStop(0, '#eef7f8');
  planet.addColorStop(0.32, '#b9dde4');
  planet.addColorStop(0.62, state.accent);
  planet.addColorStop(1, '#101b26');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(px, py, 112, 0, TAU);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, 112, 0, TAU);
  ctx.clip();
  const land = createRandom(world.seed ^ 0x3b7f21a9);
  for (let i = 0; i < 4; i += 1) {
    const cx = px + (land() - 0.5) * 150;
    const cy = py + (land() - 0.5) * 130;
    ctx.fillStyle = `rgba(26, 58, 70, ${0.10 + land() * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 12 + land() * 26, 7 + land() * 14, land() * TAU, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.beginPath();
  ctx.ellipse(px - 18, py - 36, 82, 8, -0.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(px + 20, py + 18, 64, 6, -0.2, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(210, 240, 250, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(px, py, 176, 38, -0.28, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(210, 240, 250, 0.18)';
  ctx.beginPath();
  ctx.ellipse(px, py, 150, 30, -0.28, 0, TAU);
  ctx.stroke();

  // A small moon, high and to the right, so the sky has depth.
  const mx = 1180;
  const my = 292;
  const moon = ctx.createRadialGradient(mx - 8, my - 9, 2, mx, my, 24);
  moon.addColorStop(0, '#d9d3c6');
  moon.addColorStop(1, '#5c5b58');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(mx, my, 24, 0, TAU);
  ctx.fill();

  // Two ridgelines, then the ground the rover drives on.
  drawRidge(ctx, state, offset * 0.18, 470, 90, 'rgba(24, 36, 48, 0.85)');
  drawRidge(ctx, state, offset * 0.4, 512, 56, 'rgba(18, 28, 38, 0.95)');

  const ground = ctx.createLinearGradient(0, 500, 0, FIELD.height);
  ground.addColorStop(0, state.terrain === 'rust' ? '#5a3a2e' : state.terrain === 'ice' ? '#3d5360' : '#3d444d');
  ground.addColorStop(0.35, state.terrain === 'rust' ? '#33211b' : state.terrain === 'ice' ? '#24343e' : '#252b33');
  ground.addColorStop(1, state.terrain === 'rust' ? '#120c0a' : state.terrain === 'ice' ? '#0a1116' : '#090c10');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 8) {
    ctx.lineTo(x, heightAt(state, x + offset));
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();

  // A pale seam at the horizon, then boulders that give the plain a scale.
  ctx.strokeStyle = 'rgba(205, 226, 240, 0.20)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= FIELD.width; x += 8) {
    const y = heightAt(state, x + offset) + 1;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const rocks = createRandom(world.seed ^ 0x77a1c3e5);
  for (let i = 0; i < 9; i += 1) {
    const wx = rocks() * SURFACE.width;
    const x = wx - offset;
    if (x < -60 || x > FIELD.width + 60) continue;
    const size = 8 + rocks() * 26;
    const y = heightAt(state, wx) + 4;
    ctx.fillStyle = 'rgba(10, 14, 19, 0.9)';
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * 0.42, 0, Math.PI, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 210, 226, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * 0.42, 0, Math.PI, TAU);
    ctx.stroke();
  }

  // Fine surface grain: a handful of stones and cracks that scroll with the camera.
  const grain = createRandom(world.seed ^ 0x2f6a1c3d);
  for (let i = 0; i < 160; i += 1) {
    const wx = grain() * SURFACE.width;
    const x = wx - offset;
    if (x < -20 || x > FIELD.width + 20) continue;
    const y = heightAt(state, wx) + 6 + grain() * 90;
    ctx.fillStyle = grain() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, y, 2 + grain() * 7, 1 + grain() * 2);
  }

  drawNodes(ctx, state, offset);
  drawRover(ctx, state);

  // Dust.
  for (let i = 0; i < state.dust.length; i += 1) {
    const p = state.dust[i];
    ctx.fillStyle = `rgba(198, 176, 148, ${Math.max(0, p.life).toFixed(2)})`;
    ctx.fillRect(p.x - offset, p.y, p.size, p.size);
  }

  // A quiet vignette keeps the frame readable at thumbnail size.
  const vignette = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 320, FIELD.width / 2, FIELD.height / 2, 780);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  if (state.done) {
    ctx.fillStyle = 'rgba(4, 8, 14, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `italic 42px ${'"Iowan Old Style", Palatino, Georgia, serif'}`;
    ctx.textAlign = 'center';
    ctx.fillText('Cores stowed.', FIELD.width / 2, 300);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `15px ${'"Cascadia Mono", Consolas, monospace'}`;
    ctx.fillText('THE LANDER IS CLIMBING BACK TO ORBIT', FIELD.width / 2, 342);
  }
}

function drawRidge(ctx, state, offset, base, amplitude, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 10) {
    const wx = x + offset;
    const y = base - Math.sin(wx * 0.006 + state.phase) * amplitude * 0.5 - Math.sin(wx * 0.0021) * amplitude;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function drawNodes(ctx, state, offset) {
  for (let i = 0; i < state.nodes.length; i += 1) {
    const node = state.nodes[i];
    const x = node.x - offset;
    if (x < -80 || x > FIELD.width + 80) continue;
    const y = heightAt(state, node.x);
    const near = Math.abs(node.x - state.roverX) < SURFACE.sampleRange;
    if (node.taken) {
      ctx.strokeStyle = 'rgba(140, 158, 176, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 26);
      ctx.stroke();
      continue;
    }
    const pulse = 0.6 + Math.sin(state.time * 3 + i) * 0.25;
    const glow = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, near ? 58 : 40);
    glow.addColorStop(0, `rgba(240, 179, 90, ${0.5 * pulse})`);
    glow.addColorStop(1, 'rgba(240, 179, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 18, near ? 58 : 40, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = near ? '#f0b35a' : 'rgba(240, 179, 90, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y - 44);
    ctx.stroke();
    ctx.fillStyle = near ? '#f6cd8c' : '#d9a253';
    ctx.beginPath();
    ctx.moveTo(x, y - 54);
    ctx.lineTo(x + 7, y - 44);
    ctx.lineTo(x, y - 34);
    ctx.lineTo(x - 7, y - 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(232, 238, 246, 0.8)';
    ctx.font = `10px ${'"Cascadia Mono", Consolas, monospace'}`;
    ctx.textAlign = 'center';
    ctx.fillText(`CORE ${node.id}`, x, y - 62);
    if (near) {
      ctx.strokeStyle = 'rgba(240, 179, 90, 0.5)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 30, 8, 0, 0, TAU);
      ctx.stroke();
    }
  }
}

function drawRover(ctx, state) {
  const x = state.roverX - state.cameraX;
  const y = heightAt(state, state.roverX);
  const tilt = state.roverTilt;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(1.35, 1.35);

  // Headlight.
  const light = ctx.createLinearGradient(20, -16, 210, -6);
  light.addColorStop(0, 'rgba(240, 210, 160, 0.24)');
  light.addColorStop(1, 'rgba(240, 210, 160, 0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(18, -20);
  ctx.lineTo(230, -64);
  ctx.lineTo(230, 26);
  ctx.closePath();
  ctx.fill();

  // Wheels.
  for (const wx of [-26, 24]) {
    ctx.fillStyle = '#0c1118';
    ctx.beginPath();
    ctx.arc(wx, -7, 11, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 200, 220, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(wx, -7, 6, state.roverX * 0.05, state.roverX * 0.05 + TAU);
    ctx.stroke();
  }

  // Body and mast.
  ctx.fillStyle = '#d7dde5';
  ctx.beginPath();
  ctx.moveTo(-36, -18);
  ctx.lineTo(24, -22);
  ctx.lineTo(34, -12);
  ctx.lineTo(26, -4);
  ctx.lineTo(-34, -4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9aa7b6';
  ctx.fillRect(-32, -14, 46, 5);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(-6, -15, 12, 3);
  ctx.strokeStyle = '#c9d2dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -20);
  ctx.lineTo(-24, -42);
  ctx.stroke();
  ctx.fillStyle = '#f0b35a';
  ctx.beginPath();
  ctx.arc(-24, -45, 3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 212, 232, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(14, -20);
  ctx.lineTo(22, -40);
  ctx.stroke();
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(21, -43, 3, 3);

  ctx.restore();
}
