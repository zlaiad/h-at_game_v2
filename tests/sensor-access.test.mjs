import assert from "node:assert/strict";
import test from "node:test";
import { probeSensorAccess, requestSensorAccess } from "../app/mirror/sensorAccess.ts";
import { startBalanceTilt } from "../app/mirror/balanceTilt.ts";

function device(orientationResult = "granted", motionResult = "granted") {
  const events = new Map(), requests = [], timers = new Map();
  let nextTimer = 0;
  const host = {
    isSecureContext: true,
    DeviceOrientationEvent: { requestPermission: async () => { requests.push("orientation"); return orientationResult; } },
    DeviceMotionEvent: { requestPermission: async () => { requests.push("motion"); return motionResult; } },
    screen: { orientation: { angle: 0 } },
    addEventListener: (name, fn) => { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(fn); },
    removeEventListener: (name, fn) => events.get(name)?.delete(fn),
    setTimeout: (fn) => { const id = ++nextTimer; timers.set(id, fn); return id; },
    clearTimeout: (id) => timers.delete(id),
    setInterval, clearInterval,
  };
  globalThis.window = host;
  return {
    host, requests, timers,
    emit: (name, value) => [...(events.get(name) ?? [])].forEach((fn) => fn(value)),
    listeners: () => [...events.values()].reduce((sum, set) => sum + set.size, 0),
  };
}

test("one grant is shared by balance, pills, and replays, with no repeat request", async () => {
  const d = device();
  let stop;
  try {
    stop = await startBalanceTilt(() => {}, () => {});
    assert.deepEqual(d.requests, ["orientation", "motion"]);
    stop(); stop = null;
    const pills = await probeSensorAccess();
    assert.deepEqual(pills, { orientation: true, motion: true });
    await requestSensorAccess();
    stop = await startBalanceTilt(() => {}, () => {}, await probeSensorAccess());
    assert.equal(d.requests.length, 2);
  } finally { stop?.(); delete globalThis.window; }
});

test("granting in pills first also enables balance without another permission prompt", async () => {
  const d = device("denied", "granted");
  let stop;
  try {
    await requestSensorAccess();
    const access = await probeSensorAccess();
    assert.deepEqual(access, { orientation: false, motion: true });
    stop = await startBalanceTilt(() => {}, () => {}, access);
    assert.equal(d.requests.length, 2);
  } finally { stop?.(); delete globalThis.window; }
});

test("after a reload, live readings prove prior access without requesting permission", async () => {
  const d = device();
  try {
    const pending = probeSensorAccess();
    d.emit("deviceorientation", { gamma: NaN, beta: 30 });
    assert.equal(d.listeners(), 2);
    d.emit("deviceorientation", { gamma: 0, beta: 30 });
    assert.deepEqual(await pending, { orientation: true, motion: false });
    assert.deepEqual(await probeSensorAccess(), { orientation: true, motion: false });
    assert.equal(d.requests.length, 0);
    assert.equal(d.listeners(), 0);
    assert.equal(d.timers.size, 0);
  } finally { delete globalThis.window; }
});

test("missing readings show the first-time prompt; cancellation removes probe listeners", async () => {
  const d = device();
  try {
    const pending = probeSensorAccess();
    [...d.timers.values()].forEach((fn) => fn());
    assert.equal((await pending).reason, "prompt");
    assert.equal(d.requests.length, 0);
    assert.equal(d.listeners(), 0);
    const controller = new AbortController();
    const abandoned = probeSensorAccess(controller.signal);
    controller.abort();
    assert.equal((await abandoned).reason, "cancelled");
    assert.equal(d.listeners(), 0);
    assert.equal(d.timers.size, 0);
  } finally { delete globalThis.window; }
});

test("concurrent permission calls deduplicate and denied requests do not become grants", async () => {
  const d = device("denied", "denied");
  try {
    const one = requestSensorAccess(), two = requestSensorAccess();
    assert.equal(one, two);
    assert.equal((await one).reason, "denied");
    assert.equal(d.requests.length, 2);
    const probe = probeSensorAccess();
    [...d.timers.values()].forEach((fn) => fn());
    assert.equal((await probe).reason, "prompt");
  } finally { delete globalThis.window; }
});
