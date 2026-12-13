// Interface over the water: top bar, the prompt with its meters, and the
// paper panel holding the catch log, the shop and the fishing spots.

import { BAITS, GEAR, SPECIES, SPOTS, clockLabel, lineLimit, phaseOfDay, todayWorth } from "./state.js";
import { drawFish } from "./render-fish.js";

const INK = "#17313d";
const PAPER = "#fff7e8";
const PAPER_DIM = "#f3e5c8";
const ACCENT = "#e86a17";
const TEAL = "#0e7490";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panelCard(ctx, x, y, w, h, fill = PAPER, alpha = 0.96) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgba(4,28,38,0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(124,74,32,0.35)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function button(ctx, game, x, y, w, h, id, label, opts = {}) {
  const enabled = opts.enabled !== false;
  ctx.fillStyle = !enabled ? "#d8cbb2" : opts.primary ? ACCENT : opts.active ? TEAL : "#ffffff";
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = opts.primary ? "#9a3412" : "rgba(23,49,61,0.35)";
  ctx.lineWidth = 1.3;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = !enabled ? "#8a7a5f" : (opts.primary || opts.active) ? "#ffffff" : INK;
  ctx.font = `700 ${opts.size || 14}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  if (enabled) game.buttons.push({ id, x, y, w, h });
}

export function drawHud(ctx, game, L) {
  drawTopBar(ctx, game, L);
  drawPrompt(ctx, game, L);
  drawPanel(ctx, game, L);
  if (game.mode === "landed" && game.lastCatch) drawCatchCard(ctx, game, L);
  if (game.mode === "summary" && game.summary) drawSummary(ctx, game, L);
}

function drawTopBar(ctx, game, L) {
  const { x, y, w } = L.scene;
  const barH = L.portrait ? 54 : 62;
  const grad = ctx.createLinearGradient(x, y, x, y + barH + 26);
  grad.addColorStop(0, "rgba(7,34,46,0.88)");
  grad.addColorStop(1, "rgba(7,34,46,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, barH + 26);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd166";
  ctx.font = `800 ${L.portrait ? 16 : 25}px Georgia, serif`;
  ctx.fillText("LANTERN TIDE", x + 14, y + 30);
  ctx.fillStyle = "rgba(255,247,232,0.88)";
  ctx.font = `600 ${L.portrait ? 11 : 14}px system-ui, sans-serif`;
  const phase = phaseOfDay(game.clockMin);
  ctx.fillText(`Day ${game.day} · ${clockLabel(game.clockMin)} ${phase} · ${SPOTS[game.spotIndex].name}`,
    x + 19, y + (L.portrait ? 50 : 54));

  // Counted catch and coins, big enough to read in a thumbnail.
  const chips = L.portrait
    ? [[`CAUGHT ${game.totalCaught}`, "#ffd166"], [`${game.coins} coins`, "#ffffff"]]
    : [
      [`CAUGHT ${game.totalCaught}`, "#ffd166"],
      [`${game.coins} coins`, "#ffffff"],
      [`${BAITS[game.baitIndex].name} ×${game.baitCount[game.baitIndex]}`, "#bfe8dd"],
    ];
  let cx = x + w - 16;
  ctx.font = `800 ${L.portrait ? 13 : 16}px system-ui, sans-serif`;
  for (const [label, color] of chips) {
    const tw = ctx.measureText(label).width + 26;
    cx -= tw;
    ctx.fillStyle = "rgba(7,34,46,0.72)";
    roundRect(ctx, cx, y + 12, tw, 34, 17);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,0.55)";
    ctx.lineWidth = 1.2;
    roundRect(ctx, cx, y + 12, tw, 34, 17);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.fillText(label, cx + tw / 2, y + 34);
    cx -= 8;
  }
}

function meter(ctx, x, y, w, h, frac, color, label, dangerAt = null) {
  ctx.fillStyle = "rgba(7,34,46,0.75)";
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  const fillW = Math.max(h, Math.min(1, frac) * w);
  ctx.fillStyle = color;
  roundRect(ctx, x, y, fillW, h, h / 2);
  ctx.fill();
  if (dangerAt !== null) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + dangerAt * w - 1, y - 3, 2.5, h + 6);
  }
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.max(11, h - 3)}px system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(label, x + 10, y + h - 4);
}

function drawPrompt(ctx, game, L) {
  const { x, y, w, h } = L.scene;
  const boxW = Math.min(w - 32, L.portrait ? w - 24 : 620);
  const boxX = x + (w - boxW) / 2;
  const boxH = game.mode === "fight" ? 92 : 64;
  const boxY = y + h - boxH - 14;
  ctx.fillStyle = "rgba(7,34,46,0.82)";
  roundRect(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.5)";
  ctx.lineWidth = 1.3;
  roundRect(ctx, boxX, boxY, boxW, boxH, 16);
  ctx.stroke();

  ctx.fillStyle = "#fff7e8";
  ctx.font = `700 ${L.portrait ? 15 : 18}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  const prompt = promptFor(game);
  ctx.fillText(prompt, x + w / 2, boxY + 30, boxW - 28);

  if (game.mode === "charge") {
    meter(ctx, boxX + 22, boxY + 40, boxW - 44, 16, game.power,
      game.power > 0.82 ? "#ef4444" : "#f59e0b", `CAST POWER ${Math.round(game.power * 100)}%`);
  } else if (game.mode === "fight" && game.fight) {
    const f = game.fight;
    const limit = lineLimit(game);
    const frac = f.tension / limit;
    meter(ctx, boxX + 22, boxY + 38, boxW - 44, 16, frac,
      frac > 0.82 ? "#ef4444" : frac > 0.6 ? "#f59e0b" : "#34d399",
      `LINE TENSION ${Math.round(f.tension)}${f.surge === "surge" ? " — SURGE! EASE OFF" : f.reeling ? " — reeling" : " — easing"}`,
      0.88);
    meter(ctx, boxX + 22, boxY + 62, boxW - 44, 14, f.stamina / f.maxStamina,
      "#38bdf8", "FISH STAMINA");
  } else if (game.mode === "bite") {
    meter(ctx, boxX + 22, boxY + 40, boxW - 44, 16, Math.max(0, game.biteWindow),
      "#ef4444", "STRIKE NOW!");
  } else {
    ctx.fillStyle = "rgba(255,247,232,0.72)";
    ctx.font = `600 ${L.portrait ? 11.5 : 13}px system-ui, sans-serif`;
    ctx.fillText("Hold Space / mouse to cast · Q bait · 1–3 spots · L log · B shop · M sound",
      x + w / 2, boxY + 52, boxW - 24);
  }
}

function promptFor(game) {
  if (game.messageT > 0 && game.message) return game.message;
  switch (game.mode) {
    case "aim": return "Hold to charge your cast. Release to throw.";
    case "charge": return "Release in the gold — far casts reach deep fish.";
    case "wait": return "Watch the bobber. Nibbles are lies; the plunge is truth.";
    case "bite": return "BITE! Press Space or click — now!";
    case "fight": return "Hold to reel. Ease off when it surges.";
    case "landed": return "Caught and counted. Press Space to fish on.";
    case "summary": return "The day is done. Sell up, then sleep.";
    default: return "";
  }
}

function drawPanel(ctx, game, L) {
  const p = L.panel;
  panelCard(ctx, p.x, p.y, p.w, p.h);
  const tabs = [["log", "Catch Log"], ["shop", "Shop"], ["spots", "Spots & Tackle"]];
  const tabW = (p.w - 28) / 3;
  tabs.forEach(([id, label], i) => {
    button(ctx, game, p.x + 14 + i * tabW, p.y + 12, tabW - 6, 36, `tab:${id}`, label,
      { active: game.tab === id, size: L.portrait ? 13 : 14 });
  });
  const body = { x: p.x + 16, y: p.y + 60, w: p.w - 32, h: p.h - 76 };
  if (game.tab === "log") drawLogTab(ctx, game, L, body);
  else if (game.tab === "shop") drawShopTab(ctx, game, L, body);
  else drawSpotsTab(ctx, game, L, body);
}

function drawLogTab(ctx, game, L, b) {
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = `800 ${L.portrait ? 17 : 20}px Georgia, serif`;
  ctx.fillText(`Today's catch — ${game.caughtToday.length} fish`, b.x, b.y + 20);
  ctx.fillStyle = ACCENT;
  ctx.font = `800 ${L.portrait ? 17 : 20}px system-ui, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(`worth ${todayWorth(game)}c`, b.x + b.w, b.y + 20);
  ctx.textAlign = "left";

  let y = b.y + 38;
  const rows = game.caughtToday.slice(L.portrait ? -3 : -7).reverse();
  if (rows.length === 0) {
    ctx.fillStyle = "#6b5844";
    ctx.font = "600 14px system-ui, sans-serif";
    ctx.fillText("Nothing yet. The lanterns are lit and the", b.x, y + 16);
    ctx.fillText("koi are rising — make the first cast count.", b.x, y + 38);
    y += 58;
  }
  for (const entry of rows) {
    const species = SPECIES.find((s) => s.id === entry.speciesId);
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, b.x, y, b.w, 40, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(23,49,61,0.16)";
    roundRect(ctx, b.x, y, b.w, 40, 10);
    ctx.stroke();
    if (species) drawFish(ctx, b.x + 34, y + 20, 52, 1, species, game.t * 4);
    ctx.fillStyle = INK;
    ctx.font = "800 14.5px system-ui, sans-serif";
    ctx.fillText(entry.name, b.x + 72, y + 18);
    ctx.fillStyle = "#6b5844";
    ctx.font = "600 12.5px system-ui, sans-serif";
    ctx.fillText(`${entry.rarity} · ${entry.kg.toFixed(1)} kg · ${clockLabel(entry.time)}`, b.x + 72, y + 34);
    ctx.fillStyle = ACCENT;
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(`${entry.value}c`, b.x + b.w - 10, y + 26);
    ctx.textAlign = "left";
    y += 47;
  }

  // Species collection: what the water still owes you.
  y += 4;
  ctx.fillStyle = INK;
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(`Species found ${Object.keys(game.counts).length}/${SPECIES.length} · best ${game.bestKg.toFixed(1)} kg`, b.x, y + 12);
  y += 22;
  if (L.portrait) y += 2;
  (L.portrait ? [] : SPECIES).forEach((species, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = b.x + col * (b.w / 4) + b.w / 8;
    const cy = y + row * (L.portrait ? 38 : 44) + 18;
    const found = (game.counts[species.id] || 0) > 0;
    ctx.fillStyle = found ? "#ffffff" : PAPER_DIM;
    roundRect(ctx, b.x + col * (b.w / 4) + 3, y + row * (L.portrait ? 38 : 44), b.w / 4 - 6, L.portrait ? 34 : 40, 9);
    ctx.fill();
    drawFish(ctx, cx, cy - 4, 44, 1, species, game.t * 3 + i, { alpha: found ? 1 : 0.28 });
    ctx.fillStyle = found ? INK : "#9a8668";
    ctx.font = "700 10.5px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(found ? `×${game.counts[species.id]}` : "?", cx, cy + 15);
    ctx.textAlign = "left";
  });
  y += L.portrait ? 6 : 96;
  const sellY = Math.min(b.y + b.h - 46, y + 6);
  button(ctx, game, b.x, sellY, b.w, 44, "sell",
    game.caughtToday.length ? `Sell today's catch for ${todayWorth(game)} coins` : "Sell today's catch",
    { primary: true, enabled: game.caughtToday.length > 0, size: 15 });
  if (!L.portrait && b.y + b.h - (sellY + 58) > 70) {
    const noteY = sellY + 60;
    ctx.fillStyle = PAPER_DIM;
    roundRect(ctx, b.x, noteY, b.w, 86, 12);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText("Tonight's water", b.x + 14, noteY + 26);
    ctx.fillStyle = "#55432f";
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillText("Koi rise at dusk by the lanterns. After dark,", b.x + 14, noteY + 48, b.w - 28);
    ctx.fillText("glow shrimp in the Deep Channel finds eels.", b.x + 14, noteY + 68, b.w - 28);
  }
}

