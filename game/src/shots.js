// Deterministic showcase scenes for screenshots: real game states, composed
// so each frame shows a different part of the loop at a glance.

import { recordCatch } from "./state.js";
import { spawnAmbient } from "./fishing.js";

function entry(speciesId, name, rarity, kg, value, time) {
  return { speciesId, name, rarity, kg, value, day: 1, time, spot: 0 };
}

function seedLog(game, entries) {
  game.caughtToday = [];
  game.log = [];
  game.counts = {};
  game.totalCaught = 0;
  game.bestKg = 0;
  for (const e of entries) recordCatch(game, e);
}

const DAY_LOG = [
  entry("moon-minnow", "Moon Minnow", "Common", 0.3, 4, 930),
  entry("jade-perch", "Jade Perch", "Common", 1.1, 10, 955),
  entry("ember-koi", "Ember Koi", "Uncommon", 2.4, 21, 980),
  entry("moon-minnow", "Moon Minnow", "Common", 0.4, 5, 1000),
  entry("coral-trout", "Coral Trout", "Uncommon", 1.9, 24, 1018),
  entry("jade-perch", "Jade Perch", "Common", 1.4, 12, 1036),
  entry("ember-koi", "Ember Koi", "Uncommon", 2.9, 26, 1052),
];

export function applyShot(game, name) {
  game.frozen = true;
  game.t = 12.4;
  if (name === "cover") {
    game.clockMin = 1060; // 17:40, lanterns on, koi rising
    game.coins = 86;
    game.baitIndex = 1;
    game.baitCount = [6, 4, 1];
    game.gear = { rod: 1, line: 1, reel: 1 };
    game.tab = "log";
    seedLog(game, DAY_LOG);
    game.mode = "fight";
    game.castDist = 0.62;
    game.bobber = { x: 0.6, y: 0.46, vx: 0, vy: 0, active: true, dip: 1.2 };
    game.fight = {
      speciesId: "ember-koi", kg: 3.1, dist: 0.5, depth: 0.34, tension: 68,
      stamina: 52, maxStamina: 118, surge: "warn", surgeT: 0.6, leap: 0.72,
      reeling: true, clickT: 0,
    };
    game.message = "Ember Koi on the line! Hold to reel — ease off when it surges.";
    game.messageT = 99;
  } else if (name === "bite") {
    game.clockMin = 1100;
    game.coins = 47;
    game.tab = "spots";
    seedLog(game, DAY_LOG.slice(0, 3));
    game.mode = "bite";
    game.castDist = 0.72;
    game.bobber = { x: 0.75, y: 0.46, vx: 0, vy: 0, active: true, dip: 1.6 };
    game.target = {
      speciesId: "coral-trout", x: 0.79, depth: 0.17, dir: -1,
      phase: 2.2, size: 1.25, approach: 1,
    };
    game.biteWindow = 0.8;
    game.message = "BITE! The bobber plunges — strike now!";
    game.messageT = 99;
  } else if (name === "shop") {
    game.clockMin = 630;
    game.spotIndex = 2;
    game.coins = 132;
    game.baitIndex = 1;
    game.baitCount = [7, 5, 2];
    game.gear = { rod: 1, line: 1, reel: 0 };
    game.tab = "shop";
    seedLog(game, DAY_LOG.slice(0, 5));
    game.mode = "aim";
    game.message = "Sell the morning catch, then gear up for the Deep Channel.";
    game.messageT = 99;
  } else if (name === "catch") {
    game.clockMin = 1150; // 19:10, night water
    game.coins = 64;
    game.baitIndex = 2;
    game.baitCount = [4, 2, 3];
    game.gear = { rod: 1, line: 2, reel: 1 };
    game.tab = "log";
    const eel = entry("lantern-eel", "Lantern Eel", "Rare", 3.4, 48, 1150);
    seedLog(game, [...DAY_LOG, entry("glass-catfish", "Glass Catfish", "Rare", 2.8, 36, 1120), eel]);
    game.mode = "landed";
    game.lastCatch = eel;
    game.bobber = { x: 0.34, y: 0.46, vx: 0, vy: 0, active: true, dip: 0 };
    game.message = "A Lantern Eel, counted in the log. Night is when the rare ones feed.";
    game.messageT = 99;
  } else {
    return false;
  }
  spawnAmbient(game);
  return true;
}
