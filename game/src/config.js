// Every tuning number and colour for Sunpatch Garden, in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Seconds of real play in one in-game day. */
export const DAY_SECONDS = 2.5;
/** Days in one season. */
export const DAYS_PER_SEASON = 10;
/** Seasons in one year; the year ends after the last day of Winter. */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
/** Growth speed per season, in order. */
export const SEASON_GROWTH = [1.2, 1.3, 0.9, 0.5];

/** Sky and ground colours per season. */
export const SEASON_COLORS = [
  { sky: '#aee3a0', skyTop: '#7ec8e3', ground: '#7fae62' },
  { sky: '#ffe9a8', skyTop: '#6fc3e8', ground: '#8fae4e' },
  { sky: '#f7c98a', skyTop: '#8fb8d8', ground: '#a8793f' },
  { sky: '#dfe9f2', skyTop: '#9db8cc', ground: '#8a97a3' },
];

/** Weather rolled at each dawn: name, chance weight, colour. */
export const WEATHER = [
  { name: 'Sunny', weight: 60 },
  { name: 'Cloudy', weight: 25 },
  { name: 'Rainy', weight: 15 },
];

/** The garden: 6 columns by 3 rows of beds. */
export const GRID = { cols: 6, rows: 3, x: 90, y: 118, w: 178, h: 128, gapX: 14, gapY: 16 };

/** Crops: name, seed cost, seconds to ripen (at growth 1.0), sale value, colour. */
export const CROPS = [
  { name: 'Tomato', cost: 5, grow: 6, value: 12, ripe: '#e5484d', leaf: '#3f9e4d' },
  { name: 'Carrot', cost: 4, grow: 5, value: 10, ripe: '#f07f13', leaf: '#4caf50' },
  { name: 'Pumpkin', cost: 10, grow: 11, value: 26, ripe: '#ff8c1a', leaf: '#2f7d32' },
  { name: 'Sunflower', cost: 8, grow: 8, value: 20, ripe: '#ffc93c', leaf: '#3d8b40' },
];

/** Growth stages: 0 seed, 1 sprout, 2 bush, 3 ripe. */
export const STAGES = 4;

export const GARDENER = {
  radius: 22,
  speed: 460,
  /** Seconds between two actions once the gardener is in place. */
  actionCooldown: 0.28,
  /** How close the gardener must be to a bed to work it. */
  reach: 100,
  /** Spray range against pests, in pixels. */
  sprayRange: 110,
  sprayDamage: 5,
};

export const ENERGY = { max: 20, plant: 1, water: 1, harvest: 1, spray: 1 };

/** Watering can upgrades: name, cost, beds watered per use (1, a row, all). */
export const CAN_UPGRADES = [
  { name: 'Tin Can', cost: 0, beds: 1 },
  { name: 'Brass Can', cost: 40, beds: 6 },
  { name: 'Golden Can', cost: 90, beds: 18 },
];

export const FERTILIZER = { cost: 15, boost: 2 };

/** Pests: the Grub King boss and its minions. */
export const PEST = {
  kingHp: 30,
  grubHp: 5,
  kingSpeed: 26,
  grubSpeed: 55,
  /** Seconds a pest needs on a bed to eat the crop there. */
  eatSeconds: 3,
  kingBonus: 50,
};

/** Starting coins and the free seeds Mira begins with. */
export const START = { coins: 30, seeds: [4, 4, 2, 2] };

export const PALETTE = {
  hud: '#1e4d2b',
  hudDark: '#14361e',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  text: '#f4f1e6',
  darkText: '#2b2118',
  muted: '#b9c4a8',
  soil: '#6b4226',
  soilDry: '#8a5a33',
  soilWet: '#4a2c17',
  coin: '#ffd94d',
  energy: '#ff8a65',
  title: '#fff3c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunpatch-garden.best';
