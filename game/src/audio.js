// Tiny synthesized sound: no audio files, everything is made in the browser.

let ctx = null;
let master = null;

export function unlockAudio(game) {
  if (ctx || !game.soundOn) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.12, filterFreq = 900, delay = 0) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  cast(game) { if (game.soundOn) { tone(520, 0.28, "sine", 0.07, 180); noiseBurst(0.18, 0.05, 1600); } },
  splash(game) { if (game.soundOn) { noiseBurst(0.32, 0.16, 700); tone(210, 0.2, "sine", 0.08, 90); } },
  nibble(game) { if (game.soundOn) tone(880, 0.09, "triangle", 0.08, 660); },
  bite(game) { if (game.soundOn) { tone(1180, 0.16, "triangle", 0.16, 1560); tone(1560, 0.2, "triangle", 0.12, 1180, 0.1); } },
  hook(game) { if (game.soundOn) { tone(340, 0.18, "square", 0.07, 720); noiseBurst(0.2, 0.12, 1100); } },
  reelClick(game) { if (game.soundOn) noiseBurst(0.045, 0.05, 2400); },
  surge(game) { if (game.soundOn) { noiseBurst(0.4, 0.13, 520); tone(160, 0.35, "sawtooth", 0.05, 90); } },
  snap(game) { if (game.soundOn) { tone(1400, 0.22, "square", 0.1, 180); noiseBurst(0.25, 0.12, 3000); } },
  escape(game) { if (game.soundOn) tone(620, 0.4, "sine", 0.1, 240); },
  catch(game) {
    if (!game.soundOn) return;
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.14, null, i * 0.09));
    noiseBurst(0.35, 0.1, 800, 0.05);
  },
  coin(game) { if (game.soundOn) { tone(1320, 0.12, "square", 0.06); tone(1760, 0.2, "square", 0.06, null, 0.08); } },
  buy(game) { if (game.soundOn) { tone(784, 0.14, "triangle", 0.12); tone(1174, 0.22, "triangle", 0.12, null, 0.09); } },
  deny(game) { if (game.soundOn) tone(196, 0.22, "square", 0.07, 164); },
};
