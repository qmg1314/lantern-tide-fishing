// Lantern Tide boot: canvas sizing, layout, input and the frame loop.
// Keyboard and mouse both drive the same press / hold / release actions.

import { BAITS, GEAR, SPOTS, createGame, todayWorth } from "./state.js";
import { pressAction, releaseAction, say, spawnAmbient, startNextDay, updateFishing } from "./fishing.js";
import { drawScene } from "./render-scene.js";
import { drawHud } from "./render-hud.js";
import { applyShot } from "./shots.js";
import { sfx, unlockAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261213;
const game = createGame(seed);
spawnAmbient(game);
const shot = params.get("shot");
if (shot) applyShot(game, shot);

const input = { held: false };
let layout = computeLayout();
let lastTime = performance.now();

function computeLayout() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const portrait = w < 900 || h > w * 1.05;
  if (portrait) {
    const panelH = Math.min(380, Math.max(250, h * 0.42));
    return {
      w, h, portrait,
      scene: { x: 0, y: 0, w, h: h - panelH },
      panel: { x: 8, y: h - panelH + 6, w: w - 16, h: panelH - 14 },
    };
  }
  const panelW = Math.min(372, Math.max(320, w * 0.29));
  return {
    w, h, portrait,
    scene: { x: 0, y: 0, w: w - panelW, h },
    panel: { x: w - panelW + 10, y: 12, w: panelW - 22, h: h - 24 },
  };
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layout = computeLayout();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!game.frozen) {
    game.t += dt;
    updateFishing(game, dt, input);
  }
  ctx.clearRect(0, 0, layout.w, layout.h);
  const bg = ctx.createLinearGradient(0, 0, 0, layout.h);
  bg.addColorStop(0, "#17485a");
  bg.addColorStop(1, "#082630");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, layout.w, layout.h);
  game.buttons = [];
  drawScene(ctx, game, layout);
  drawHud(ctx, game, layout);
  requestAnimationFrame(frame);
}

function busy() {
  return ["charge", "cast", "wait", "bite", "fight"].includes(game.mode);
}

function sellCatch() {
  const worth = todayWorth(game);
  if (!game.caughtToday.length) return;
  game.coins += worth;
  game.soldToday += worth;
  const count = game.caughtToday.length;
  game.caughtToday = [];
  if (game.summary) { game.summary.count = 0; game.summary.worth = 0; }
  say(game, `Sold ${count} fish for ${worth} coins. The harbour shop is open.`, 4.5);
  sfx.coin(game);
}

function handleButton(id) {
  unlockAudio(game);
  if (id.startsWith("tab:")) game.tab = id.slice(4);
  else if (id === "sell") sellCatch();
  else if (id === "next-day") startNextDay(game);
  else if (id.startsWith("spot:")) {
    if (busy()) { say(game, "Finish this cast before moving spots.", 3); return; }
    game.spotIndex = Number(id.slice(5));
    game.mode = "aim";
    game.bobber.active = false;
    spawnAmbient(game);
    say(game, `${SPOTS[game.spotIndex].name}. ${SPOTS[game.spotIndex].desc}`, 4.5);
  } else if (id.startsWith("bait:")) {
    game.baitIndex = Number(id.slice(5));
    say(game, `${BAITS[game.baitIndex].name} on the hook. ${BAITS[game.baitIndex].desc}`, 3.5);
  } else if (id.startsWith("buy-bait:")) {
    const i = Number(id.slice(9));
    const cost = BAITS[i].price * 5;
    if (game.coins < cost) { sfx.deny(game); return; }
    game.coins -= cost;
    game.baitCount[i] += 5;
    game.baitIndex = i;
    say(game, `Bought 5 ${BAITS[i].name}. It is on the hook now.`, 3.5);
    sfx.buy(game);
  } else if (id.startsWith("buy-gear:")) {
    const gear = GEAR.find((g) => g.id === id.slice(9));
    const level = game.gear[gear.id];
    if (!gear || level >= gear.max) return;
    const cost = gear.prices[level];
    if (game.coins < cost) { sfx.deny(game); return; }
    game.coins -= cost;
    game.gear[gear.id] += 1;
    say(game, `${gear.name} upgraded. ${gear.desc}`, 4);
    sfx.buy(game);
  }
}

function buttonAt(mx, my) {
  return game.buttons.find((b) => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
}

function press() {
  unlockAudio(game);
  if (game.frozen) return;
  input.held = true;
  pressAction(game);
}

function release() {
  if (game.frozen) return;
  input.held = false;
  releaseAction(game);
}

canvas.addEventListener("pointerdown", (event) => {
  canvas.focus();
  const hit = buttonAt(event.clientX, event.clientY);
  if (hit) { handleButton(hit.id); return; }
  press();
});
window.addEventListener("pointerup", release);
canvas.addEventListener("pointermove", (event) => {
  const s = layout.scene;
  if (event.clientX < s.w) {
    game.aim = Math.max(0.05, Math.min(1, (event.clientX / s.w - 0.3) / 0.62));
  }
  canvas.style.cursor = buttonAt(event.clientX, event.clientY) ? "pointer" : "crosshair";
});

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === " " || key === "enter") {
    event.preventDefault();
    press();
  } else if (key === "arrowleft" || key === "a") game.aim = Math.max(0.05, game.aim - 0.08);
  else if (key === "arrowright" || key === "d") game.aim = Math.min(1, game.aim + 0.08);
  else if (key === "q") {
    game.baitIndex = (game.baitIndex + 1) % BAITS.length;
    say(game, `${BAITS[game.baitIndex].name} ×${game.baitCount[game.baitIndex]} on the hook.`, 3);
  } else if (key === "l") game.tab = "log";
  else if (key === "b") game.tab = "shop";
  else if (key === "t") game.tab = "spots";
  else if (key === "m") {
    game.soundOn = !game.soundOn;
    say(game, game.soundOn ? "Sound on." : "Sound off.", 2);
  } else if (["1", "2", "3"].includes(key)) handleButton(`spot:${Number(key) - 1}`);
});
window.addEventListener("keyup", (event) => {
  if (event.key === " " || event.key === "Enter") release();
});

window.addEventListener("resize", resize);
resize();
canvas.focus();
requestAnimationFrame(frame);
