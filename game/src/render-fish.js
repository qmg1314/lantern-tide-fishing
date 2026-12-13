// Fish portraits drawn from species data: body, tail wag, fins and markings,
// so an Ember Koi never reads as a Moon Minnow at screenshot size.

export function drawFish(ctx, x, y, len, dir, species, phase, opts = {}) {
  const alpha = opts.alpha ?? 1;
  const wag = Math.sin(phase) * 0.16;
  const h = len * (species.pattern === "glow" ? 0.2 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.shadow) {
    ctx.fillStyle = "rgba(3,32,44,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.9, len * 0.52, h * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail, wagging against the body.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.68, -h * (0.75 + wag), -len * 0.78, -h * (0.95 + wag));
  ctx.quadraticCurveTo(-len * 0.64, 0, -len * 0.78, h * (0.95 - wag));
  ctx.quadraticCurveTo(-len * 0.68, h * (0.75 - wag), -len * 0.42, 0);
  ctx.fill();

  // Body: a tapered almond, nose to the right.
  const grad = ctx.createLinearGradient(0, -h, 0, h);
  grad.addColorStop(0, species.color);
  grad.addColorStop(0.58, species.color);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.3, -h * 0.92, -len * 0.08, -h * 0.78);
  ctx.quadraticCurveTo(-len * 0.4, -h * 0.5, -len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.4, h * 0.55, -len * 0.05, h * 0.8);
  ctx.quadraticCurveTo(len * 0.32, h * 0.85, len * 0.52, 0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawMarkings(ctx, len, h, species, phase);
  // Wet highlight along the back.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = Math.max(1.2, len * 0.022);
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, -h * 0.52);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.86, len * 0.4, -h * 0.3);
  ctx.stroke();
  ctx.restore();

  // Dorsal and pectoral fins.
  ctx.fillStyle = species.fin;
  ctx.globalAlpha = alpha * 0.92;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.72);
  ctx.quadraticCurveTo(len * 0.02, -h * 1.28, len * 0.2, -h * 0.68);
  ctx.quadraticCurveTo(0, -h * 0.5, -len * 0.18, -h * 0.72);
  ctx.fill();
  const finFlap = Math.sin(phase * 1.7) * 0.25;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.25);
  ctx.quadraticCurveTo(len * 0.02, h * (0.95 + finFlap), -len * 0.14, h * 0.72);
  ctx.quadraticCurveTo(len * 0.02, h * 0.4, len * 0.16, h * 0.25);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Gill curve, eye and mouth.
  ctx.strokeStyle = "rgba(10,40,52,0.35)";
  ctx.lineWidth = Math.max(1, len * 0.018);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.62, -1.15, 1.15);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.22, Math.max(2.4, len * 0.045), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#102a33";
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.22, Math.max(1.4, len * 0.026), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(10,40,52,0.55)";
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.12, len * 0.05, 0.4, 2.4);
  ctx.stroke();

  if (species.pattern === "whiskers") {
    ctx.strokeStyle = "rgba(234,255,251,0.9)";
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.18 * s);
      ctx.quadraticCurveTo(len * 0.72, h * 0.5 * s, len * 0.86, h * 0.28 * s);
      ctx.stroke();
    }
  }
  if (species.pattern === "glow") {
    const glow = ctx.createRadialGradient(-len * 0.72, 0, 1, -len * 0.72, 0, len * 0.3);
    glow.addColorStop(0, "rgba(190,255,170,0.95)");
    glow.addColorStop(1, "rgba(190,255,170,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(-len * 0.72, 0, len * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d9ffb0";
    ctx.beginPath(); ctx.arc(-len * 0.72, 0, Math.max(2.5, len * 0.05), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMarkings(ctx, len, h, species, phase) {
  if (species.pattern === "stripes") {
    ctx.fillStyle = "rgba(9,70,44,0.55)";
    for (let i = 0; i < 5; i += 1) {
      const x = -len * 0.32 + i * len * 0.16;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.85, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "patches") {
    ctx.fillStyle = "rgba(255,243,214,0.85)";
    const spots = [[-0.26, -0.25, 0.16], [0.02, 0.28, 0.2], [0.24, -0.32, 0.13], [-0.05, -0.45, 0.11]];
    for (const [px, py, r] of spots) {
      ctx.beginPath();
      ctx.ellipse(px * len, py * h, r * len * 0.62, r * h * 1.15, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(154,52,18,0.5)";
    ctx.beginPath(); ctx.ellipse(len * 0.12, -h * 0.1, len * 0.09, h * 0.42, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === "spots") {
    ctx.fillStyle = "rgba(255,240,214,0.9)";
    for (let i = 0; i < 14; i += 1) {
      const x = -len * 0.38 + ((i * 37) % 80) / 100 * len;
      const y = -h * 0.55 + ((i * 53) % 100) / 100 * h * 1.1;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, len * 0.028), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === "scales") {
    ctx.strokeStyle = "rgba(122,82,10,0.45)";
    ctx.lineWidth = Math.max(1, len * 0.014);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + col * len * 0.12 + (row % 2) * len * 0.05,
          -h * 0.5 + row * h * 0.34, len * 0.055, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  } else if (species.pattern === "ridges") {
    ctx.fillStyle = "rgba(201,179,126,0.9)";
    for (let i = 0; i < 7; i += 1) {
      const x = -len * 0.36 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.62);
      ctx.lineTo(x + len * 0.045, -h * 0.2);
      ctx.lineTo(x - len * 0.045, -h * 0.2);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = "rgba(201,179,126,0.65)";
    ctx.beginPath(); ctx.moveTo(-len * 0.42, h * 0.18); ctx.lineTo(len * 0.42, h * 0.1); ctx.stroke();
  } else if (species.pattern === "glow") {
    ctx.fillStyle = "rgba(183,230,201,0.8)";
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + i * len * 0.14, Math.sin(phase + i) * h * 0.12,
        Math.max(1.8, len * 0.03), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "whiskers") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.ellipse(0, -h * 0.18, len * 0.42, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  }
}