function drawShopTab(ctx, game, L, b) {
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = `800 ${L.portrait ? 17 : 20}px Georgia, serif`;
  ctx.fillText("Harbour shop", b.x, b.y + 20);
  ctx.fillStyle = ACCENT;
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${game.coins} coins`, b.x + b.w, b.y + 20);
  ctx.textAlign = "left";
  let y = b.y + 34;
  const rowH = L.portrait ? 42 : 52;
  const rowStep = L.portrait ? 47 : 59;

  ctx.fillStyle = "#6b5844";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText("BAIT — rare fish notice better bait", b.x, y + 12);
  y += 20;
  BAITS.forEach((bait, i) => {
    ctx.fillStyle = game.baitIndex === i ? "#e0f2f1" : "#ffffff";
    roundRect(ctx, b.x, y, b.w, rowH, 11);
    ctx.fill();
    ctx.strokeStyle = game.baitIndex === i ? TEAL : "rgba(23,49,61,0.16)";
    roundRect(ctx, b.x, y, b.w, rowH, 11);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText(`${bait.name}  ×${game.baitCount[i]}${game.baitIndex === i ? "  · in use" : ""}`, b.x + 12, y + 21);
    ctx.fillStyle = "#6b5844";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(bait.desc, b.x + 12, y + 40, b.w - 120);
    button(ctx, game, b.x + b.w - 104, y + 9, 92, 34, `buy-bait:${i}`,
      `Buy 5 · ${bait.price * 5}c`, { enabled: game.coins >= bait.price * 5, size: 13 });
    y += rowStep;
  });

  y += 2;
  ctx.fillStyle = "#6b5844";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText("TACKLE — gear changes the fight", b.x, y + 12);
  y += 20;
  GEAR.forEach((gear) => {
    const level = game.gear[gear.id];
    const maxed = level >= gear.max;
    const price = maxed ? null : gear.prices[level];
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, b.x, y, b.w, rowH, 11);
    ctx.fill();
    ctx.strokeStyle = "rgba(23,49,61,0.16)";
    roundRect(ctx, b.x, y, b.w, rowH, 11);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText(`${gear.name}  ${"●".repeat(level)}${"○".repeat(gear.max - level)}`, b.x + 12, y + 21);
    ctx.fillStyle = "#6b5844";
    ctx.font = "600 12px system-ui, sans-serif";
    ctx.fillText(gear.desc, b.x + 12, y + 40, b.w - 120);
    button(ctx, game, b.x + b.w - 104, y + 9, 92, 34, `buy-gear:${gear.id}`,
      maxed ? "Best owned" : `Upgrade ${price}c`,
      { enabled: !maxed && game.coins >= price, size: 13 });
    y += rowStep;
  });

  const sellY = Math.min(b.y + b.h - 46, y + 4);
  button(ctx, game, b.x, sellY, b.w, 44, "sell",
    game.caughtToday.length ? `Sell today's ${game.caughtToday.length} fish · +${todayWorth(game)} coins` : "No catch to sell yet",
    { primary: true, enabled: game.caughtToday.length > 0, size: 15 });
}

