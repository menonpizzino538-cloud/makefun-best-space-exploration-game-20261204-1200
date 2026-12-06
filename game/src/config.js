// Starlight Survey — tuning, palette, planet roster and flavour text.
// All art, names and numbers are original to this game. No network, no
// libraries: the whole game is plain canvas + WebAudio.
export const GAME = {
  title: "Starlight Survey",
  shipName: "SS Wayfinder",
  seed: 20261204,
  worldWidth: 2200,
  worldHeight: 1500,
  star: { x: 1100, y: 750, radius: 64 },
  missionParSeconds: 360,
  winPlanets: 6,
};

export const SHIP = {
  radius: 14,
  thrust: 240, // px / s^2
  boostMultiplier: 1.9,
  drag: 0.35, // 1 / s
  maxSpeed: 340,
  brake: 3.2, // extra drag while braking
  fuelMax: 100,
  fuelBurn: 4.5, // per second of thrust
  fuelBurnBoost: 13,
  fuelScoopRate: 12, // per second near the star
  fuelCellValue: 30,
  hullMax: 100,
  asteroidDamage: 8,
  invulnerableSeconds: 1.5,
  scanRangeExtra: 90,
  scanRate: 0.34, // progress per second while scanning
  scanMaxSpeed: 70, // must be slower than this to scan
};

export const PLANETS = [
  {
    id: "aurelia", name: "Aurelia", kind: "desert", color: "#e0a458",
    accent: "#8a5a2b", radius: 46, orbitR: 240, orbitSpeed: 0.021, startAngle: 0.6,
    data: 22, credits: 60,
    discovery: "Buried riverbeds under Aurelia's dunes — water ice, a colony's worth.",
  },
  {
    id: "brume", name: "Brume", kind: "ice", color: "#bcd8e8",
    accent: "#5d7f95", radius: 40, orbitR: 330, orbitSpeed: -0.016, startAngle: 2.4,
    data: 18, credits: 45,
    discovery: "Brume's frozen seas hide warm vents — and something moving beneath the ice.",
  },
  {
    id: "cinder", name: "Cinder", kind: "volcanic", color: "#d96a3f",
    accent: "#7e2f16", radius: 44, orbitR: 430, orbitSpeed: 0.013, startAngle: 4.1,
    data: 25, credits: 80,
    discovery: "Cinder's lava tubes are lined with crystal veins rich in rare metals.",
  },
  {
    id: "halcyon", name: "Halcyon", kind: "ocean", color: "#4fa8c9",
    accent: "#1f5f7d", radius: 52, orbitR: 530, orbitSpeed: -0.010, startAngle: 1.2,
    data: 28, credits: 90,
    discovery: "Halcyon is one endless ocean — and its reefs sing on the survey band.",
  },
  {
    id: "kestrel", name: "Kestrel", kind: "gas giant", color: "#c9a86a",
    accent: "#8a6d3b", radius: 58, orbitR: 630, orbitSpeed: 0.008, startAngle: 5.3,
    data: 20, credits: 55,
    discovery: "Kestrel's storms spin helium-3 into harvestable clouds.",
  },
  {
    id: "vireo", name: "Vireo", kind: "jungle", color: "#6fbf5a",
    accent: "#2f6b2a", radius: 42, orbitR: 720, orbitSpeed: -0.006, startAngle: 3.0,
    data: 24, credits: 70,
    discovery: "Vireo's canopy glows at night — bioluminescent forests, planet-wide.",
  },
];

export const STATION = {
  name: "Haven Station", orbitR: 170, orbitSpeed: 0.03, startAngle: 0.0, radius: 26,
};

export const ASTEROID_BELT = { inner: 468, outer: 505, count: 18 };
export const FUEL_CELLS = 8;

export const PALETTE = {
  spaceTop: "#050914",
  spaceBottom: "#0b1230",
  hudPanel: "rgba(6, 14, 30, 0.78)",
  hudBorder: "rgba(120, 180, 255, 0.35)",
  text: "#dfe9ff",
  dimText: "#8fa3c8",
  accent: "#ffd166",
  fuel: "#4fc3f7",
  hull: "#7ee081",
  danger: "#ff6b6b",
  data: "#c792ea",
  waypoint: "#ffd166",
};

export const TIPS = [
  "Thrust with WASD or arrows. Hold E (or mouse) near a planet to survey it.",
  "Slow down below 70 speed to scan — a fast flyby learns nothing.",
  "Skim the star to scoop fuel, or grab glowing fuel cells.",
  "Click anywhere to set an autopilot waypoint. Click a planet to fly to it.",
];
