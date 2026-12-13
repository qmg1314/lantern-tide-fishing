// The fishing loop: charge, cast, read the nibbles, hook, then a tension fight
// where holding reels in and easing off during a surge keeps the line whole.

import { BAITS, SPECIES, phaseOfDay, recordCatch, speciesById } from "./state.js";
import { sfx } from "./audio.js";

export function say(game, text, seconds = 4) {
  game.message = text;
  game.messageT = seconds;
}

export function spawnAmbient(game) {
  const phase = phaseOfDay(game.clockMin);
  const pool = SPECIES.filter((s) => s.spots.includes(game.spotIndex));
  game.ambient = [];
  for (let i = 0; i < 11; i += 1) {
    const species = pool[Math.floor(game.rng() * pool.length)];
    const depth = species.depth[0] + game.rng() * (species.depth[1] - species.depth[0]);
    game.ambient.push({
      speciesId: species.id,
      x: 0.3 + game.rng() * 0.66,
      depth,
      dir: game.rng() > 0.5 ? 1 : -1,
      speed: 0.012 + game.rng() * 0.03,
      phase: game.rng() * Math.PI * 2,
      size: 0.55 + game.rng() * 0.8,
      shy: phase === "night" && species.id === "moon-minnow",
    });
  }
}

function pickTargetSpecies(game) {
  const phase = phaseOfDay(game.clockMin);
  const bait = BAITS[game.baitIndex];
  const castDepth = 0.25 + game.castDist * 0.75;
  const weighted = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(game.spotIndex)) continue;
    let w = 10 - s.value / 14;
    if (s.times.includes(phase)) w *= 2.4; else w *= 0.35;
    const midDepth = (s.depth[0] + s.depth[1]) / 2;
    w *= Math.max(0.15, 1.25 - Math.abs(midDepth - castDepth) * 1.7);
    if (s.rarity === "Rare" || s.rarity === "Legendary") w *= 0.35 + bait.rare;
    if (s.rarity === "Legendary" && game.baitIndex < 2) w *= 0.25;
    weighted.push({ s, w: Math.max(0.02, w) });
  }
  let roll = game.rng() * weighted.reduce((sum, e) => sum + e.w, 0);
  for (const e of weighted) {
    roll -= e.w;
    if (roll <= 0) return e.s;
  }
  return weighted[weighted.length - 1].s;
}

export function startCharge(game) {
  if (game.mode !== "aim") return;
  if (game.baitCount[game.baitIndex] <= 0) {
    say(game, `No ${BAITS[game.baitIndex].name} left — buy bait in the Shop, or press Q to switch.`, 5);
    sfx.deny(game);
    return;
  }
  game.mode = "charge";
  game.power = 0;
  game.powerDir = 1;
}

export function releaseCast(game) {
  if (game.mode !== "charge") return;
  const reach = 0.34 + game.gear.rod * 0.07;
  game.castDist = Math.min(1, 0.22 + game.power * reach + (game.aim - 0.5) * 0.12);
  game.baitCount[game.baitIndex] -= 1;
  game.casts += 1;
  game.clockMin = Math.min(1215, game.clockMin + 18);
  game.bobber = { x: 0.24, y: 0.3, vx: 0.55 + game.castDist * 0.75, vy: -1.05, active: true, dip: 0 };
  game.mode = "cast";
  say(game, game.castDist > 0.78 ? "Far cast — deep water. Watch the bobber." : "Cast away. Small dips are nibbles; strike on the big one.", 4);
  sfx.cast(game);
}

function landBobber(game) {
  game.bobber.x = 0.3 + game.castDist * 0.62;
  game.bobber.y = 0.46;
  game.mode = "wait";
  const species = pickTargetSpecies(game);
  game.target = {
    speciesId: species.id,
    x: Math.min(0.97, game.bobber.x + 0.16),
    depth: Math.min(0.92, species.depth[0] + game.rng() * 0.25),
    dir: -1,
    phase: game.rng() * 6,
    size: 0.9 + game.rng() * 0.7,
    approach: 0,
  };
  const bait = BAITS[game.baitIndex];
  game.waitT = (2.6 + game.rng() * 3.6) / bait.bite;
  game.nibbleT = 0.9 + game.rng();
  game.nibbles = 0;
  splash(game, game.bobber.x, 0.46, 14);
  sfx.splash(game);
}

