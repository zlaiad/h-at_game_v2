import assert from "node:assert/strict";
import test from "node:test";
import { readProgress, recordResult, crossesCupRim, nextEyeStamina } from "../app/mirror/gameLogic.ts";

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
