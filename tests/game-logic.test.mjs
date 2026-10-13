import assert from "node:assert/strict";
import test from "node:test";
import { readProgress, recordResult, totalScore, crossesCupRim, nextEyeStamina, balanceVelocity, registerWalkingTap, walkingSpeed } from "../app/mirror/gameLogic.ts";

test("total score sums each level's best score, including attempted failures, never replay attempts", () => {
  const ids = ["balance", "pills", "night"];
  assert.equal(totalScore({}, ids), 0);
  let progress = recordResult({}, "balance", 85.7, false);
  progress = recordResult(progress, "pills", 35, true);
  assert.equal(totalScore(progress, ids), 121);
  progress = recordResult(progress, "balance", 70, false);
  assert.equal(totalScore(progress, ids), 121);
  progress = recordResult(progress, "pills", 80, false);
  assert.equal(totalScore(progress, ids), 166);
  const restored = readProgress(JSON.stringify({ version: 1, levels: progress }), ids);
  assert.equal(totalScore(restored, ids), 166);
  assert.equal(totalScore(readProgress('{"version":1,"levels":{}}', ids), ids), 0);
});

test("ten-level total is an integer bounded to 1000; unknown or unplayed levels do not count", () => {
  const ids = Array.from({ length: 10 }, (_, i) => `level-${i}`);
  let progress = {};
  for (const id of ids) progress = recordResult(progress, id, 150, false);
  progress.extra = { experienced: true, passed: true, bestScore: 100 };
  assert.equal(totalScore(progress, [...ids, ids[0]]), 1000);
  progress[ids[0]] = { experienced: false, passed: false, bestScore: 100 };
  assert.equal(totalScore(progress, ids), 900);
  assert.equal(recordResult({}, "bad", NaN, true).bad.bestScore, 0);
  assert.equal(recordResult({}, "bad", -25, true).bad.bestScore, 0);
});

test("failed attempts count as experienced, never passed; later failures keep prior success", () => {
  const failed = recordResult({}, "pills", 40.2, true);
  assert.deepEqual(failed.pills, { experienced: true, passed: false, bestScore: 40 });
  const passed = recordResult(failed, "pills", 85.7, false);
  const retry = recordResult(passed, "pills", 25, true);
  assert.deepEqual(retry.pills, { experienced: true, passed: true, bestScore: 86 });
});

test("progress survives serialization; a reset persists an empty record", () => {
  const progress = recordResult({}, "pills", 80, false);
  assert.deepEqual(readProgress(JSON.stringify({ version: 1, levels: progress }), ["pills"]), progress);
  assert.deepEqual(readProgress(JSON.stringify({ version: 1, levels: {} }), ["pills"]), {});
});

test("invalid, obsolete, and unknown saved data is ignored", () => {
  for (const raw of [null, "broken", "null", '{"version":2}', '{"version":1,"levels":null}']) assert.deepEqual(readProgress(raw, ["pills"]), {});
  const raw = JSON.stringify({ version: 1, levels: { missing: { experienced: true, passed: true, bestScore: 80 }, pills: { experienced: true, passed: true, bestScore: "80" } } });
  assert.deepEqual(readProgress(raw, ["pills"]), {});
});

test("eye stamina exhausts exactly to zero and recovers when focus releases", () => {
  let stamina = 100;
  while (stamina > 0) stamina = nextEyeStamina(stamina, true);
  assert.equal(stamina, 0);
  for (let i = 0; i < 140; i++) stamina = nextEyeStamina(stamina, false);
  assert.equal(stamina, 100);
});

test("pill must cross the rim downwards, within the cup opening", () => {
  const cup = { x: 50, y: 100, halfWidth: 20 };
  assert.equal(crossesCupRim({ x: 50, y: 90 }, { x: 50, y: 110 }, cup), true);
  assert.equal(crossesCupRim({ x: 80, y: 90 }, { x: 80, y: 110 }, cup), false);
  assert.equal(crossesCupRim({ x: 50, y: 110 }, { x: 50, y: 120 }, cup), false);
  assert.equal(crossesCupRim({ x: 50, y: 110 }, { x: 50, y: 90 }, cup), false);
  assert.equal(crossesCupRim({ x: 0, y: 50 }, { x: 100, y: 150 }, cup), true);
});

test("balance adds tilt and touch to the existing independent body sway", () => {
  const sway = balanceVelocity(1.3, 0, 0);
  assert.notEqual(sway, 0);
  assert.ok(Math.abs(balanceVelocity(1.3, 0.5, -1) - (sway + 0.45 - 1.15)) < 1e-12);
  assert.equal(balanceVelocity(1.3, 100, 0), balanceVelocity(1.3, 1, 0));
  assert.ok(balanceVelocity(1.3, -1, 0) < sway);
});

test("tapping faster increases speed but never exceeds 115% of the old walking speed", () => {
  const regular = walkingSpeed({ lastTap: 1000, interval: 500 }, 1100, 100);
  const fast = walkingSpeed({ lastTap: 1000, interval: 250 }, 1100, 100);
  assert.ok(fast > regular);
  assert.equal(fast, 6.3 * 1.15);
  assert.equal(walkingSpeed({ lastTap: 1000, interval: 1 }, 1100, 100), fast);
  assert.equal(walkingSpeed({ lastTap: 1000, interval: 1 }, 1100, 20), 4.6 * 1.15);
});

test("one click or a long hold cannot keep walking; extra taps never queue up", () => {
  let rhythm = registerWalkingTap({ lastTap: -Infinity, interval: 500 }, 0);
  assert.ok(walkingSpeed(rhythm, 0, 100) > 0);
  assert.ok(walkingSpeed(rhythm, 600, 100) < walkingSpeed(rhythm, 100, 100));
  assert.equal(walkingSpeed(rhythm, 650, 100), 0);
  assert.equal(registerWalkingTap(rhythm, 10), rhythm);
  for (let time = 80; time <= 800; time += 80) rhythm = registerWalkingTap(rhythm, time);
  assert.equal(walkingSpeed(rhythm, 1450, 100), 0);
  assert.equal(registerWalkingTap(rhythm, 3000).interval, 500);
});

test("steady taps can reach the island, rest, and cross the second half", () => {
  let progress = 0, stamina = 100, rhythm = { lastTap: -Infinity, interval: 500 };
  let nextTap = 0;
  for (let time = 0; time < 21000; time += 10) {
    const green = time % 13000 < 8000;
    if (green && (time < 8000 ? progress < 47 : true) && time >= nextTap) {
      rhythm = registerWalkingTap(rhythm, time);
      nextTap = time + 330;
    }
    if (!green) {
      assert.ok(progress >= 46 && progress <= 54, `unsafe position ${progress}`);
      rhythm.lastTap = -Infinity;
    }
    const speed = green ? walkingSpeed(rhythm, time, stamina) : 0;
    progress += speed * 0.01;
    stamina = speed > 0 ? Math.max(0, stamina - 6 * speed / 6.3 * 0.01) : Math.min(100, stamina + 0.05);
    if (progress >= 100) break;
  }
  assert.ok(progress >= 100, `could not finish: ${progress}`);
});
