import assert from "node:assert/strict";
import test from "node:test";
import { startBalanceTilt } from "../app/mirror/balanceTilt.ts";
import { orientationToGameTilt, motionToGameTilt, sensorScreenAngle } from "../app/mirror/sensorAccess.ts";

// Fixed physical-direction expectations, not derived from the implementation:
// portrait right tilt = positive gamma and negative support acceleration x.
const rightTiltFixtures = [
  { angle: 0, gamma: 12, beta: 0, x: -2, y: 0 },
  { angle: 90, gamma: 0, beta: 12, x: 0, y: 2 },
  { angle: 180, gamma: -12, beta: 0, x: 2, y: 0 },
  { angle: 270, gamma: 0, beta: -12, x: 0, y: -2 },
  { angle: -90, gamma: 0, beta: -12, x: 0, y: -2 },
];

test("both sensor sources move screen-right/left in every screen rotation", () => {
  for (const f of rightTiltFixtures) {
    for (const direction of [-1, 1]) {
      const orientation = orientationToGameTilt(f.gamma * direction, f.beta * direction, f.angle);
      const motion = motionToGameTilt(f.x * direction, f.y * direction, f.angle);
      assert.equal(Math.sign(orientation), direction, `orientation at ${f.angle}`);
      assert.equal(Math.sign(motion), direction, `motion at ${f.angle}`);
      // The cup adds the filtered reading to its X position, never subtracts it.
      const cupX = 50 + Math.max(-1, Math.min(1, orientation / 15)) * 58 / 60;
      assert.equal(Math.sign(cupX - 50), direction);
    }
  }
});

test("balance listener uses the same screen mapping through rotation changes", async () => {
  const listeners = new Map();
  const readings = [];
  globalThis.window = {
    isSecureContext: true,
    screen: { orientation: { angle: 0 } },
    addEventListener: (name, listener) => listeners.set(name, listener),
    removeEventListener: (name) => listeners.delete(name),
    setInterval, clearInterval,
  };
  let stop;
  try {
    stop = await startBalanceTilt(v => readings.push(v), () => {}, { orientation: true, motion: false });
    for (const f of rightTiltFixtures) {
      window.screen.orientation.angle = f.angle;
      for (const direction of [-1, 1]) {
        listeners.get("deviceorientation")({ gamma: f.gamma * direction, beta: f.beta * direction });
        assert.equal(Math.sign(readings.at(-1)), direction, `listener at ${f.angle}`);
      }
    }
  } finally { stop?.(); delete globalThis.window; }
});

test("screen angle supports modern APIs and legacy iOS window.orientation", () => {
  try {
    globalThis.window = { screen: { orientation: { angle: 90 } }, orientation: -90 };
    assert.equal(sensorScreenAngle(), 90);
    globalThis.window = { screen: {}, orientation: -90 };
    assert.equal(sensorScreenAngle(), -90);
    globalThis.window = { screen: {} };
    assert.equal(sensorScreenAngle(), 0);
  } finally { delete globalThis.window; }
});

test("sensor permissions, readings and cleanup work with iOS-style APIs", async () => {
  const listeners = new Map();
  const statuses = [], readings = [], requested = [];
  globalThis.window = {
    isSecureContext: true,
    DeviceOrientationEvent: { requestPermission: async () => { requested.push("orientation"); return "granted"; } },
    DeviceMotionEvent: { requestPermission: async () => { requested.push("motion"); return "granted"; } },
    screen: { orientation: { angle: 0 } },
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
    setInterval, clearInterval,
  };
  let stop;
  try {
    stop = await startBalanceTilt((value) => readings.push(value), (value) => statuses.push(value));
    assert.deepEqual(requested, ["orientation", "motion"]);
    listeners.get("deviceorientation")({ gamma: 11, beta: 30 });
    assert.equal(readings.at(-1), 0.5, "right tilt must move the cursor right");
    listeners.get("deviceorientation")({ gamma: -44, beta: 30 });
    assert.equal(readings.at(-1), -1, "left tilt must move the cursor left");
    const count = readings.length;
    listeners.get("deviceorientation")({ gamma: NaN, beta: 30 });
    assert.equal(readings.length, count);
    assert.equal(statuses.at(-1), "active");
    stop(); stop = null;
    assert.equal(listeners.size, 0);
    assert.equal(readings.at(-1), 0);
  } finally { stop?.(); delete globalThis.window; }
});

test("motion fallback converts support acceleration into left/right movement", async () => {
  const listeners = new Map();
  const readings = [];
  globalThis.window = {
    isSecureContext: true,
    screen: { orientation: { angle: 0 } },
    addEventListener: (name, callback) => listeners.set(name, callback),
    removeEventListener: (name) => listeners.delete(name),
    setInterval, clearInterval,
  };
  let stop;
  try {
    stop = await startBalanceTilt((value) => readings.push(value), () => {}, { orientation: false, motion: true });
    for (const x of [-2, 2]) {
      listeners.get("devicemotion")({ accelerationIncludingGravity: { x, y: 0 } });
      assert.equal(Math.sign(readings.at(-1)), -Math.sign(x));
      assert.equal(Math.sign(readings.at(-1)), Math.sign(motionToGameTilt(x, 0, 0) * 3.2));
    }
  } finally { stop?.(); delete globalThis.window; }
});

test("permission refusal and insecure pages leave touch controls available without listeners", async () => {
  for (const secure of [true, false]) {
    const statuses = [];
    globalThis.window = {
      isSecureContext: secure,
      DeviceOrientationEvent: { requestPermission: async () => "denied" },
      addEventListener: () => assert.fail("no listener expected"),
    };
    try {
      const stop = await startBalanceTilt(() => assert.fail("no reading expected"), (status) => statuses.push(status));
      assert.equal(statuses.at(-1), secure ? "denied" : "unavailable");
      stop();
    } finally { delete globalThis.window; }
  }
});
