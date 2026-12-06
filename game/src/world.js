// Starlight Survey — simulation. DOM-free on purpose: the same step function
// drives the browser game, the deterministic screenshot staging, and the
// Node smoke test. Fixed-step (1/60 s), seeded RNG, no wall-clock reads,
// no network, no randomness outside the seed.
import { GAME, SHIP, PLANETS, STATION, ASTEROID_BELT, FUEL_CELLS } from "./config.js";

export const STEP = 1 / 60;

// mulberry32 — small deterministic PRNG.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeAsteroids(rng) {
  const rocks = [];
  for (let i = 0; i < ASTEROID_BELT.count; i++) {
    const angle = rng() * Math.PI * 2;
    const r = ASTEROID_BELT.inner + rng() * (ASTEROID_BELT.outer - ASTEROID_BELT.inner);
    const verts = [];
    const n = 7 + Math.floor(rng() * 3);
    for (let v = 0; v < n; v++) {
      verts.push(0.72 + rng() * 0.55);
    }
    rocks.push({
      angle,
      orbitR: r,
      orbitSpeed: (0.004 + rng() * 0.005) * (rng() < 0.5 ? 1 : -1),
      radius: 10 + rng() * 16,
      spin: (rng() - 0.5) * 0.9,
      rotation: rng() * Math.PI * 2,
      verts,
      x: 0, y: 0,
    });
  }
  return rocks;
}

function makeFuelCells(rng) {
  const cells = [];
  for (let i = 0; i < FUEL_CELLS; i++) {
    const angle = rng() * Math.PI * 2;
    const r = 200 + rng() * 560;
    cells.push({
      x: GAME.star.x + Math.cos(angle) * r,
      y: GAME.star.y + Math.sin(angle) * r * 0.82,
      taken: false,
      phase: rng() * Math.PI * 2,
    });
  }
  return cells;
}

export function createWorld(seed = GAME.seed) {
  const rng = mulberry32(seed);
  const planets = PLANETS.map((p) => ({
    ...p,
    angle: p.startAngle,
    x: GAME.star.x + Math.cos(p.startAngle) * p.orbitR,
    y: GAME.star.y + Math.sin(p.startAngle) * p.orbitR,
    scanned: false,
    scanProgress: 0,
    // Seeded surface detail, fixed for the whole run.
    spots: Array.from({ length: 9 }, () => ({
      a: rng() * Math.PI * 2,
      d: rng() * 0.62,
      r: 0.08 + rng() * 0.16,
    })),
    bandSeed: rng(),
  }));
  const world = {
    seed,
    time: 0,
    status: "title", // title | playing | paused | won | lost
    loseReason: "",
    ship: {
      x: GAME.star.x + STATION.orbitR + 60,
      y: GAME.star.y + 30,
      vx: 0, vy: 0, angle: -0.5,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
      invulnerable: 0,
      thrusting: false,
      boosting: false,
    },
    station: { ...STATION, angle: STATION.startAngle, x: 0, y: 0 },
    planets,
    asteroids: makeAsteroids(rng),
    fuelCells: makeFuelCells(rng),
    stars: Array.from({ length: 260 }, () => ({
      x: rng(), y: rng(), r: 0.4 + rng() * 1.4, tw: rng() * Math.PI * 2,
    })),
    data: 0,
    credits: 0,
    scannedCount: 0,
    waypoint: null,
    log: [],
    scanTarget: null,
    scanHint: "",
  };
  placeOrbitals(world);
  log(world, `Welcome aboard ${GAME.shipName}. Survey all ${GAME.winPlanets} planets.`);
  log(world, "Haven Station is home base. The star refuels a careful pilot.");
  return world;
}

function placeOrbitals(world) {
  const { star } = GAME;
  world.station.x = star.x + Math.cos(world.station.angle) * world.station.orbitR;
  world.station.y = star.y + Math.sin(world.station.angle) * world.station.orbitR;
  for (const p of world.planets) {
    p.x = star.x + Math.cos(p.angle) * p.orbitR;
    p.y = star.y + Math.sin(p.angle) * p.orbitR;
  }
  for (const a of world.asteroids) {
    a.x = star.x + Math.cos(a.angle) * a.orbitR;
    a.y = star.y + Math.sin(a.angle) * a.orbitR * 0.98;
  }
}