function drawSpotsTab(ctx, game, L, b) {
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = `800 ${L.portrait ? 17 : 20}px Georgia, serif`;
  ctx.fillText("Where to fish", b.x, b.y + 20);
  let y = b.y + 34;
  SPOTS.forEach((spot, i) => {
    const active = game.spotIndex === i;
    ctx.fillStyle = active ? "#e0f2f1" : "#ffffff";
    roundRect(ctx, b.x, y, b.w, L.portrait ? 52 : 64, 12);
    ctx.fill();
    ctx.strokeStyle = active ? TEAL : "rgba(23,49,61,0.16)";
    ctx.lineWidth = active ? 2.2 : 1.2;
    roundRect(ctx, b.x, y, b.w, L.portrait ? 52 : 64, 12);
    ctx.stroke();
    ctx.fillStyle = spot.water[1];
    roundRect(ctx, b.x + 10, y + 10, 54, 44, 9);
    ctx.fill();
    ctx.fillStyle = spot.sky[1];
    roundRect(ctx, b.x + 10, y + 10, 54, 20, 9);
    ctx.fill();
    ctx.fillStyle = spot.accent;
    ctx.beginPath(); ctx.arc(b.x + 48, y + 24, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK;
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.fillText(`${i + 1}. ${spot.name}${active ? "  · here" : ""}`, b.x + 76, y + 26);
    ctx.fillStyle = "#6b5844";
    ctx.font = "600 12.5px system-ui, sans-serif";
    ctx.fillText(spot.desc, b.x + 76, y + 46, b.w - 88);
    if (!active) game.buttons.push({ id: `spot:${i}`, x: b.x, y, w: b.w, h: L.portrait ? 52 : 64 });
    y += L.portrait ? 58 : 72;
  });

  y += 2;
  ctx.fillStyle = "#6b5844";
  ctx.font = "800 12px system-ui, sans-serif";
  ctx.fillText("BAIT IN USE (Q to switch)", b.x, y + 12);
  y += 20;
  BAITS.forEach((bait, i) => {
    button(ctx, game, b.x + i * (b.w / 3), y, b.w / 3 - 6, 40, `bait:${i}`,
      `${bait.name.split(" ").pop()} ×${game.baitCount[i]}`,
      { active: game.baitIndex === i, size: 13 });
  });
  y += 54;
  ctx.fillStyle = INK;
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText("How a catch is read", b.x, y + 14);
  ctx.fillStyle = "#55432f";
  ctx.font = "600 13px system-ui, sans-serif";
  const lines = [
    "· Small bobber dips are nibbles. Striking spooks it.",
    "· The plunge and the ! are the bite. Strike then.",
    "· Hold to reel; a turning fish is about to surge.",
    "· Easing off in a surge saves the line and tires it.",
    "· Far casts, dusk and glow bait find rarer fish.",
  ];
  lines.slice(0, L.portrait ? 3 : 5)
    .forEach((line, i) => ctx.fillText(line, b.x, y + 38 + i * 21, b.w));
}

function drawCatchCard(ctx, game, L) {
  const entry = game.lastCatch;
  const species = SPECIES.find((s) => s.id === entry.speciesId);
  const w = Math.min(430, L.scene.w - 40);
  const h = 196;
  const x = L.scene.x + (L.scene.w - w) / 2;
  const y = L.scene.y + L.scene.h * 0.14;
  panelCard(ctx, x, y, w, h);
  ctx.textAlign = "center";
  ctx.fillStyle = ACCENT;
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(`CAUGHT · No. ${game.totalCaught} IN THE LOG`, x + w / 2, y + 30);
  if (species) drawFish(ctx, x + w / 2, y + 82, 190, 1, species, game.t * 6);
  ctx.fillStyle = INK;
  ctx.font = "800 30px Georgia, serif";
  ctx.fillText(entry.name, x + w / 2, y + 142);
  ctx.fillStyle = "#55432f";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText(`${entry.rarity} · ${entry.kg.toFixed(1)} kg · worth ${entry.value} coins`, x + w / 2, y + 168);
  ctx.textAlign = "left";
}

function drawSummary(ctx, game, L) {
  const s = game.summary;
  const w = Math.min(470, L.scene.w - 40);
  const h = 300;
  const x = L.scene.x + (L.scene.w - w) / 2;
  const y = L.scene.y + L.scene.h * 0.16;
  panelCard(ctx, x, y, w, h);
  ctx.textAlign = "center";
  ctx.fillStyle = ACCENT;
  ctx.font = "800 14px system-ui, sans-serif";
  ctx.fillText(`END OF DAY ${s.day}`, x + w / 2, y + 38);
  ctx.fillStyle = INK;
  ctx.font = "800 32px Georgia, serif";
  ctx.fillText("What the day was worth", x + w / 2, y + 76);
  ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillStyle = "#55432f";
  ctx.fillText(`${s.count} fish caught · ${s.worth} coins in the basket`, x + w / 2, y + 116);
  if (s.best) ctx.fillText(`Best: ${s.best.name}, ${s.best.kg.toFixed(1)} kg`, x + w / 2, y + 146);
  ctx.fillText(`Species found ${Object.keys(game.counts).length}/${SPECIES.length} · ${game.coins} coins in purse`, x + w / 2, y + 176);
  ctx.textAlign = "left";
  button(ctx, game, x + 28, y + 204, (w - 68) / 2, 48, "sell",
    s.count ? `Sell for ${s.worth}c` : "Basket empty",
    { primary: true, enabled: s.count > 0, size: 16 });
  button(ctx, game, x + 40 + (w - 68) / 2, y + 204, (w - 68) / 2, 48, "next-day",
    `Sleep → Day ${game.day + 1}`, { size: 16 });
}
