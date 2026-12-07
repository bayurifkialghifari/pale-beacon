// Drawing only: the starfield, the Kestrel Deep, its sites, the ship and the scan effects. The
// 1280x720 logical frame is scaled to the window and letterboxed. The surface painter lives in
// surface.js; this file hands it the frame when the game is on a planet.
import { FIELD, FONTS, PALETTE, SITES } from './config.js';
import { createRandom } from './random.js';
import { drawSurface } from './surface.js';
import { siteById } from './world.js';

const TAU = Math.PI * 2;

function starLayer(seed, count) {
  const random = createRandom(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      z: 0.02 + random() * 0.16,
      size: random() < 0.08 ? 2 : 1,
      alpha: 0.25 + random() * 0.65,
      warm: random() < 0.18,
    });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  const starsFar = starLayer(0x51a7, 260);
  const starsNear = starLayer(0x9c31, 90);
  const routes = [];
  for (let i = 0; i < SITES.length; i += 1) {
    for (let j = i + 1; j < SITES.length; j += 1) {
      const a = SITES[i];
      const b = SITES[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 760) routes.push([a, b]);
    }
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    view.dpr = dpr;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.offsetX = (width - FIELD.width * view.scale) / 2;
    view.offsetY = (height - FIELD.height * view.scale) / 2;
  }

  function base() {
    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, view.dpr * view.offsetX, view.dpr * view.offsetY);
  }

  function screenToWorld(clientX, clientY) {
    const x = (clientX - view.offsetX) / view.scale;
    const y = (clientY - view.offsetY) / view.scale;
    const zoom = currentCamera.zoom ?? 0.9;
    return {
      x: (x - FIELD.width / 2) / zoom + currentCamera.x,
      y: (y - FIELD.height / 2) / zoom + currentCamera.y,
    };
  }

  let currentCamera = { x: 0, y: 0 };

  function drawStars(world) {
    const camera = world.camera;
    for (const layer of [starsFar, starsNear]) {
      for (let i = 0; i < layer.length; i += 1) {
        const s = layer[i];
        let x = s.x - camera.x * s.z * 0.6;
        let y = s.y - camera.y * s.z * 0.6;
        x = ((x % FIELD.width) + FIELD.width) % FIELD.width;
        y = ((y % FIELD.height) + FIELD.height) % FIELD.height;
        ctx.fillStyle = s.warm ? `rgba(240, 214, 178, ${s.alpha})` : `rgba(206, 226, 246, ${s.alpha})`;
        ctx.fillRect(x, y, s.size, s.size);
      }
    }
  }

  function drawNebula() {
    const clouds = [
      { x: 780, y: 700, r: 760, c: 'rgba(58, 118, 132, 0.16)' },
      { x: 2100, y: 1350, r: 980, c: 'rgba(74, 82, 142, 0.15)' },
      { x: 3300, y: 760, r: 820, c: 'rgba(132, 96, 58, 0.12)' },
      { x: 2500, y: 300, r: 620, c: 'rgba(48, 92, 112, 0.10)' },
    ];
    for (const cloud of clouds) {
      const g = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
      g.addColorStop(0, cloud.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cloud.x, cloud.y, cloud.r, 0, TAU);
      ctx.fill();
    }
  }

  function drawRoutes() {
    ctx.setLineDash([3, 9]);
    ctx.lineWidth = 1;
    for (const [a, b] of routes) {
      const known = currentWorld.charted[a.id] || currentWorld.charted[b.id];
      ctx.strokeStyle = known ? 'rgba(130, 166, 198, 0.13)' : 'rgba(130, 166, 198, 0.05)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  let currentWorld = null;

  function label(site, charted, y) {
    ctx.textAlign = 'center';
    ctx.font = `italic ${charted ? 17 : 12}px ${FONTS.display}`;
    ctx.fillStyle = charted ? 'rgba(233, 238, 246, 0.92)' : 'rgba(139, 155, 176, 0.55)';
    ctx.fillText(charted ? site.name : 'uncharted', site.x, y);
    if (charted) {
      ctx.font = `10px ${FONTS.mono}`;
      ctx.fillStyle = 'rgba(139, 155, 176, 0.78)';
      ctx.fillText(site.kind.toUpperCase(), site.x, y + 14);
    }
  }

  function drawPlanetBody(site, charted) {
    const r = site.r;
    const light = ctx.createRadialGradient(site.x - r * 0.42, site.y - r * 0.48, r * 0.06, site.x, site.y, r);
    const hue = site.hue;
    light.addColorStop(0, `hsl(${hue}, 48%, 82%)`);
    light.addColorStop(0.38, `hsl(${hue}, 42%, 58%)`);
    light.addColorStop(0.78, `hsl(${hue + 8}, 34%, 26%)`);
    light.addColorStop(1, `hsl(${hue + 12}, 30%, 12%)`);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(site.x, site.y, r, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(site.x, site.y, r, 0, TAU);
    ctx.clip();
    if (site.kind === 'gas') {
      for (let i = -3; i <= 3; i += 1) {
        ctx.strokeStyle = `hsla(${hue + i * 4}, 38%, ${i % 2 === 0 ? 58 : 40}%, 0.30)`;
        ctx.lineWidth = r * 0.11;
        ctx.beginPath();
        ctx.ellipse(site.x, site.y + i * r * 0.19, r * 1.1, r * 0.1, 0, 0, Math.PI);
        ctx.stroke();
      }
    } else {
      const random = createRandom(site.x * 31 + site.y);
      for (let i = 0; i < 9; i += 1) {
        const cx = site.x + (random() - 0.5) * r * 1.5;
        const cy = site.y + (random() - 0.5) * r * 1.4;
        const rr = r * (0.04 + random() * 0.11);
        ctx.fillStyle = random() < 0.5 ? 'rgba(0, 0, 0, 0.13)' : 'rgba(255, 255, 255, 0.10)';
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, TAU);
        ctx.fill();
      }
    }
    const shade = ctx.createRadialGradient(site.x - r * 0.5, site.y - r * 0.55, r * 0.2, site.x + r * 0.3, site.y + r * 0.4, r * 1.25);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(0.62, 'rgba(0,0,0,0.08)');
    shade.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = shade;
    ctx.fillRect(site.x - r, site.y - r, r * 2, r * 2);
    ctx.restore();

    ctx.strokeStyle = `hsla(${hue}, 60%, 78%, 0.28)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, r + 1, 0, TAU);
    ctx.stroke();

    if (site.ring) {
      ctx.save();
      ctx.translate(site.x, site.y);
      ctx.rotate(-0.30);
      ctx.scale(1, 0.30);
      ctx.strokeStyle = `hsla(${hue}, 36%, 76%, 0.44)`;
      ctx.lineWidth = r * 0.15;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.52, Math.PI, TAU);
      ctx.stroke();
      ctx.strokeStyle = `hsla(${hue}, 44%, 84%, 0.72)`;
      ctx.lineWidth = r * 0.045;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    if (!charted) {
      ctx.fillStyle = 'rgba(4, 6, 13, 0.06)';
      ctx.beginPath();
      ctx.arc(site.x, site.y, r, 0, TAU);
      ctx.fill();
    }
  }

  function drawStation(site) {
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(-0.2);
    ctx.strokeStyle = 'rgba(198, 214, 230, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 12, 0, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 6, 0, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 12);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.amber;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawDerelict(site, time) {
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(0.5);
    ctx.fillStyle = 'rgba(152, 166, 182, 0.75)';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(17, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(-17, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 104, 120, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(30, 0);
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 179, 90, ${0.4 + Math.sin(time * 2.4) * 0.35})`;
    ctx.beginPath();
    ctx.arc(0, -34, 2.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawAnomaly(site, time) {
    ctx.save();
    ctx.translate(site.x, site.y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, site.r * 1.6);
    glow.addColorStop(0, `hsla(${site.hue}, 70%, 70%, 0.35)`);
    glow.addColorStop(1, `hsla(${site.hue}, 70%, 60%, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, site.r * 1.6, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `hsla(${site.hue}, 62%, 76%, 0.6)`;
    for (let i = 0; i < 3; i += 1) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.r * (0.5 + i * 0.22), site.r * (0.2 + i * 0.08), time * 0.3 + i, 0, Math.PI * 1.6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(3, 5, 11, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, site.r * 0.34, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawComet(site) {
    const tail = ctx.createLinearGradient(site.x, site.y, site.x + 190, site.y - 80);
    tail.addColorStop(0, 'rgba(170, 226, 238, 0.38)');
    tail.addColorStop(1, 'rgba(170, 226, 238, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(site.x - 6, site.y - 8);
    ctx.lineTo(site.x + 210, site.y - 92);
    ctx.lineTo(site.x + 196, site.y - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d6eef2';
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.r * 0.5, 0, TAU);
    ctx.fill();
  }

  function drawBeacon(site, charted, completed, time) {
    const pulse = 0.55 + Math.sin(time * 1.6) * 0.2;
    if (completed) {
      const beam = ctx.createLinearGradient(site.x, site.y, site.x, site.y - 620);
      beam.addColorStop(0, 'rgba(240, 205, 140, 0.55)');
      beam.addColorStop(1, 'rgba(240, 205, 140, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(site.x - 12, site.y);
      ctx.lineTo(site.x - 46, site.y - 620);
      ctx.lineTo(site.x + 46, site.y - 620);
      ctx.lineTo(site.x + 12, site.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.strokeStyle = charted ? 'rgba(240, 205, 140, 0.9)' : 'rgba(170, 186, 202, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -96);
    ctx.stroke();
    for (let i = 0; i < 3; i += 1) {
      const y = -40 - i * 20;
      ctx.strokeStyle = i < currentWorld.keys || completed ? '#f0b35a' : 'rgba(140, 156, 174, 0.4)';
      ctx.beginPath();
      ctx.arc(0, y, 7, 0, TAU);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(240, 205, 140, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, -102, 5, 0, TAU);
    ctx.fill();
    const glow = ctx.createRadialGradient(0, -102, 0, 0, -102, 52);
    glow.addColorStop(0, `rgba(240, 205, 140, ${completed ? 0.5 : 0.25})`);
    glow.addColorStop(1, 'rgba(240, 205, 140, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -102, 52, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawSite(site, world) {
    const charted = Boolean(world.charted[site.id]);
    if (!charted) {
      ctx.strokeStyle = 'rgba(139, 155, 176, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 5]);
      ctx.beginPath();
      ctx.arc(site.x, site.y, site.r + 8, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (site.kind === 'station') drawStation(site);
    else if (site.kind === 'derelict') drawDerelict(site, world.time);
    else if (site.kind === 'anomaly') drawAnomaly(site, world.time);
    else if (site.kind === 'comet') drawComet(site);
    else if (site.kind === 'beacon') drawBeacon(site, charted, world.completed, world.time);
    else drawPlanetBody(site, charted);

    label(site, charted, site.y + site.r + 26);
    if (site.surface && charted) {
      ctx.font = `9px ${FONTS.mono}`;
      ctx.fillStyle = 'rgba(127, 212, 232, 0.8)';
      ctx.textAlign = 'center';
      ctx.fillText('SURFACE', site.x, site.y + site.r + 40);
    }
  }

  function drawScan(site, world) {
    const progress = world.scanProgress[site.id] ?? 0;
    if (progress <= 0) return;
    const radius = site.r + 18;
    ctx.strokeStyle = 'rgba(127, 212, 232, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, radius, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(127, 212, 232, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(site.x, site.y, radius + 10 + Math.sin(world.time * 4) * 3, 0, TAU);
    ctx.stroke();
  }

  function drawShip(world) {
    const ship = world.ship;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 8) {
      ctx.strokeStyle = 'rgba(127, 212, 232, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(ship.x - (ship.vx / speed) * Math.min(60, speed * 0.3), ship.y - (ship.vy / speed) * Math.min(60, speed * 0.3));
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrust > 0) {
      const flicker = 12 + Math.sin(world.time * 40) * 5 + Math.random() * 4;
      const flame = ctx.createLinearGradient(-10, 0, -10 - flicker, 0);
      flame.addColorStop(0, 'rgba(190, 240, 255, 0.95)');
      flame.addColorStop(0.4, 'rgba(110, 200, 230, 0.6)');
      flame.addColorStop(1, 'rgba(80, 160, 200, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-9, -5);
      ctx.lineTo(-10 - flicker, 0);
      ctx.lineTo(-9, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e6edf5';
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-9, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8fb6c8';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -3);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(1, -1.5, 4, 3);
    ctx.strokeStyle = 'rgba(127, 212, 232, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawTarget(world) {
    if (world.targetId === null) return;
    const target = siteById(world.targetId);
    if (target === null) return;
    const ship = world.ship;
    ctx.strokeStyle = 'rgba(240, 179, 90, 0.38)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(240, 179, 90, 0.7)';
    const bracket = target.r + 14;
    const arm = 10;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(target.x + sx * bracket, target.y + sy * (bracket - arm));
        ctx.lineTo(target.x + sx * bracket, target.y + sy * bracket);
        ctx.lineTo(target.x + sx * (bracket - arm), target.y + sy * bracket);
        ctx.stroke();
      }
    }
  }

  function drawOffscreen(world) {
    if (world.targetId === null) return;
    const target = siteById(world.targetId);
    if (target === null) return;
    const camera = world.camera;
    const zoom = camera.zoom ?? 0.9;
    const sx = (target.x - camera.x) * zoom + FIELD.width / 2;
    const sy = (target.y - camera.y) * zoom + FIELD.height / 2;
    if (sx > 40 && sx < FIELD.width - 40 && sy > 40 && sy < FIELD.height - 40) return;
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    const angle = Math.atan2(sy - cy, sx - cx);
    const x = cx + Math.cos(angle) * 330;
    const y = cy + Math.sin(angle) * 240;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(240, 179, 90, 0.85)';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(240, 179, 90, 0.8)';
    ctx.font = `10px ${FONTS.mono}`;
    ctx.textAlign = 'center';
    ctx.fillText(target.name.toUpperCase(), x, y + 20);
  }

  function drawWorld(world) {
    currentWorld = world;
    currentCamera = world.camera;
    base();
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawStars(world);

    ctx.save();
    ctx.translate(FIELD.width / 2, FIELD.height / 2);
    ctx.scale(world.camera.zoom ?? 0.9, world.camera.zoom ?? 0.9);
    ctx.translate(-world.camera.x, -world.camera.y);
    drawNebula();
    drawRoutes();
    for (let i = 0; i < SITES.length; i += 1) drawSite(SITES[i], world);
    if (world.scanSiteId !== null) {
      const scanSite = siteById(world.scanSiteId);
      if (scanSite) drawScan(scanSite, world);
    }
    drawTarget(world);
    drawShip(world);
    ctx.restore();

    drawOffscreen(world);

    const vignette = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 300, FIELD.width / 2, FIELD.height / 2, 820);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function draw(world) {
    if (world.screen === 'surface') {
      base();
      drawSurface(ctx, world);
      return;
    }
    drawWorld(world);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, screenToWorld };
}
