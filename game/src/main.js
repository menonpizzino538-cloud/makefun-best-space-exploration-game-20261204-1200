// Starlight Survey — browser wiring: canvas, fixed-step loop, screens,
// staging (?shot=...), sounds, and the title / pause / end panels.
import { GAME, TIPS } from "./config.js";
import { createWorld, stepWorld, missionScore, STEP } from "./world.js";
import { createCamera, updateCamera, render } from "./render.js";
import { createInput } from "./input.js";
import { createSound } from "./sound.js";
import { stageWorld } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");

const VIEW_W = 1280;
const VIEW_H = 800;

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  canvas.style.width = `${VIEW_W}px`;
  canvas.style.height = `${VIEW_H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener("resize", fitCanvas);

const sound = createSound();
const cam = createCamera(VIEW_W, VIEW_H);
const inputCtl = createInput(canvas);
inputCtl.setToWorld((cx, cy) => ({
  x: cx * (VIEW_W / canvas.getBoundingClientRect().width) + cam.x,
  y: cy * (VIEW_H / canvas.getBoundingClientRect().height) + cam.y,
}));

let world = shot ? stageWorld(shot) : createWorld(GAME.seed);
let lastScanAt = -1;
let lastHitAt = -1;
let lastPickupAt = -1;
let tipIndex = 0;
let tipTimer = 0;

// Panels.
const titlePanel = document.getElementById("title-panel");
const pausePanel = document.getElementById("pause-panel");
const endPanel = document.getElementById("end-panel");
const endTitle = document.getElementById("end-title");
const endText = document.getElementById("end-text");
const tipEl = document.getElementById("tip");
const bestEl = document.getElementById("best");

function showOnly(panel) {
  for (const p of [titlePanel, pausePanel, endPanel]) p.classList.toggle("hidden", p !== panel);
  if (!panel) {
    for (const p of [titlePanel, pausePanel, endPanel]) p.classList.add("hidden");
  }
}

function bestScore() {
  try {
    return Number(window.localStorage.getItem("starlight-survey.best") || 0);
  } catch (e) {
    return 0;
  }
}

function saveBest(score) {
  try {
    if (score > bestScore()) window.localStorage.setItem("starlight-survey.best", String(score));
  } catch (e) { /* storage unavailable — ignore */ }
}

function startGame() {
  sound.unlock();
  sound.click();
  world = createWorld(GAME.seed);
  world.status = "playing";
  showOnly(null);
}

function togglePause() {
  if (world.status === "playing") {
    world.status = "paused";
    showOnly(pausePanel);
  } else if (world.status === "paused") {
    world.status = "playing";
    showOnly(null);
  }
}

function endGame() {
  if (world.status === "won") {
    const score = missionScore(world);
    world.score = score;
    saveBest(score);
    sound.win();
    endTitle.textContent = "MISSION COMPLETE";
    endTitle.className = "win";
    endText.textContent = `All ${GAME.winPlanets} planets surveyed. Score ${score} ` +
      `(credits ${world.credits} + hull ${Math.round(world.ship.hull)} + time bonus). ` +
      `Best: ${Math.max(score, bestScore())}.`;
  } else if (world.status === "lost") {
    sound.lose();
    endTitle.textContent = "MISSION LOST";
    endTitle.className = "lose";
    endText.textContent = `${world.loseReason} You surveyed ${world.scannedCount}/${GAME.winPlanets} planets ` +
      `and banked ${world.credits} credits. Press R to fly again.`;
  }
  showOnly(endPanel);
}

document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("resume-btn").addEventListener("click", togglePause);
document.getElementById("restart-btn").addEventListener("click", startGame);
document.getElementById("again-btn").addEventListener("click", startGame);

window.addEventListener("keydown", (e) => {
  if (e.code === "Enter" && (world.status === "title" || world.status === "won" || world.status === "lost")) {
    startGame();
  } else if (e.code === "KeyP" && (world.status === "playing" || world.status === "paused")) {
    togglePause();
  } else if (e.code === "KeyR" && world.status !== "title") {
    startGame();
  } else if (e.code === "KeyM") {
    const muted = sound.toggleMute();
    tipEl.textContent = muted ? "Sound off (M to turn back on)." : "Sound on.";
  }
});

if (shot) {
  // Staged screenshot mode: show the matching screen, never wait for input.
  // Tighten the layout so the 1280x800 viewport holds the whole canvas.
  document.body.style.padding = "0";
  const foot = document.getElementById("foot");
  if (foot) foot.style.display = "none";
  document.getElementById("shot-label").textContent = `STAGED SHOT: ${shot}`;
  document.getElementById("shot-label").classList.remove("hidden");
  if (world.status === "title") {
    showOnly(titlePanel);
  } else if (world.status === "won") {
    endGame();
  } else {
    showOnly(null);
  }
  if (bestScore() > 0) bestEl.textContent = `Best score: ${bestScore()}`;
} else {
  bestEl.textContent = bestScore() > 0 ? `Best score: ${bestScore()}` : "";
  showOnly(titlePanel);
}

// Fixed-step loop; render every frame.
let acc = 0;
let last = performance.now();
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  if (world.status === "playing") {
    acc += elapsed;
    let n = 0;
    while (acc >= STEP && n < 5) {
      const input = inputCtl.input;
      input.waypointSet = inputCtl.consumeWaypointSet();
      const before = world.planets.map((p) => p.scanProgress);
      stepWorld(world, input);
      if (world.lastScanAt !== lastScanAt) {
        lastScanAt = world.lastScanAt;
        sound.scanComplete();
      }
      if (world.lastHitAt !== lastHitAt) {
        lastHitAt = world.lastHitAt;
        sound.hit();
      }
      if (world.lastPickupAt !== lastPickupAt) {
        lastPickupAt = world.lastPickupAt;
        sound.pickup();
      }
      world.planets.forEach((p, i) => {
        if (p.scanProgress > before[i]) sound.scanProgressTick();
      });
      acc -= STEP;
      n += 1;
      if (world.status === "won" || world.status === "lost") {
        endGame();
        break;
      }
    }
    if (n === 5) acc = 0;
    tipTimer += elapsed;
    if (tipTimer > 9) {
      tipTimer = 0;
      tipIndex = (tipIndex + 1) % TIPS.length;
      tipEl.textContent = TIPS[tipIndex];
    }
  }
  if (world.status === "title") {
    // Gentle drift behind the title so the backdrop feels alive.
    world.time += elapsed * 0.2;
  }
  updateCamera(cam, world);
  render(ctx, world, cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
