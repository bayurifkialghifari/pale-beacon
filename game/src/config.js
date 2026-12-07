// Every tuning number, site and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the screen.

export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 3800, height: 2200 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 13,
  accel: 165,
  retro: 120,
  turnRate: 2.6,
  maxSpeed: 245,
  drag: 0.55,
  scanRange: 150,
  scanSeconds: 2.4,
  fuelBurn: 1.05,
  autopilotBurn: 0.72,
  autopilotStop: 135,
};

export const START = {
  fuel: 78,
  maxFuel: 100,
  samples: 6,
  keys: 0,
};

export const PALETTE = {
  space: '#04060d',
  spaceDeep: '#02030a',
  ink: '#e9eef6',
  muted: '#8b9bb0',
  dim: '#5d6d82',
  line: 'rgba(150, 178, 208, 0.16)',
  lineStrong: 'rgba(170, 198, 226, 0.34)',
  amber: '#f0b35a',
  amberSoft: 'rgba(240, 179, 90, 0.16)',
  cyan: '#7fd4e8',
  cyanSoft: 'rgba(127, 212, 232, 0.16)',
  green: '#8fd6a4',
  danger: '#e07a6a',
  panel: 'rgba(6, 11, 21, 0.78)',
  panelSolid: '#070c15',
};

export const FONTS = {
  display: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  body: '"Segoe UI", system-ui, -apple-system, sans-serif',
  mono: '"Cascadia Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

// The Kestrel Deep: fourteen places worth reaching. kind drives the drawing, yield the reward
// a completed scan pays, and log the line the survey log keeps. surface sites can be landed on.
export const SITES = [
  {
    id: 'port', name: 'Port Meridian', kind: 'station', x: 420, y: 1120, r: 52,
    hue: 32, yield: {}, log: 'Port Meridian: the last dry dock before the deep. Traders take five samples for a fuel cell.',
    trade: true,
  },
  {
    id: 'vesper', name: 'Vesper', kind: 'planet', x: 760, y: 720, r: 84, ring: true,
    hue: 196, yield: { samples: 4 }, log: 'Vesper: a ringed world with shallow seas under a violet sky. The first survey stake goes in at the terminator.',
    surface: true, terrain: 'dust', accent: '#8fc7d8',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'rock', x: 560, y: 1520, r: 44,
    hue: 18, yield: { fuel: 24 }, log: 'Cinder: a cinder of a world, but its ice seams crack into burnable vapour. Fuel taken aboard.',
  },
  {
    id: 'halcyon', name: 'Halcyon', kind: 'planet', x: 1220, y: 1340, r: 70,
    hue: 168, yield: { keys: 1, samples: 2 }, log: 'Halcyon: a drowned archive world. A seed vault still hums beneath the shelf. Archive key recovered.',
    surface: true, terrain: 'ice', accent: '#9fe0d4',
  },
  {
    id: 'loom', name: 'The Loom', kind: 'derelict', x: 1950, y: 560, r: 38,
    hue: 42, yield: { keys: 1, samples: 3 }, log: 'The Loom: a generation ship split along its spine. Its loom still weaves a thin gold thread. Archive key recovered.',
  },
  {
    id: 'orrery', name: 'Orrery', kind: 'gas', x: 1900, y: 1500, r: 108, ring: true,
    hue: 30, yield: { fuel: 26 }, log: 'Orrery: a banded giant with a moon ladder. Skimming the upper cloud deck fills the tanks.',
  },
  {
    id: 'salt', name: 'Salt', kind: 'moon', x: 1030, y: 880, r: 40,
    hue: 210, yield: { samples: 6 }, log: 'Salt: a bright moon of cracked brine. Six clean cores, and a horizon that curves like a blade.',
  },
  {
    id: 'ember', name: 'Ember Reach', kind: 'planet', x: 2250, y: 980, r: 74,
    hue: 12, yield: { keys: 1, samples: 3 }, log: 'Ember Reach: rust deserts and a dead volcano. A survey cairn holds the third archive key.',
    surface: true, terrain: 'rust', accent: '#e3a07a',
  },
  {
    id: 'kite', name: 'Kite', kind: 'comet', x: 2150, y: 1950, r: 32,
    hue: 186, yield: { fuel: 22 }, log: 'Kite: a comet on a long ellipse. Its tail is thin but sweet. Fuel taken aboard.',
  },
  {
    id: 'tallow', name: 'Tallow', kind: 'moon', x: 2600, y: 520, r: 44,
    hue: 48, yield: { samples: 5 }, log: 'Tallow: a butter-coloured moon with a static halo. Five cores, humming faintly.',
  },
  {
    id: 'vault', name: 'The Vault', kind: 'anomaly', x: 2700, y: 1250, r: 48,
    hue: 280, yield: { keys: 1 }, log: 'The Vault: a black sphere that bends the starlight around it. Something inside answers the scan with a key.',
  },
  {
    id: 'driftglass', name: 'Driftglass', kind: 'planet', x: 2920, y: 1780, r: 66, ring: true,
    hue: 188, yield: { fuel: 25, samples: 2 }, log: 'Driftglass: a frozen world under a ring of shattered ice. The rings catch the engine light like a chandelier.',
    surface: true, terrain: 'ice', accent: '#b9e6ef',
  },
  {
    id: 'hush', name: 'The Hush', kind: 'anomaly', x: 3200, y: 1180, r: 52,
    hue: 258, yield: { keys: 1 }, log: 'The Hush: a region where the radio goes quiet. A key is pressed into the silence, warm to the touch.',
  },
  {
    id: 'beacon', name: 'The Pale Beacon', kind: 'beacon', x: 3520, y: 760, r: 62,
    hue: 46, yield: {}, log: 'The Pale Beacon: the far lighthouse of the Kestrel Deep. Its cradle waits for three archive keys.',
  },
];

export const SURFACE = {
  width: 1900,
  roverAccel: 260,
  roverMax: 230,
  roverDrag: 1.7,
  sampleRange: 58,
  nodeCount: 3,
};
