// The dusk scene: sky, lantern pier, angler, layered water and the line itself.
// All positions are fractions of the scene rectangle, so desktop and phone
// share one composition.

import { SPOTS, phaseOfDay, speciesById } from "./state.js";
import { drawFish } from "./render-fish.js";

export const WATER_Y = 0.46;

export function scenePoint(L, x, y) {
  return { x: L.scene.x + x * L.scene.w, y: L.scene.y + y * L.scene.h };
}

export function rodTip(L, game) {
  const bend = game.mode === "fight" ? Math.min(0.05, game.fight.tension / 2200)
    : game.mode === "charge" ? game.power * 0.035 : 0.008;
  return scenePoint(L, 0.285 - bend * 0.4, 0.185 + bend);
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function drawScene(ctx, game, L) {
  const spot = SPOTS[game.spotIndex];
  const phase = phaseOfDay(game.clockMin);
  const { x, y, w, h } = L.scene;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  drawSky(ctx, game, L, spot, phase);
  drawFarShore(ctx, game, L, spot);
  drawWater(ctx, game, L, spot, phase);
  drawUnderwaterPlants(ctx, game, L);
  drawAmbientFish(ctx, game, L);
  drawTargetFish(ctx, game, L);
  drawPierAndAngler(ctx, game, L, spot);
  drawLineAndBobber(ctx, game, L);
  drawRipplesAndDrops(ctx, game, L);
  drawAimGuide(ctx, game, L);
  ctx.restore();
}

function drawSky(ctx, game, L, spot, phase) {
  const { x, y, w, h } = L.scene;
  const night = phase === "night";
  const skyStops = {
    dawn: ["#4a6b9a", "#e8a37c", "#ffe3b3"],
    day: ["#3d7ca8", "#8fc3d9", "#e8f0d8"],
    dusk: spot.sky,
    night: ["#14264a", "#2c3a63", "#6b4a63"],
  }[phase];
  ctx.fillStyle = gradient(ctx, x, y, x, y + h * WATER_Y, [
    [0, skyStops[0]],
    [0.62, skyStops[1]],
    [1, skyStops[2]],
  ]);
  ctx.fillRect(x, y, w, h * WATER_Y + 2);

  // Sun low over the water by day, moon once the lanterns take over.
  const orb = scenePoint(L, 0.74, night ? 0.13 : phase === "day" ? 0.15 : phase === "dawn" ? 0.34 : 0.3);
  const orbR = h * (night ? 0.045 : 0.062);
  const glow = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, orbR * 4.2);
  glow.addColorStop(0, night ? "rgba(220,232,255,0.5)" : "rgba(255,190,90,0.75)");
  glow.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(orb.x - orbR * 4.2, orb.y - orbR * 4.2, orbR * 8.4, orbR * 8.4);
  ctx.fillStyle = night ? "#e8efff" : "#ffd98a";
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orbR, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.fillStyle = "rgba(20,38,74,0.85)";
    ctx.beginPath(); ctx.arc(orb.x + orbR * 0.45, orb.y - orbR * 0.25, orbR * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 42; i += 1) {
      const sx = x + ((i * 197) % 100) / 100 * w;
      const sy = y + ((i * 89) % 34) / 100 * h;
      ctx.fillRect(sx, sy, 1.8, 1.8);
    }
  }

  // Slow clouds, lit from underneath.
  ctx.fillStyle = night ? "rgba(40,52,92,0.75)" : "rgba(255,214,178,0.55)";
  for (let i = 0; i < 5; i += 1) {
    const cx = x + (((i * 0.23 + game.t * 0.0022) % 1.15) - 0.07) * w;
    const cy = y + h * (0.07 + (i % 3) * 0.055);
    const cw = w * (0.13 + (i % 2) * 0.05);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, h * 0.022, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.4, cy - h * 0.018, cw * 0.55, h * 0.02, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFarShore(ctx, game, L, spot) {
  const { x, y, w, h } = L.scene;
  const base = y + h * WATER_Y;
  ctx.fillStyle = "rgba(24,52,72,0.72)";
  ctx.beginPath();
  ctx.moveTo(x, base);
  const peaks = [0.3, 0.16, 0.24, 0.12, 0.2, 0.15, 0.26, 0.18];
  peaks.forEach((p, i) => ctx.lineTo(x + (i / (peaks.length - 1)) * w, base - h * p * 0.62));
  ctx.lineTo(x + w, base);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(14,44,54,0.9)";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.52, base);
  ctx.quadraticCurveTo(x + w * 0.72, base - h * 0.085, x + w, base - h * 0.03);
  ctx.lineTo(x + w, base);
  ctx.closePath(); ctx.fill();
  // Pine silhouettes and one small lighthouse on the far point.
  ctx.fillStyle = "#0d2f3a";
  for (let i = 0; i < 16; i += 1) {
    const tx = x + w * (0.55 + i * 0.028);
    const th = h * (0.045 + ((i * 37) % 10) / 10 * 0.035);
    ctx.beginPath();
    ctx.moveTo(tx, base - th);
    ctx.lineTo(tx - h * 0.016, base);
    ctx.lineTo(tx + h * 0.016, base);
    ctx.closePath(); ctx.fill();
  }
  const lh = scenePoint(L, 0.925, WATER_Y);
  ctx.fillStyle = "#f3e9d2";
  ctx.fillRect(lh.x - h * 0.014, lh.y - h * 0.13, h * 0.028, h * 0.13);
  ctx.fillStyle = "#c2410c";
  ctx.fillRect(lh.x - h * 0.014, lh.y - h * 0.1, h * 0.028, h * 0.022);
  ctx.fillRect(lh.x - h * 0.017, lh.y - h * 0.145, h * 0.034, h * 0.018);
  const beam = ctx.createRadialGradient(lh.x, lh.y - h * 0.136, 1, lh.x, lh.y - h * 0.136, h * 0.09);
  beam.addColorStop(0, "rgba(255,220,130,0.95)");
  beam.addColorStop(1, "rgba(255,220,130,0)");
  ctx.fillStyle = beam;
  ctx.fillRect(lh.x - h * 0.09, lh.y - h * 0.23, h * 0.18, h * 0.18);
}

function drawWater(ctx, game, L, spot, phase) {
  const { x, y, w, h } = L.scene;
  const top = y + h * WATER_Y;
  ctx.fillStyle = gradient(ctx, x, top, x, y + h, [
    [0, spot.water[0]], [0.35, spot.water[1]], [1, spot.water[2]],
  ]);
  ctx.fillRect(x, top, w, h * (1 - WATER_Y));

  // Sun / moon glitter path.
  ctx.fillStyle = phase === "night" ? "rgba(200,220,255,0.35)" : "rgba(255,196,100,0.5)";
  for (let i = 0; i < 26; i += 1) {
    const row = i / 26;
    const gx = x + w * 0.74 + Math.sin(game.t * 1.4 + i * 2.1) * w * 0.012 * (1 + row * 2);
    const gw = w * (0.012 + row * 0.05) * (0.6 + ((i * 31) % 10) / 14);
    ctx.globalAlpha = 0.5 - row * 0.32;
    ctx.fillRect(gx - gw / 2, top + row * h * 0.3, gw, Math.max(1.4, h * 0.004));
  }
  ctx.globalAlpha = 1;

  // Light shafts under the surface.
  ctx.fillStyle = "rgba(190,240,230,0.07)";
  for (let i = 0; i < 4; i += 1) {
    const sx = x + w * (0.42 + i * 0.15) + Math.sin(game.t * 0.4 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(sx, top);
    ctx.lineTo(sx + w * 0.045, top);
    ctx.lineTo(sx + w * 0.1, y + h);
    ctx.lineTo(sx - w * 0.02, y + h);
    ctx.closePath(); ctx.fill();
  }

  // Surface wave line, two passes for depth.
  for (const [amp, alpha, speed] of [[0.006, 0.85, 1.6], [0.004, 0.4, -1.1]]) {
    ctx.strokeStyle = `rgba(230,250,246,${alpha})`;
    ctx.lineWidth = Math.max(1.4, h * 0.0035);
    ctx.beginPath();
    for (let i = 0; i <= 60; i += 1) {
      const px = x + (i / 60) * w;
      const py = top + Math.sin(i * 0.55 + game.t * speed) * h * amp;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Foam flecks drifting right.
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let i = 0; i < 18; i += 1) {
    const fx = x + (((i * 0.173 + game.t * 0.008) % 1) * w);
    const fy = top + h * (0.02 + ((i * 41) % 10) / 10 * 0.16);
    ctx.fillRect(fx, fy, w * 0.012, 1.6);
  }
}

function drawUnderwaterPlants(ctx, game, L) {
  const { x, y, w, h } = L.scene;
  const marsh = game.spotIndex === 1;
  const count = marsh ? 26 : 14;
  for (let i = 0; i < count; i += 1) {
    const px = x + w * (0.3 + ((i * 67) % 68) / 100);
    const tall = h * (0.14 + ((i * 29) % 10) / 10 * (marsh ? 0.3 : 0.18));
    const sway = Math.sin(game.t * 0.9 + i * 1.7) * w * 0.006;
    ctx.strokeStyle = i % 3 ? "rgba(46,160,110,0.55)" : "rgba(24,110,84,0.65)";
    ctx.lineWidth = Math.max(2, h * 0.006);
    ctx.beginPath();
    ctx.moveTo(px, y + h);
    ctx.quadraticCurveTo(px + sway, y + h - tall * 0.6, px + sway * 2.2, y + h - tall);
    ctx.stroke();
    if (marsh && i % 4 === 0) {
      ctx.fillStyle = "rgba(120,84,40,0.9)";
      ctx.beginPath();
      ctx.ellipse(px + sway * 2.2, y + h - tall, h * 0.008, h * 0.03, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rocks and rising bubbles on the bed.
  ctx.fillStyle = "rgba(10,42,54,0.85)";
  for (let i = 0; i < 7; i += 1) {
    const rx = x + w * (0.34 + i * 0.1);
    ctx.beginPath();
    ctx.ellipse(rx, y + h * 0.995, w * (0.035 + (i % 3) * 0.012), h * 0.035, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(220,250,255,0.5)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i += 1) {
    const bx = x + w * (0.36 + ((i * 53) % 58) / 100);
    const by = y + h - ((game.t * (14 + (i % 4) * 5) + i * 47) % (h * 0.42));
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + (i % 3), 0, Math.PI * 2); ctx.stroke();
  }
}

function fishY(L, depth) {
  return L.scene.y + L.scene.h * (WATER_Y + depth * (1 - WATER_Y) * 0.82);
}

function drawAmbientFish(ctx, game, L) {
  for (const fish of game.ambient) {
    const species = speciesById(fish.speciesId);
    const p = scenePoint(L, fish.x, 0);
    const len = L.scene.h * 0.085 * fish.size;
    drawFish(ctx, p.x, fishY(L, fish.depth) + Math.sin(fish.phase * 0.7) * 4,
      len, fish.dir, species, fish.phase, { alpha: 0.88 });
  }
}

function drawTargetFish(ctx, game, L) {
  const h = L.scene.h;
  if ((game.mode === "wait" || game.mode === "bite") && game.target) {
    const t = game.target;
    const species = speciesById(t.speciesId);
    const p = scenePoint(L, t.x, 0);
    drawFish(ctx, p.x, fishY(L, t.depth), h * 0.13 * t.size, -1, species, t.phase, { shadow: true });
  }
  if (game.mode === "fight" && game.fight) {
    const f = game.fight;
    const species = speciesById(f.speciesId);
    const fx = 0.3 + f.dist * 0.62;
    const leapLift = f.leap > 0 ? Math.sin(Math.min(1, f.leap) * Math.PI) * 0.16 : 0;
    const p = scenePoint(L, fx, 0);
    const fy = fishY(L, Math.min(0.85, f.depth)) - leapLift * h;
    const angle = f.leap > 0 ? -0.5 + (1 - f.leap) * 0.9 : Math.sin(game.t * 6) * 0.08;
    drawFish(ctx, p.x, fy, h * (0.17 + Math.min(0.09, f.kg * 0.012)), -1, species,
      game.t * 11, { angle, shadow: leapLift === 0 });
    if (f.surge === "warn") {
      ctx.fillStyle = "#ffd166";
      ctx.font = `800 ${Math.round(h * 0.045)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("!", p.x, fy - h * 0.11);
    }
  }
  if (game.mode === "landed" && game.lastCatch) {
    const species = speciesById(game.lastCatch.speciesId);
    const sway = Math.sin(game.t * 2.2) * 0.06;
    const p = scenePoint(L, 0.335 + sway * 0.2, 0.335);
    drawFish(ctx, p.x, p.y, h * 0.24, 1, species, game.t * 7, { angle: 0.55 + sway });
    ctx.fillStyle = "rgba(220,250,255,0.8)";
    for (let i = 0; i < 6; i += 1) {
      const dy = ((game.t * 60 + i * 23) % 54);
      ctx.beginPath();
      ctx.arc(p.x - h * 0.05 + i * h * 0.02, p.y + h * 0.06 + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPierAndAngler(ctx, game, L, spot) {
  const { x, y, w, h } = L.scene;
  const deckY = y + h * (WATER_Y - 0.035);
  // Posts going into the water, with lantern reflections.
  ctx.fillStyle = "#4a3220";
  for (const px of [0.045, 0.14, 0.235]) {
    ctx.fillRect(x + w * px, deckY, w * 0.016, h * 0.34);
    ctx.fillStyle = "rgba(245,158,11,0.28)";
    ctx.fillRect(x + w * px - 2, y + h * WATER_Y, w * 0.016 + 4, h * 0.16);
    ctx.fillStyle = "#4a3220";
  }
  // Deck planks.
  ctx.fillStyle = "#6b4a2c";
  ctx.fillRect(x, deckY - h * 0.018, w * 0.3, h * 0.02);
  ctx.fillStyle = "#7d5836";
  for (let i = 0; i < 9; i += 1) ctx.fillRect(x + i * w * 0.034, deckY - h * 0.018, w * 0.03, h * 0.007);
  ctx.fillStyle = "#54391f";
  ctx.fillRect(x, deckY + h * 0.002, w * 0.3, h * 0.012);
  // Crate, bucket and coiled rope: the day's working clutter.
  ctx.fillStyle = "#8a6238";
  ctx.fillRect(x + w * 0.035, deckY - h * 0.075, w * 0.045, h * 0.057);
  ctx.strokeStyle = "#5f4125"; ctx.lineWidth = 2;
  ctx.strokeRect(x + w * 0.035, deckY - h * 0.075, w * 0.045, h * 0.057);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.035, deckY - h * 0.075); ctx.lineTo(x + w * 0.08, deckY - h * 0.018);
  ctx.moveTo(x + w * 0.08, deckY - h * 0.075); ctx.lineTo(x + w * 0.035, deckY - h * 0.018);
  ctx.stroke();
  ctx.fillStyle = "#33586b";
  ctx.beginPath();
  ctx.moveTo(x + w * 0.095, deckY - h * 0.055);
  ctx.lineTo(x + w * 0.125, deckY - h * 0.055);
  ctx.lineTo(x + w * 0.12, deckY - h * 0.018);
  ctx.lineTo(x + w * 0.1, deckY - h * 0.018);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = Math.max(2, h * 0.005);
  ctx.beginPath(); ctx.ellipse(x + w * 0.255, deckY - h * 0.012, w * 0.02, h * 0.01, 0, 0, Math.PI * 2); ctx.stroke();

  drawLanternString(ctx, game, L, spot);
  drawAngler(ctx, game, L);
}

function drawLanternString(ctx, game, L, spot) {
  const { x, y, w, h } = L.scene;
  const postTop = y + h * 0.16;
  ctx.fillStyle = "#3d2a18";
  ctx.fillRect(x + w * 0.028, postTop, w * 0.01, h * (WATER_Y - 0.19));
  ctx.fillRect(x + w * 0.272, postTop + h * 0.02, w * 0.01, h * (WATER_Y - 0.21));
  ctx.strokeStyle = "rgba(20,30,40,0.8)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.033, postTop);
  ctx.quadraticCurveTo(x + w * 0.155, postTop + h * 0.075, x + w * 0.277, postTop + h * 0.02);
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const t = 0.12 + i * 0.19;
    const lx = x + w * (0.033 + t * 0.244);
    const ly = postTop + Math.sin(t * Math.PI) * h * 0.052 + h * 0.012;
    const flicker = 0.88 + Math.sin(game.t * 7 + i * 2.4) * 0.12;
    const glow = ctx.createRadialGradient(lx, ly + h * 0.02, 1, lx, ly + h * 0.02, h * 0.075);
    glow.addColorStop(0, `rgba(255,186,80,${0.75 * flicker})`);
    glow.addColorStop(1, "rgba(255,186,80,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(lx - h * 0.075, ly - h * 0.055, h * 0.15, h * 0.15);
    ctx.fillStyle = spot.accent;
    ctx.beginPath();
    ctx.ellipse(lx, ly + h * 0.02, h * 0.016, h * 0.023, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7c2d12";
    ctx.fillRect(lx - h * 0.012, ly - h * 0.006, h * 0.024, h * 0.007);
    ctx.fillRect(lx - h * 0.012, ly + h * 0.04, h * 0.024, h * 0.007);
  }
}

function drawAngler(ctx, game, L) {
  const { x, y, w, h } = L.scene;
  const deckY = y + h * (WATER_Y - 0.053);
  const ax = x + w * 0.185;
  const lean = game.mode === "fight" ? -0.06 : game.mode === "charge" ? -game.power * 0.12 : 0.02;
  ctx.save();
  ctx.translate(ax, deckY);
  ctx.rotate(lean);
  const u = h / 720;
  // Legs and boots.
  ctx.strokeStyle = "#22384a";
  ctx.lineWidth = 13 * u; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -62 * u); ctx.lineTo(-16 * u, -4 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2 * u, -62 * u); ctx.lineTo(20 * u, -4 * u); ctx.stroke();
  ctx.fillStyle = "#17242f";
  ctx.fillRect(-28 * u, -9 * u, 24 * u, 9 * u);
  ctx.fillRect(12 * u, -9 * u, 24 * u, 9 * u);
  // Orange coat, the one warm figure against the dusk.
  ctx.fillStyle = "#e86a17";
  ctx.beginPath();
  ctx.moveTo(-20 * u, -128 * u);
  ctx.quadraticCurveTo(16 * u, -138 * u, 24 * u, -112 * u);
  ctx.lineTo(18 * u, -56 * u);
  ctx.quadraticCurveTo(-2 * u, -46 * u, -18 * u, -56 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c2410c";
  ctx.fillRect(-19 * u, -84 * u, 40 * u, 7 * u);
  // Head, hat and scarf.
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.arc(4 * u, -146 * u, 17 * u, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.beginPath(); ctx.ellipse(4 * u, -158 * u, 30 * u, 8 * u, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4 * u, -160 * u, 17 * u, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0e7490";
  ctx.fillRect(-12 * u, -132 * u, 32 * u, 10 * u);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = "#d95f10";
  ctx.lineWidth = 11 * u;
  ctx.beginPath(); ctx.moveTo(12 * u, -118 * u); ctx.quadraticCurveTo(38 * u, -104 * u, 52 * u, -88 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8 * u, -106 * u); ctx.quadraticCurveTo(30 * u, -88 * u, 42 * u, -74 * u); ctx.stroke();
  ctx.fillStyle = "#e8b08a";
  ctx.beginPath(); ctx.arc(53 * u, -87 * u, 7 * u, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The rod, bending under charge or a fighting fish.
  const grip = scenePoint(L, 0.218, WATER_Y - 0.175);
  const tip = rodTip(L, game);
  const mid = { x: (grip.x + tip.x) / 2 + w * 0.012, y: (grip.y + tip.y) / 2 - h * 0.03 };
  ctx.strokeStyle = "#3f2a16";
  ctx.lineWidth = Math.max(2.4, h * 0.005);
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(grip.x - w * 0.02, grip.y + h * 0.03);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,160,0.75)";
  ctx.lineWidth = 1.2;
  for (const t of [0.45, 0.68, 0.88]) {
    const gx = (1 - t) * (1 - t) * grip.x + 2 * (1 - t) * t * mid.x + t * t * tip.x;
    const gy = (1 - t) * (1 - t) * grip.y + 2 * (1 - t) * t * mid.y + t * t * tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 3, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel spool.
  ctx.fillStyle = "#94a3b8";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + h * 0.022, Math.max(5, h * 0.011), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#334155";
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + h * 0.022, Math.max(2, h * 0.005), 0, Math.PI * 2); ctx.fill();
}

function lineEndPoint(game, L) {
  const h = L.scene.h;
  if (game.mode === "fight" && game.fight) {
    const f = game.fight;
    const leapLift = f.leap > 0 ? Math.sin(Math.min(1, f.leap) * Math.PI) * 0.16 : 0;
    const p = scenePoint(L, 0.3 + f.dist * 0.62 - 0.045, 0);
    return { x: p.x, y: fishY(L, Math.min(0.85, f.depth)) - leapLift * h };
  }
  if (game.mode === "landed" && game.lastCatch) {
    const p = scenePoint(L, 0.335, 0.3);
    return p;
  }
  if (game.bobber.active) {
    const dip = game.bobber.dip * h * 0.016;
    return scenePoint(L, game.bobber.x, game.bobber.y + dip / h);
  }
  return null;
}

function drawLineAndBobber(ctx, game, L) {
  const tip = rodTip(L, game);
  const end = lineEndPoint(game, L);
  if (!end) return;
  const taut = game.mode === "fight";
  const sag = taut ? L.scene.h * 0.012 : L.scene.h * 0.07;
  const danger = taut && game.fight.tension > 82;
  ctx.strokeStyle = danger ? "rgba(255,120,90,0.95)" : "rgba(255,248,230,0.92)";
  ctx.lineWidth = danger ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag * 0.4, end.x, end.y);
  ctx.stroke();

  if (game.mode === "wait" || game.mode === "bite" || game.mode === "cast") {
    const r = Math.max(6, L.scene.h * 0.013);
    ctx.save();
    ctx.translate(end.x, end.y);
    ctx.rotate(Math.sin(game.t * 3) * 0.18);
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
    ctx.strokeStyle = "#7f1d1d"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r * 1.9); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.arc(0, -r * 2, r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (game.mode === "bite") {
      ctx.fillStyle = "#ffd166";
      ctx.strokeStyle = "#7c2d12";
      ctx.font = `900 ${Math.round(L.scene.h * 0.075)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeText("!", end.x + r * 2.4, end.y - r * 2.2);
      ctx.fillText("!", end.x + r * 2.4, end.y - r * 2.2);
    }
  }
}

function drawRipplesAndDrops(ctx, game, L) {
  for (const r of game.ripples) {
    const p = scenePoint(L, r.x, r.y);
    ctx.strokeStyle = `rgba(235,252,248,${Math.max(0, r.a)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r.r * L.scene.w, r.r * L.scene.w * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(225,248,255,0.9)";
  for (const p of game.particles) {
    const pos = scenePoint(L, p.x, p.y);
    ctx.beginPath(); ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
}

function drawAimGuide(ctx, game, L) {
  if (game.mode !== "aim" && game.mode !== "charge") return;
  const targetX = 0.3 + (0.22 + (game.mode === "charge" ? game.power * 0.55 : game.aim * 0.5)) * 0.62;
  const p = scenePoint(L, targetX, WATER_Y);
  ctx.strokeStyle = "rgba(255,209,102,0.9)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, L.scene.w * 0.028, L.scene.h * 0.014, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (game.mode === "charge") {
    const tip = rodTip(L, game);
    ctx.strokeStyle = "rgba(255,209,102,0.55)";
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + p.x) / 2, tip.y - L.scene.h * 0.16, p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
