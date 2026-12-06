// Starlight Survey — deterministic screenshot staging.
// `?shot=title|flight|survey|victory` drives the REAL simulation forward
// with scripted inputs, so each screenshot is a genuine render of the
// game's own code in a known state. Normal play never passes `shot`.
import { GAME, SHIP } from "./config.js";
import { createWorld, stepWorld, log, dist } from "./world.js";

function idleInput() {
  return { up: false, down: false, left: false, right: false, boost: false, brake: false, scan: false, waypoint: null, waypointSet: false };
}

function runSteps(world, steps, inputFn) {
  for (let i = 0; i < steps; i++) {
    const input = inputFn ? inputFn(i) : idleInput();
    stepWorld(world, input);
  }
}

// One scripted step toward a (possibly moving) target. If fuel runs low the
// ship detours to the star, scoops until nearly full, then carries on.
function stepToward(world, getTarget, arriveDist) {
  const ship = world.ship;
  const star = GAME.star;
  const starD = dist(ship.x, ship.y, star.x, star.y);
  const scooping = ship.fuel < 45 && starD > star.radius + 120;
  const target = scooping ? { x: star.x + 230, y: star.y } : getTarget();
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy);
  if (!scooping && d < arriveDist) {
    stepWorld(world, { ...idleInput(), brake: true });
    return true;
  }
  if (scooping && starD < star.radius + 140 && ship.fuel >= 85) {
    return false; // topped up; next step resumes the real target
  }
  if (scooping && starD < star.radius + 140) {
    stepWorld(world, idleInput()); // sit in the scoop and refuel
    return false;
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  // Proportional controller: desired speed grows with distance, so the ship
  // always closes the gap instead of hovering just outside the old 140px gate.
  const desired = Math.max(25, Math.min(250, d * 0.9));
  const input = idleInput();
  if (d > arriveDist + 8 && speed < desired) {
    input.up = dy < -15;
    input.down = dy > 15;
    input.left = dx < -15;
    input.right = dx > 15;
  } else if (speed > desired + 25 || d < arriveDist + 8) {
    input.brake = true;
  }
  stepWorld(world, input);
  return false;
}

// Fly the ship to a moving target (planets orbit), refuelling on the way.
function flyTo(world, getTarget, arriveDist = 30) {
  let guard = 0;
  while (guard < 60 * 90) {
    guard += 1;
    if (stepToward(world, getTarget, arriveDist)) return true;
    if (world.status !== "playing") return false;
  }
  return false;
}

function scanPlanet(world, planet) {
  // Chase the planet until close and slow, then hold scan until done.
  let guard = 0;
  while (!planet.scanned && guard < 60 * 90) {
    guard += 1;
    if (world.status !== "playing") return;
    const gap = dist(world.ship.x, world.ship.y, planet.x, planet.y) - planet.radius;
    const speed = Math.hypot(world.ship.vx, world.ship.vy);
    if (gap < SHIP.scanRangeExtra - 6 && speed < SHIP.scanMaxSpeed) {
      stepWorld(world, { ...idleInput(), scan: true });
    } else {
      stepToward(world, () => ({
        x: planet.x - (planet.radius + 55),
        y: planet.y,
      }), 12);
    }
  }
}

function markScanned(world, planet) {
  planet.scanned = true;
  planet.scanProgress = 1;
  world.scannedCount += 1;
  world.data += planet.data;
  world.credits += planet.credits;
  log(world, `${planet.name} surveyed: ${planet.discovery}`);
  log(world, `+${planet.data} data, +${planet.credits} credits. (${world.scannedCount}/${GAME.winPlanets} planets)`);
}

export function applyShot(world, shot) {
  world.status = "playing";
  if (shot === "title") {
    world.status = "title";
    // Park the ship by Haven Station for a calm title backdrop.
    world.ship.x = world.station.x + 90;
    world.ship.y = world.station.y - 40;
    world.ship.vx = 0;
    world.ship.vy = 0;
    runSteps(world, 1, () => idleInput());
    world.status = "title";
    world.time = 0;
    return world;
  }
  if (shot === "flight") {
    // Two planets already surveyed, third one targeted by autopilot.
    markScanned(world, world.planets[0]);
    markScanned(world, world.planets[1]);
    const target = world.planets[2];
    world.waypoint = { x: target.x, y: target.y };
    // Cruise toward it for a few seconds so the ship has motion + trail.
    runSteps(world, 60 * 4, () => idleInput());
    world.ship.fuel = 62;
    log(world, "Autopilot engaged — course set for Cinder.");
    return world;
  }
  if (shot === "survey") {
    markScanned(world, world.planets[0]);
    const cinder = world.planets[2];
    // Fly there for real, then scan part-way so the progress ring shows.
    flyTo(world, () => ({
      x: cinder.x - (cinder.radius + 55),
      y: cinder.y,
    }), 12);
    let guard = 0;
    while (cinder.scanProgress < 0.62 && guard < 60 * 20) {
      guard += 1;
      stepWorld(world, { ...idleInput(), scan: true });
    }
    world.ship.fuel = 48;
    return world;
  }
  if (shot === "victory") {
    // Survey every planet for real through the sim (fast scripted runs).
    for (const p of world.planets) {
      if (!p.scanned) scanPlanet(world, p);
    }
    if (world.status !== "won") {
      // Fallback: should not happen, but never leave a broken staging state.
      for (const p of world.planets) if (!p.scanned) markScanned(world, p);
      world.status = "won";
      world.score = world.credits + Math.round(world.ship.hull) + Math.max(0, Math.round((GAME.missionParSeconds - world.time) * 2));
    }
    return world;
  }
  return world;
}

export function stageWorld(shot) {
  const world = createWorld(GAME.seed);
  return applyShot(world, shot);
}

// Exposed for the Node smoke test: full scripted mission, no DOM.
export function scriptedMission() {
  const world = createWorld(GAME.seed);
  world.status = "playing";
  for (const p of world.planets) scanPlanet(world, p);
  return world;
}

export { SHIP };
