// The HUD: the survey log, fuel and cargo, the objective, the target card and the landing HUD.
// The canvas paints the world; this file writes the words and the bars around it.
import { SITES } from './config.js';
import { clock, distance, nearSite, scannableSite, siteById } from './world.js';

const $ = (id) => document.getElementById(id);

export function createHud() {
  const el = {
    body: document.body,
    fuelValue: $('fuel-value'),
    fuelBar: $('fuel-bar'),
    samples: $('samples'),
    keys: $('keys'),
    objective: $('objective'),
    objectiveDetail: $('objective-detail'),
    logList: $('log-list'),
    logCount: $('log-count'),
    targetCard: $('target-card'),
    targetName: $('target-name'),
    targetKind: $('target-kind'),
    targetDistance: $('target-distance'),
    targetStatus: $('target-status'),
    prompt: $('prompt'),
    toast: $('toast'),
    win: $('win'),
    winStats: $('win-stats'),
    surfaceTitle: $('surface-title'),
    surfaceSamples: $('surface-samples'),
    surfaceBar: $('surface-bar'),
    surfaceMessage: $('surface-message'),
    surfaceClock: $('surface-clock'),
  };

  let lastLog = -1;
  let lastMessage = '';
  let lastMode = '';

  function update(world) {
    const mode = world.screen === 'surface' ? 'surface' : 'map';
    if (mode !== lastMode) {
      el.body.classList.toggle('mode-surface', mode === 'surface');
      lastMode = mode;
    }

    if (mode === 'surface') {
      const state = world.surface;
      el.surfaceTitle.textContent = state.siteName;
      el.surfaceSamples.textContent = `${state.samples} / ${state.nodes.length}`;
      el.surfaceBar.style.width = `${(state.samples / state.nodes.length) * 100}%`;
      el.surfaceMessage.textContent = state.message || 'Drive with A and D. Sample a core with Space.';
      el.surfaceClock.textContent = `SURFACE T+${String(Math.floor(state.time)).padStart(3, '0')}s`;
      return;
    }

    el.fuelValue.textContent = String(Math.round(world.fuel));
    el.fuelBar.style.width = `${(world.fuel / world.maxFuel) * 100}%`;
    el.fuelBar.classList.toggle('low', world.fuel < 22);
    el.samples.textContent = String(world.samples);
    el.keys.textContent = `${world.keys}/3`;
    el.objective.textContent = world.completed ? 'BEACON LIT' : 'RELIGHT THE PALE BEACON';
    el.objectiveDetail.textContent = world.completed
      ? 'The colony ships are answering.'
      : `Archive keys ${world.keys} of 3 · ${Object.keys(world.charted).length} of ${SITES.length} sites charted`;

    if (world.log.length !== lastLog) {
      lastLog = world.log.length;
      const lines = world.log.slice(-6);
      el.logList.innerHTML = lines
        .map((entry) => {
          const newest = entry === world.log[world.log.length - 1];
          return `<li${newest ? ' class="new"' : ''}><span class="log-time">${clock(world)}</span><span class="log-site">${entry.site}</span><p>${entry.text}</p></li>`;
        })
        .join('');
      el.logCount.textContent = `${world.log.length} ENTRIES`;
    }

    const target = world.targetId === null ? null : siteById(world.targetId);
    if (target === null) {
      el.targetCard.classList.add('hidden');
    } else {
      el.targetCard.classList.remove('hidden');
      el.targetName.textContent = target.name;
      el.targetKind.textContent = target.kind.toUpperCase();
      el.targetDistance.textContent = `${(distance(world.ship, target) / 100).toFixed(1)} AU`;
      const progress = world.scanProgress[target.id] ?? 0;
      let status = world.charted[target.id] ? 'CHARTED' : 'UNCHARTED';
      if (!world.charted[target.id] && progress > 0) status = `SCANNING ${Math.round(progress * 100)}%`;
      if (target.id === 'beacon' && !world.charted[target.id]) status = world.keys >= 3 ? 'READY TO WAKE' : 'NEEDS 3 KEYS';
      el.targetStatus.textContent = status;
      el.targetStatus.className = world.charted[target.id] ? 'status charted' : 'status';
    }

    const scanSite = scannableSite(world);
    let prompt = 'CLICK A SITE TO LAY A COURSE · F FOR AUTOPILOT';
    if (world.completed) prompt = 'THE BEACON IS LIT · PRESS ENTER TO FLY AGAIN';
    else if (nearSite(world, 'port', 160)) prompt = 'R · TRADE 5 SAMPLES FOR A FUEL CELL';
    else if (scanSite && !world.charted[scanSite.id]) {
      prompt = scanSite.id === 'beacon' && world.keys < 3
        ? `BEACON CRADLE · ${3 - world.keys} ARCHIVE ${3 - world.keys === 1 ? 'KEY' : 'KEYS'} STILL MISSING`
        : `HOLD SPACE · SCAN ${scanSite.name.toUpperCase()}`;
    } else if (SITES.some((s) => s.surface && distance(world.ship, s) - s.r < 160)) {
      prompt = 'E · SURFACE SURVEY';
    } else if (world.autopilot && target) {
      prompt = `AUTOPILOT · ${target.name.toUpperCase()} · F TO RELEASE`;
    } else if (world.fuel < 20) {
      prompt = 'LOW FUEL · R BURNS AN ARCHIVE KEY FOR THIRTY';
    }
    el.prompt.textContent = prompt;

    const message = world.time < world.messageUntil ? world.message : '';
    if (message !== lastMessage) {
      lastMessage = message;
      el.toast.textContent = message;
      el.toast.classList.toggle('show', message !== '');
    }

    const won = world.screen === 'won';
    el.win.classList.toggle('hidden', !won);
    if (won) {
      const charted = Object.keys(world.charted).length;
      el.winStats.innerHTML = [
        ['SITES CHARTED', `${charted} / ${SITES.length}`],
        ['SAMPLES STOWED', String(world.stats.samples)],
        ['DISTANCE FLOWN', `${(world.stats.distance / 100).toFixed(1)} AU`],
        ['SURVEY TIME', clock(world)],
      ]
        .map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`)
        .join('');
    }
  }

  return { update };
}