export function splash(game, x, y, count = 10) {
  game.ripples.push({ x, y, r: 0.01, a: 0.8 });
  for (let i = 0; i < count; i += 1) {
    game.particles.push({
      x, y, vx: (game.rng() - 0.5) * 0.22, vy: -0.12 - game.rng() * 0.3,
      life: 0.55 + game.rng() * 0.4, size: 1.5 + game.rng() * 2.6, kind: "drop",
    });
  }
}

export function pressAction(game) {
  if (game.mode === "aim") startCharge(game);
  else if (game.mode === "wait") {
    // Striking at a nibble spooks the fish: the read matters.
    game.escaped += 1;
    game.target = null;
    game.bobber.active = false;
    game.mode = "aim";
    say(game, "Too soon — that was only a nibble. Wait for the bobber to plunge.", 4.5);
    sfx.escape(game);
    spawnAmbient(game);
  } else if (game.mode === "bite") hookFish(game);
  else if (game.mode === "landed") finishLanding(game);
  else if (game.mode === "summary") startNextDay(game);
}

export function releaseAction(game) {
  if (game.mode === "charge") releaseCast(game);
}

function hookFish(game) {
  const species = speciesById(game.target.speciesId);
  const kg = species.minKg + Math.pow(game.rng(), 1.6) * (species.maxKg - species.minKg);
  game.fight = {
    speciesId: species.id,
    kg,
    dist: Math.max(0.5, game.castDist),
    depth: game.target.depth,
    tension: 42,
    stamina: 55 + species.fight * 55 + kg * 4,
    maxStamina: 55 + species.fight * 55 + kg * 4,
    surge: "calm", // calm | warn | surge
    surgeT: 2.2 + game.rng() * 2,
    leap: 0,
    reeling: false,
    clickT: 0,
  };
  game.mode = "fight";
  say(game, `Hooked! Hold to reel. When it surges, let go or the line will sing — then snap.`, 5);
  splash(game, game.bobber.x, 0.46, 18);
  sfx.hook(game);
}

function landFish(game) {
  const f = game.fight;
  const species = speciesById(f.speciesId);
  const value = Math.max(1, Math.round(species.value * (0.55 + f.kg / species.maxKg)));
  const entry = {
    speciesId: species.id, name: species.name, rarity: species.rarity,
    kg: Math.round(f.kg * 10) / 10, value, day: game.day,
    time: game.clockMin, spot: game.spotIndex,
  };
  recordCatch(game, entry);
  game.lastCatch = entry;
  game.fight = null;
  game.target = null;
  game.mode = "landed";
  game.clockMin = Math.min(1215, game.clockMin + 12);
  splash(game, 0.3, 0.46, 22);
  sfx.catch(game);
}

function finishLanding(game) {
  game.lastCatch = null;
  game.bobber.active = false;
  if (game.clockMin >= 1200) {
    game.summary = {
      day: game.day,
      count: game.caughtToday.length,
      worth: game.caughtToday.reduce((s, c) => s + c.value, 0),
      best: game.caughtToday.reduce((b, c) => (c.kg > (b?.kg || 0) ? c : b), null),
    };
    game.mode = "summary";
    say(game, "The lanterns dim. That is the day — sell the catch and sleep.", 6);
  } else {
    game.mode = "aim";
    say(game, "In the log. Cast again, or open the Shop to sell and upgrade.", 4);
    spawnAmbient(game);
  }
}

export function startNextDay(game) {
  game.day += 1;
  game.clockMin = 390;
  game.caughtToday = [];
  game.soldToday = 0;
  game.summary = null;
  game.mode = "aim";
  say(game, `Day ${game.day}. Dawn on the water — bass feed early in the Deep Channel.`, 5);
  spawnAmbient(game);
}

function loseFish(game, reason) {
  if (reason === "snap") {
    game.snapped += 1;
    say(game, "Snap! The line gave way. Ease off during a surge — or buy braided line.", 5);
    sfx.snap(game);
  } else {
    game.escaped += 1;
    say(game, "It shook the hook and is gone. The next bite will be kinder.", 4.5);
    sfx.escape(game);
  }
  game.fight = null;
  game.target = null;
  game.bobber.active = false;
  game.mode = "aim";
  spawnAmbient(game);
}

