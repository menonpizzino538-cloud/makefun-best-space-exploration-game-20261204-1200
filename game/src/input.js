// Starlight Survey — keyboard + mouse input, kept as plain data for stepWorld.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    boost: false, brake: false, scan: false,
    waypoint: null, waypointSet: false,
    mouseDown: false,
  };

  const KEYMAP = {
    KeyW: "up", ArrowUp: "up",
    KeyS: "down", ArrowDown: "down",
    KeyA: "left", ArrowLeft: "left",
    KeyD: "right", ArrowRight: "right",
    ShiftLeft: "boost", ShiftRight: "boost",
    Space: "brake",
    KeyE: "scan",
  };

  function refresh() {
    input.up = keys.has("KeyW") || keys.has("ArrowUp");
    input.down = keys.has("KeyS") || keys.has("ArrowDown");
    input.left = keys.has("KeyA") || keys.has("ArrowLeft");
    input.right = keys.has("KeyD") || keys.has("ArrowRight");
    input.boost = keys.has("ShiftLeft") || keys.has("ShiftRight");
    input.brake = keys.has("Space");
    input.scan = keys.has("KeyE") || input.mouseDown;
  }

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);
    refresh();
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    refresh();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    input.mouseDown = false;
    refresh();
  });

  // Click = autopilot waypoint (world coords need the camera; main.js sets it).
  let toWorld = (cx, cy) => ({ x: cx, y: cy });
  canvas.addEventListener("mousedown", (e) => {
    input.mouseDown = true;
    refresh();
  });
  window.addEventListener("mouseup", () => {
    input.mouseDown = false;
    refresh();
  });
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.waypoint = toWorld(e.clientX - rect.left, e.clientY - rect.top);
    input.waypointSet = true;
  });

  return {
    input,
    setToWorld(fn) { toWorld = fn; },
    consumeWaypointSet() {
      const v = input.waypointSet;
      input.waypointSet = false;
      return v;
    },
    isDown(code) { return keys.has(code); },
  };
}
