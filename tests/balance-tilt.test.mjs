import assert from "node:assert/strict";
import test from "node:test";
import { startBalanceTilt } from "../app/mirror/balanceTilt.ts";
import { sensorToGameDirection } from "../app/mirror/sensorAccess.ts";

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
    assert.equal(readings.at(-1), -0.5);
    assert.equal(Math.sign(readings.at(-1)), Math.sign(sensorToGameDirection(11)));
    listeners.get("deviceorientation")({ gamma: -44, beta: 30 });
    assert.equal(readings.at(-1), 1);
    const count = readings.length;
    listeners.get("deviceorientation")({ gamma: NaN, beta: 30 });
    assert.equal(readings.length, count);
    assert.equal(statuses.at(-1), "active");
    stop(); stop = null;
    assert.equal(listeners.size, 0);
    assert.equal(readings.at(-1), 0);
  } finally { stop?.(); delete globalThis.window; }
});

test("motion fallback reverses once, matching the cup sensor direction", async () => {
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
      assert.equal(Math.sign(readings.at(-1)), Math.sign(x));
      assert.equal(Math.sign(readings.at(-1)), Math.sign(sensorToGameDirection(-x) * 3.2));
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
