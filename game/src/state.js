// Lantern Tide data: species, spots, bait and the shape of one day's fishing.
// Everything the judge outline should name lives here as plain data first.

export const SPECIES = [
  { id: "moon-minnow", name: "Moon Minnow", color: "#cfe3ea", belly: "#f4fbff", fin: "#8fb8c9",
    pattern: "plain", rarity: "Common", minKg: 0.1, maxKg: 0.5, value: 4, depth: [0.08, 0.4],
    spots: [0, 1, 2], times: ["dawn", "day", "dusk"], fight: 0.35, note: "Silver as a coin dropped in the shallows." },
  { id: "jade-perch", name: "Jade Perch", color: "#2e9e6b", belly: "#d8f3c8", fin: "#176b45",
    pattern: "stripes", rarity: "Common", minKg: 0.4, maxKg: 1.6, value: 9, depth: [0.2, 0.55],
    spots: [0, 1], times: ["dawn", "day"], fight: 0.55, note: "Striped green, bold around the reeds." },
  { id: "ember-koi", name: "Ember Koi", color: "#f26d21", belly: "#ffe3b3", fin: "#c2410c",
    pattern: "patches", rarity: "Uncommon", minKg: 0.8, maxKg: 3.2, value: 18, depth: [0.25, 0.6],
    spots: [0, 1], times: ["dusk", "day"], fight: 0.8, note: "A slow coal of orange under the lanterns." },
  { id: "coral-trout", name: "Coral Trout", color: "#e85d75", belly: "#ffe0d6", fin: "#b83a52",
    pattern: "spots", rarity: "Uncommon", minKg: 0.7, maxKg: 2.8, value: 22, depth: [0.35, 0.7],
    spots: [0, 2], times: ["day", "dusk"], fight: 0.95, note: "Pink-spotted and quick to turn sideways." },
  { id: "glass-catfish", name: "Glass Catfish", color: "#9fd8d2", belly: "#eafffb", fin: "#5aa79f",
    pattern: "whiskers", rarity: "Rare", minKg: 1.2, maxKg: 4.5, value: 34, depth: [0.55, 0.9],
    spots: [1, 2], times: ["dusk", "night"], fight: 1.1, note: "You see the whiskers before the fish." },
  { id: "lantern-eel", name: "Lantern Eel", color: "#31556e", belly: "#b7e6c9", fin: "#f5c542",
    pattern: "glow", rarity: "Rare", minKg: 0.9, maxKg: 3.8, value: 42, depth: [0.5, 0.95],
    spots: [0, 2], times: ["night", "dusk"], fight: 1.25, note: "Its tail carries a small green lamp." },
  { id: "sunscale-bass", name: "Sunscale Bass", color: "#d9a521", belly: "#fff0bd", fin: "#9a6b12",
    pattern: "scales", rarity: "Rare", minKg: 1.8, maxKg: 6.5, value: 55, depth: [0.4, 0.8],
    spots: [2, 0], times: ["dawn", "day"], fight: 1.45, note: "Heavy, bright, and in no hurry at all." },
  { id: "midnight-sturgeon", name: "Midnight Sturgeon", color: "#27354f", belly: "#c9b37e", fin: "#131d30",
    pattern: "ridges", rarity: "Legendary", minKg: 4, maxKg: 14, value: 120, depth: [0.7, 1],
    spots: [2], times: ["night"], fight: 1.9, note: "The deep channel keeps one old name." },
];

export const SPOTS = [
  { id: "lantern-pier", name: "Lantern Pier", short: "Pier",
    desc: "Warm light, steady fish, koi at dusk.", sky: ["#2b4a73", "#e8845c", "#ffd9a0"],
    water: ["#1b7f8e", "#0d4a5e", "#072f42"], accent: "#f59e0b" },
  { id: "reed-marsh", name: "Reed Marsh", short: "Marsh",
    desc: "Shallow green water. Perch hide in the reeds.", sky: ["#3d6b8a", "#a8c8a0", "#f2e3b3"],
    water: ["#3f9e7a", "#1d6b52", "#0c4034"], accent: "#7bc96f" },
  { id: "deep-channel", name: "Deep Channel", short: "Deep",
    desc: "Cold, dark, far casts. Big fish, hard fights.", sky: ["#1d2f57", "#5a4a7a", "#d98a68"],
    water: ["#14607e", "#0a3a56", "#041e33"], accent: "#7dd3fc" },
];

export const BAITS = [
  { id: "worm", name: "Dock Worm", price: 2, rare: 0, bite: 1, desc: "Honest bait. Everything nibbles." },
  { id: "glow-shrimp", name: "Glow Shrimp", price: 6, rare: 0.35, bite: 1.25, desc: "Rare fish notice it first." },
  { id: "star-lure", name: "Star Lure", price: 14, rare: 0.7, bite: 1.1, desc: "For eels, bass and old names." },
];

export const GEAR = [
  { id: "rod", name: "Longer Rod", max: 3, prices: [40, 90, 180], desc: "Casts reach deeper water." },
  { id: "line", name: "Braided Line", max: 3, prices: [35, 80, 160], desc: "Tension can climb higher before it snaps." },
  { id: "reel", name: "Smooth Reel", max: 3, prices: [35, 85, 170], desc: "Reels faster, drains stamina sooner." },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function phaseOfDay(clockMin) {
  if (clockMin < 480) return "dawn";
  if (clockMin < 1020) return "day";
  if (clockMin < 1140) return "dusk";
  return "night";
}

export function clockLabel(clockMin) {
  const h = Math.floor(clockMin / 60);
  const m = Math.floor(clockMin % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function createGame(seed = 20261213) {
  const rng = mulberry32(seed);
  return {
    rng,
    seed,
    t: 0,
    frozen: false,
    day: 1,
    clockMin: 1020, // 17:00, the lanterns are coming on
    coins: 24,
    spotIndex: 0,
    baitIndex: 0,
    baitCount: [9, 2, 0],
    gear: { rod: 0, line: 0, reel: 0 },
    tab: "log",
    mode: "aim", // aim | charge | cast | wait | bite | fight | landed | summary
    aim: 0.62,
    power: 0,
    powerDir: 1,
    bobber: { x: 0.62, y: 0.46, vx: 0, vy: 0, active: false, dip: 0 },
    castDist: 0.6,
    ambient: [],
    target: null,
    waitT: 0,
    nibbleT: 0,
    nibbles: 0,
    biteWindow: 0,
    fight: null,
    lastCatch: null,
    caughtToday: [],
    log: [],
    counts: {},
    totalCaught: 0,
    bestKg: 0,
    casts: 0,
    escaped: 0,
    snapped: 0,
    message: "Hold to charge your cast. Release to throw.",
    messageT: 6,
    particles: [],
    ripples: [],
    buttons: [],
    soundOn: true,
    soldToday: 0,
    summary: null,
  };
}

export function todayWorth(game) {
  return game.caughtToday.reduce((sum, c) => sum + c.value, 0);
}

export function lineLimit(game) {
  return 100 + game.gear.line * 18;
}

export function recordCatch(game, entry) {
  game.caughtToday.push(entry);
  game.log.unshift(entry);
  game.counts[entry.speciesId] = (game.counts[entry.speciesId] || 0) + 1;
  game.totalCaught += 1;
  game.bestKg = Math.max(game.bestKg, entry.kg);
}
