// Starlight Survey — all drawing. Canvas 2D only, everything painted in code:
// starfield, star, planets, station, asteroids, ship, HUD, minimap, log.
import { GAME, SHIP, PALETTE } from "./config.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "rgba(0,0,0,0.65)";
  ctx.lineWidth = 3;
  ctx.strokeText(label, x + 8, y + h / 2 + 0.5);
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = "right";
  ctx.strokeText(valueText, x + w - 8, y + h / 2 + 0.5);
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 0.5);
}

export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, viewW, viewH };
}

export function updateCamera(cam, world) {
  cam.x = world.ship.x - cam.viewW / 2;
  cam.y = world.ship.y - cam.viewH / 2;
  cam.x = Math.max(-80, Math.min(GAME.worldWidth - cam.viewW + 80, cam.x));
  cam.y = Math.max(-80, Math.min(GAME.worldHeight - cam.viewH + 80, cam.y));
}

function drawStarfield(ctx, cam, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, cam.viewH);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cam.viewW, cam.viewH);
  for (const s of world.stars) {
    const sx = ((s.x * (GAME.worldWidth + 200) - cam.x * 0.25) % (cam.viewW + 40) + cam.viewW + 40) % (cam.viewW + 40) - 20;
    const sy = ((s.y * (GAME.worldHeight + 200) - cam.y * 0.25) % (cam.viewH + 40) + cam.viewH + 40) % (cam.viewH + 40) - 20;
    const twinkle = 0.55 + 0.45 * Math.sin(world.time * 1.7 + s.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = "#cfe0ff";
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, cam) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  // Orbit ring.
  ctx.strokeStyle = "rgba(140, 170, 255, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(GAME.star.x - cam.x, GAME.star.y - cam.y, p.orbitR, 0, Math.PI * 2);
  ctx.stroke();
  // Glow for unscanned targets.
  if (!p.scanned) {
    const glow = ctx.createRadialGradient(x, y, p.radius * 0.6, x, y, p.radius * 2.1);
    glow.addColorStop(0, "rgba(255, 209, 102, 0.10)");
    glow.addColorStop(1, "rgba(255, 209, 102, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, p.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body.
  const body = ctx.createRadialGradient(x - p.radius * 0.35, y - p.radius * 0.4, p.radius * 0.15, x, y, p.radius);
  body.addColorStop(0, p.color);
  body.addColorStop(1, p.accent);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface spots / bands.
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  for (const s of p.spots) {
    const sx = x + Math.cos(s.a) * p.radius * s.d;
    const sy = y + Math.sin(s.a) * p.radius * s.d;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius * s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.kind === "gas giant") {
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 3;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(x, y + p.radius * off, p.radius * 0.98, p.radius * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (p.kind === "ice") {
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, p.radius * 0.72, 0.4, 2.2);
    ctx.stroke();
  }
  // Scan ring.
  if (p.scanProgress > 0 && !p.scanned) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.scanProgress);
    ctx.stroke();
  }
  // Label + scanned tick.
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(p.scanned ? `✓ ${p.name}` : p.name, x, y + p.radius + 8);
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillStyle = PALETTE.dimText;
  ctx.fillText(p.scanned ? "surveyed" : `${p.kind} · ${p.data} data`, x, y + p.radius + 25);
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  if (s.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  // Engine flame.
  if (s.thrusting) {
    const flame = (s.boosting ? 26 : 17) + Math.sin(world.time * 40) * 4;
    ctx.fillStyle = s.boosting ? "#ffb347" : "#7ec8ff";
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(s.angle) * 12, y - Math.sin(s.angle) * 12);
    ctx.lineTo(
      x - Math.cos(s.angle) * (12 + flame) + Math.cos(s.angle + Math.PI / 2) * 5,
      y - Math.sin(s.angle) * (12 + flame) + Math.sin(s.angle + Math.PI / 2) * 5,
    );
    ctx.lineTo(
      x - Math.cos(s.angle) * (12 + flame) - Math.cos(s.angle + Math.PI / 2) * 5,
      y - Math.sin(s.angle) * (12 + flame) - Math.sin(s.angle + Math.PI / 2) * 5,
    );
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle);
  ctx.fillStyle = "#e8eefc";
  ctx.strokeStyle = "#2b3a5c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff5d5d";
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
  // Waypoint line + marker.
  if (world.waypoint) {
    const wx = world.waypoint.x - cam.x;
    const wy = world.waypoint.y - cam.y;
    ctx.strokeStyle = "rgba(255, 209, 102, 0.55)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.waypoint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, wy, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 14, wy);
    ctx.lineTo(wx + 14, wy);
    ctx.moveTo(wx, wy - 14);
    ctx.lineTo(wx, wy + 14);
    ctx.stroke();
  }
}

function drawMinimap(ctx, world, cam) {
  const mw = 190;
  const mh = Math.round((190 * GAME.worldHeight) / GAME.worldWidth);
  const mx = cam.viewW - mw - 14;
  const my = 66;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  const sx = (v) => mx + (v / GAME.worldWidth) * mw;
  const sy = (v) => my + (v / GAME.worldHeight) * mh;
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(sx(GAME.star.x), sy(GAME.star.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.scanned ? "#7ee081" : p.color;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.scanned ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.stroke();
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("STAR MAP", mx - 4, my + mh + 10);
}

function drawHud(ctx, world, cam) {
  const s = world.ship;
  // Top bar.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, 10, 560, 46, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.stroke();
  drawBar(ctx, 24, 18, 168, 15, s.fuel / SHIP.fuelMax, PALETTE.fuel, "FUEL", `${Math.round(s.fuel)}`);
  drawBar(ctx, 24, 36, 168, 15, s.hull / SHIP.hullMax, s.hull < 30 ? PALETTE.danger : PALETTE.hull, "HULL", `${Math.round(s.hull)}`);
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`DATA  ${world.data}`, 208, 25);
  ctx.fillText(`◈ ${world.credits} cr`, 208, 43);
  ctx.fillStyle = PALETTE.data;
  ctx.fillText(`PLANETS  ${world.scannedCount}/${GAME.winPlanets}`, 330, 25);
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = "12px system-ui, sans-serif";
  const mm = Math.floor(world.time / 60);
  const ss = Math.floor(world.time % 60).toString().padStart(2, "0");
  ctx.fillText(`T+ ${mm}:${ss}   ·   ${GAME.shipName}`, 330, 43);

  drawMinimap(ctx, world, cam);

  // Log panel geometry first: the hint lines sit just above it, never on it.
  const logLines = world.log.slice(-5);
  const lh = 20;
  const logH = logLines.length * lh + 26;
  const ly = cam.viewH - logH - 12;

  // Objective + hints.
  ctx.textAlign = "left";
  ctx.font = "13px system-ui, sans-serif";
  ctx.fillStyle = PALETTE.dimText;
  const objective = world.scannedCount >= GAME.winPlanets
    ? "Mission complete — all planets surveyed!"
    : `Objective: survey ${GAME.winPlanets - world.scannedCount} more planet${GAME.winPlanets - world.scannedCount === 1 ? "" : "s"} — hold E near one.`;
  ctx.fillText(objective, 14, ly - 52);
  if (world.scanHint) {
    ctx.fillStyle = PALETTE.accent;
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.fillText(world.scanHint, 14, ly - 30);
  }

  // Log panel.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 12, ly, 520, logH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText("SHIP'S LOG", 24, ly + 13);
  ctx.font = "12.5px system-ui, sans-serif";
  ctx.fillStyle = PALETTE.text;
  logLines.forEach((entry, i) => {
    ctx.globalAlpha = 0.55 + 0.45 * ((i + 1) / logLines.length);
    ctx.fillText(entry.text.slice(0, 68), 24, ly + 32 + i * lh);
  });
  ctx.globalAlpha = 1;

  // Low fuel / hull warnings.
  if (s.fuel < 25 && world.status === "playing") {
    ctx.fillStyle = Math.floor(world.time * 3) % 2 === 0 ? PALETTE.danger : "#ff9a9a";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ LOW FUEL — skim the star or grab a fuel cell", cam.viewW / 2, 78);
    ctx.textAlign = "left";
  }
  // Speed readout.
  const speed = Math.round(Math.hypot(s.vx, s.vy));
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText(`SPEED ${speed}  ·  WASD thrust · E scan · Space brake · click = autopilot · P pause · M mute`, 14, ly - 8);
}

function drawOffscreenMarkers(ctx, world, cam) {
  for (const p of world.planets) {
    if (p.scanned) continue;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    if (x > 40 && x < cam.viewW - 40 && y > 90 && y < cam.viewH - 40) continue;
    const cx = Math.max(50, Math.min(cam.viewW - 50, x));
    const cy = Math.max(100, Math.min(cam.viewH - 60, y));
    const angle = Math.atan2(y - cy, x - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "rgba(255, 209, 102, 0.9)";
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(p.name, cx, cy + 20);
  }
  ctx.textAlign = "left";
}

export function render(ctx, world, cam) {
  ctx.clearRect(0, 0, cam.viewW, cam.viewH);
  drawStarfield(ctx, cam, world);
  // Central star.
  const starX = GAME.star.x - cam.x;
  const starY = GAME.star.y - cam.y;
  const glow = ctx.createRadialGradient(starX, starY, 10, starX, starY, GAME.star.radius * 3.2);
  glow.addColorStop(0, "rgba(255, 214, 120, 0.55)");
  glow.addColorStop(0.4, "rgba(255, 150, 60, 0.18)");
  glow.addColorStop(1, "rgba(255, 150, 60, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(starX, starY, GAME.star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const starBody = ctx.createRadialGradient(starX - 14, starY - 16, 6, starX, starY, GAME.star.radius);
  starBody.addColorStop(0, "#fff3c4");
  starBody.addColorStop(0.55, "#ffc46b");
  starBody.addColorStop(1, "#ff8c42");
  ctx.fillStyle = starBody;
  ctx.beginPath();
  ctx.arc(starX, starY, GAME.star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.dimText;
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SOL PRIME — skim to scoop fuel", starX, starY + GAME.star.radius + 16);
  ctx.textAlign = "left";

  // Station.
  const stX = world.station.x - cam.x;
  const stY = world.station.y - cam.y;
  ctx.strokeStyle = "rgba(140,170,255,0.14)";
  ctx.beginPath();
  ctx.arc(starX, starY, world.station.orbitR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#9fb6dd";
  ctx.fillRect(stX - 20, stY - 5, 40, 10);
  ctx.fillRect(stX - 5, stY - 20, 10, 40);
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(stX, stY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Haven Station — dock slowly to repair", stX, stY + 34);
  ctx.textAlign = "left";

  // Fuel cells.
  for (const cell of world.fuelCells) {
    if (cell.taken) continue;
    const x = cell.x - cam.x;
    const y = cell.y - cam.y;
    const pulse = 1 + 0.18 * Math.sin(world.time * 4 + cell.phase);
    ctx.fillStyle = "#4fc3f7";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(pulse, pulse);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.fillStyle = "#eaf7ff";
    ctx.fillRect(-2.5, -2.5, 5, 5);
    ctx.restore();
  }

  // Asteroids.
  for (const a of world.asteroids) {
    const x = a.x - cam.x;
    const y = a.y - cam.y;
    ctx.fillStyle = "#8d7d6b";
    ctx.strokeStyle = "#5d5245";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    a.verts.forEach((v, i) => {
      const ang = a.rotation + (i / a.verts.length) * Math.PI * 2;
      const px = x + Math.cos(ang) * a.radius * v;
      const py = y + Math.sin(ang) * a.radius * v;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  for (const p of world.planets) drawPlanet(ctx, p, cam);
  drawShip(ctx, world, cam);
  drawOffscreenMarkers(ctx, world, cam);
  drawHud(ctx, world, cam);
}

// Cheap digest of the visible frame for the smoke test: sample pixels.
export function frameDigest(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h).data;
  let sum = 0;
  for (let i = 0; i < data.length; i += 997) sum = (sum + data[i]) >>> 0;
  return sum.toString(16);
}
