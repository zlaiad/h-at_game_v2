import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the playable game entry", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="zh-Hant">/);
  assert.match(html, /<title>阿婆嘅一日 · 試玩版<\/title>/);
  assert.match(html, /截小巴三連擊/);
  assert.match(html, /茶樓點心爭奪戰/);
  assert.match(html, /data-testid="level-minibus"/);
  assert.match(html, /data-testid="level-dimsum"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("ships the generated art and Phaser game layer", async () => {
  const [gameArt, socialArt, page, packageJson, gameSource] = await Promise.all([
    access(new URL("../public/game-scenes.png", import.meta.url)),
    access(new URL("../public/og.png", import.meta.url)),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../app/game/createGame.ts", import.meta.url), "utf8"),
  ]);
  assert.equal(gameArt, undefined);
  assert.equal(socialArt, undefined);
  assert.match(page, /<PhaserGame/);
  assert.match(packageJson, /"phaser"/);
  assert.match(gameSource, /class MinibusScene/);
  assert.match(gameSource, /class DimSumScene/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