export function updateFishing(game, dt, input) {
  if (game.messageT > 0) game.messageT -= dt;

  for (const fish of game.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 3;
    if (fish.x < 0.27) { fish.x = 0.27; fish.dir = 1; }
    if (fish.x > 0.98) { fish.x = 0.98; fish.dir = -1; }
  }
  game.particles = game.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.85 * dt;
    return p.life > 0;
  });
  game.ripples = game.ripples.filter((r) => {
    r.r += dt * 0.09; r.a -= dt * 0.75;
    return r.a > 0;
  });

  if (game.mode === "charge") {
    game.power += game.powerDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  }

  if (game.mode === "cast") {
    const b = game.bobber;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 2.1 * dt;
    if (b.y >= 0.46 && b.vy > 0) landBobber(game);
  }

  if (game.mode === "wait" && game.target) {
    const t = game.target;
    t.approach = Math.min(1, t.approach + dt * 0.22);
    t.x += ((game.bobber.x + 0.035) - t.x) * dt * 0.7;
    t.depth += (0.16 - t.depth) * dt * 0.35;
    t.phase += dt * 4;
    game.bobber.dip = Math.max(0, game.bobber.dip - dt * 3);
    game.nibbleT -= dt;
    game.waitT -= dt;
    if (game.nibbleT <= 0 && game.waitT > 0.4) {
      game.nibbles += 1;
      game.bobber.dip = 0.55;
      game.nibbleT = 0.8 + game.rng() * 1.1;
      game.ripples.push({ x: game.bobber.x, y: 0.46, r: 0.008, a: 0.55 });
      say(game, game.nibbles === 1 ? "A nibble… not yet." : "It is tasting the bait. Hold your nerve.", 2.2);
      sfx.nibble(game);
    }
    if (game.waitT <= 0) {
      game.mode = "bite";
      const species = speciesById(t.speciesId);
      game.biteWindow = Math.max(0.55, 1.05 - species.fight * 0.18);
      game.bobber.dip = 1.6;
      splash(game, game.bobber.x, 0.46, 12);
      say(game, "BITE! Press Space or click — now!", 2);
      sfx.bite(game);
    }
  }

  if (game.mode === "bite") {
    game.biteWindow -= dt;
    game.bobber.dip = 1.6;
    if (game.target) game.target.phase += dt * 9;
    if (game.biteWindow <= 0) loseFish(game, "escape");
  }

  if (game.mode === "fight" && game.fight) updateFight(game, dt, input);
}

function updateFight(game, dt, input) {
  const f = game.fight;
  const species = speciesById(f.speciesId);
  const limit = 100 + game.gear.line * 18;
  f.reeling = Boolean(input.held);
  f.surgeT -= dt;
  if (f.surge === "calm" && f.surgeT <= 0) {
    f.surge = "warn"; f.surgeT = 0.75;
    say(game, "It is turning — surge coming. Ease off!", 2.4);
  } else if (f.surge === "warn" && f.surgeT <= 0) {
    f.surge = "surge"; f.surgeT = 0.9 + species.fight * 0.25;
    f.leap = 1;
    splash(game, 0.3 + f.dist * 0.62, 0.46, 16);
    sfx.surge(game);
  } else if (f.surge === "surge" && f.surgeT <= 0) {
    f.surge = "calm"; f.surgeT = 2.4 + game.rng() * 2.2;
  }
  f.leap = Math.max(0, f.leap - dt * 1.4);

  const reelSpeed = 0.085 + game.gear.reel * 0.022;
  if (f.reeling) {
    f.dist -= reelSpeed * dt * (f.surge === "surge" ? 0.25 : 1);
    f.tension += dt * (13 + species.fight * 9 + (f.surge === "surge" ? 46 : 0));
    const inZone = f.tension > 30 && f.tension < limit * 0.88;
    f.stamina -= dt * (inZone ? 13 + game.gear.reel * 3 : 6);
    f.clickT -= dt;
    if (f.clickT <= 0) { f.clickT = 0.14; sfx.reelClick(game); }
  } else {
    f.tension -= dt * 34;
    f.dist += dt * (f.surge === "surge" ? 0.075 : 0.012);
    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 2.2);
  }
  f.tension = Math.max(4, f.tension);
  f.dist = Math.min(1.02, f.dist);
  game.bobber.x = 0.3 + f.dist * 0.62;
  game.bobber.dip = 1.2;

  if (f.tension >= limit) { loseFish(game, "snap"); return; }
  if (f.dist <= 0.07 || f.stamina <= 0) landFish(game);
}