export function log(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

export function nearestPlanet(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = dist(x, y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

export function missionScore(world) {
  const timeBonus = Math.max(0, Math.round((GAME.missionParSeconds - world.time) * 2));
  return world.credits + Math.round(world.ship.hull) + timeBonus;
}

// One fixed step. `input` is { up, down, left, right, boost, brake, scan,
// waypoint: {x,y} | null, waypointSet: boolean } — plain data, no DOM.
export function stepWorld(world, input, dt = STEP) {
  if (world.status !== "playing") return;
  world.time += dt;
  const ship = world.ship;

  // Orbit the planets, station and belt.
  world.station.angle += world.station.orbitSpeed * dt;
  for (const p of world.planets) p.angle += p.orbitSpeed * dt;
  for (const a of world.asteroids) {
    a.angle += a.orbitSpeed * dt;
    a.rotation += a.spin * dt;
  }
  placeOrbitals(world);

  // Steering: manual thrust wins; otherwise autopilot steers to waypoint.
  let ax = 0;
  let ay = 0;
  const manual = input.up || input.down || input.left || input.right;
  if (manual) {
    if (input.up) ay -= 1;
    if (input.down) ay += 1;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    world.waypoint = null;
  } else if (world.waypoint) {
    const dx = world.waypoint.x - ship.x;
    const dy = world.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      world.waypoint = null;
    } else {
      ax = dx / d;
      ay = dy / d;
    }
  }
  if (input.waypointSet && input.waypoint) world.waypoint = { ...input.waypoint };

  const wantThrust = ax !== 0 || ay !== 0;
  const boosting = wantThrust && input.boost && ship.fuel > 0;
  ship.thrusting = wantThrust && ship.fuel > 0;
  ship.boosting = boosting;
  if (ship.thrusting) {
    const mag = Math.hypot(ax, ay);
    const power = SHIP.thrust * (boosting ? SHIP.boostMultiplier : 1);
    ship.vx += (ax / mag) * power * dt;
    ship.vy += (ay / mag) * power * dt;
    ship.fuel = Math.max(0, ship.fuel - (boosting ? SHIP.fuelBurnBoost : SHIP.fuelBurn) * dt);
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }

  // Drag + brake, clamp speed.
  const drag = SHIP.drag + (input.brake ? SHIP.brake : 0);
  const damp = Math.max(0, 1 - drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(GAME.worldWidth - 30, ship.x));
  ship.y = Math.max(30, Math.min(GAME.worldHeight - 30, ship.y));
  if (ship.invulnerable > 0) ship.invulnerable -= dt;

  // Solar scoop near the star.
  const starD = dist(ship.x, ship.y, GAME.star.x, GAME.star.y);
  if (starD < GAME.star.radius + 150) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.fuelScoopRate * dt);
  }

  // Fuel cells.
  for (const cell of world.fuelCells) {
    if (!cell.taken && dist(ship.x, ship.y, cell.x, cell.y) < 34) {
      cell.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.fuelCellValue);
      log(world, `Fuel cell collected (+${SHIP.fuelCellValue} fuel).`);
      world.lastPickupAt = world.time;
    }
  }

  // Asteroid collisions.
  if (ship.invulnerable <= 0) {
    for (const a of world.asteroids) {
      const d = dist(ship.x, ship.y, a.x, a.y);
      if (d < a.radius + SHIP.radius) {
        ship.hull = Math.max(0, ship.hull - SHIP.asteroidDamage);
        ship.invulnerable = SHIP.invulnerableSeconds;
        // Bounce away from the rock.
        const nx = (ship.x - a.x) / (d || 1);
        const ny = (ship.y - a.y) / (d || 1);
        ship.vx = nx * 190 + a.orbitSpeed * 200;
        ship.vy = ny * 190;
        log(world, `Hull hit by an asteroid! Hull ${Math.round(ship.hull)}.`);
        world.lastHitAt = world.time;
        break;
      }
    }
  }

  // Docking at Haven Station repairs the hull.
  const stationD = dist(ship.x, ship.y, world.station.x, world.station.y);
  if (stationD < world.station.radius + 46 && speed < 60 && ship.hull < SHIP.hullMax) {
    ship.hull = Math.min(SHIP.hullMax, ship.hull + 14 * dt);
  }

  // Surveying.
  const { planet, gap } = nearestPlanet(world, ship.x, ship.y);
  world.scanTarget = null;
  world.scanHint = "";
  if (planet && !planet.scanned && gap < SHIP.scanRangeExtra) {
    world.scanTarget = planet;
    if (speed > SHIP.scanMaxSpeed) {
      world.scanHint = "Too fast to scan — brake (Space) and hold E.";
    } else if (input.scan) {
      planet.scanProgress += SHIP.scanRate * dt;
      if (planet.scanProgress >= 1) {
        planet.scanProgress = 1;
        planet.scanned = true;
        world.scannedCount += 1;
        world.data += planet.data;
        world.credits += planet.credits;
        log(world, `${planet.name} surveyed: ${planet.discovery}`);
        log(world, `+${planet.data} data, +${planet.credits} credits. (${world.scannedCount}/${GAME.winPlanets} planets)`);
        world.lastScanAt = world.time;
        world.waypoint = null;
      }
    } else {
      world.scanHint = `Hold E (or mouse) to survey ${planet.name}.`;
    }
  }

  // Win / lose.
  if (world.scannedCount >= GAME.winPlanets) {
    world.status = "won";
    world.score = missionScore(world);
    log(world, `All ${GAME.winPlanets} planets surveyed! Mission complete — score ${world.score}.`);
  } else if (ship.hull <= 0) {
    world.status = "lost";
    world.loseReason = "Hull destroyed by asteroids.";
  } else if (ship.fuel <= 0 && speed < 8 && starD > GAME.star.radius + 150) {
    world.status = "lost";
    world.loseReason = "Out of fuel, adrift in the dark.";
  }
}

// Deterministic summary of the sim state, for the Node smoke test.
export function stateDigest(world) {
  const parts = [
    world.time.toFixed(3),
    world.ship.x.toFixed(2), world.ship.y.toFixed(2),
    world.ship.vx.toFixed(2), world.ship.vy.toFixed(2),
    world.ship.fuel.toFixed(2), world.ship.hull.toFixed(2),
    world.scannedCount, world.data, world.credits,
    world.planets.map((p) => `${p.id}:${p.scanned ? 1 : 0}:${p.scanProgress.toFixed(3)}`).join(","),
    world.fuelCells.map((c) => (c.taken ? 1 : 0)).join(""),
    world.log.length,
  ];
  return parts.join("|");
}
