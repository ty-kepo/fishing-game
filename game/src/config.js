// Lantern Tide — tuning tables: species, upgrades, palette, layout.
export const VIEW = { w: 1280, h: 480, panelX: 1006, waterY: 208, pierDeckY: 204 };
export const DAY_SECONDS = 180;
export const MARKET_ORDER = 320; // coins the night-market stall must earn

// depth: preferred band [top,bottom] in canvas y. fight: pull strength.
// value: base coins per kg. hue drives the hand-drawn body colours.
export const SPECIES = [
  { id: 'sardine', name: 'Silver Sardine', depth: [226, 292], kg: [0.2, 0.7], value: 9,  fight: 0.55, hue: 205, len: 34, rare: 0 },
  { id: 'mackerel', name: 'Striped Mackerel', depth: [240, 330], kg: [0.6, 1.8], value: 13, fight: 0.8, hue: 168, len: 46, rare: 0 },
  { id: 'snapper', name: 'Ember Snapper', depth: [300, 392], kg: [1.2, 3.4], value: 19, fight: 1.05, hue: 12, len: 56, rare: 1 },
  { id: 'grouper', name: 'Reef Grouper', depth: [352, 446], kg: [2.5, 6.5], value: 24, fight: 1.3, hue: 96, len: 68, rare: 1 },
  { id: 'tuna', name: 'Moonfin Tuna', depth: [262, 372], kg: [3.0, 8.0], value: 31, fight: 1.55, hue: 232, len: 80, rare: 2 },
  { id: 'koi', name: 'Golden Lantern Koi', depth: [330, 440], kg: [1.0, 2.6], value: 95, fight: 1.2, hue: 44, len: 60, rare: 3 },
];

export const UPGRADES = [
  { id: 'bait', key: '1', name: 'Glow Bait', cost: [40, 90, 170], blurb: 'Fish notice the lure sooner' },
  { id: 'line', key: '2', name: 'Braided Line', cost: [50, 110, 200], blurb: 'Tension rises slower' },
  { id: 'lantern', key: '3', name: 'Bright Lantern', cost: [45, 100, 180], blurb: 'Rare fish visit more often' },
];

export const PALETTE = {
  ink: '#12303e', paper: '#fff6e3', gold: '#f6b73c', coral: '#ff7a59',
  teal: '#0e7c86', deep: '#083b57', foam: '#dff6f2', panel: '#0b2e3f',
};

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export function gradeFor(coins, catches) {
  if (coins >= MARKET_ORDER * 1.6) return 'S';
  if (coins >= MARKET_ORDER * 1.25) return 'A';
  if (coins >= MARKET_ORDER) return 'B';
  if (coins >= MARKET_ORDER * 0.6 || catches >= 8) return 'C';
  return 'D';
}
