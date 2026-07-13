import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the coarse pixel edition at the root URL", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="zh-Hant">/);
  assert.match(html, /<title>阿婆嘅一日 · 粗像素版<\/title>/);
  assert.match(html, /绿灯赶路/);
  assert.match(html, /来电拆招/);
  assert.match(html, /太极云手/);
  assert.match(html, /点心手快/);
  assert.match(html, /截小巴/);
  assert.match(html, /data-testid="pixel-level-taichi"/);
  assert.match(html, /data-testid="pixel-level-dimsum"/);
  assert.match(html, /data-testid="pixel-level-minibus"/);
  assert.match(html, /data-testid="pixel-level-crossing"/);
  assert.match(html, /data-testid="pixel-level-phone"/);
  assert.doesNotMatch(html, /手绘版|手繪版|街市搶鮮|兩餸飯配對/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("keeps the legacy pixel URL compatible", async () => {
  const response = await render("/pixel");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>阿婆嘅一日 · 像素版<\/title>/);
  assert.match(html, /粗像素版/);
  assert.match(html, /绿灯赶路/);
  assert.match(html, /来电拆招/);
  assert.match(html, /data-testid="pixel-level-crossing"/);
  assert.match(html, /data-testid="pixel-level-phone"/);
  assert.doesNotMatch(html, /手绘版|手繪版/);
});

test("ships the coarse pixel character and five playable game scenes", async () => {
  const assets = ["apo-coarse-stand.png", "apo-coarse-walk.png", "apo-coarse-phone.png", "apo-coarse-win.png", "taichi-bg.png", "dimsum-bg.png", "minibus-bg.png", "crossing-bg.png", "phone-bg.png", "og.png"];
  await Promise.all(assets.map((asset) => access(new URL(`../public/pixel/${asset}`, import.meta.url))));
  const gameSource = await readFile(new URL("../app/pixel/game/createPixelGame.ts", import.meta.url), "utf8");
  assert.match(gameSource, /class CrossingScene/);
  assert.match(gameSource, /class PhoneScene/);
  assert.match(gameSource, /class TaichiScene/);
  assert.match(gameSource, /class DimSumScene/);
  assert.match(gameSource, /class MinibusScene/);
  assert.doesNotMatch(gameSource, /PixelMarketScene|PixelTwoDishScene/);
  assert.match(gameSource, /pixelArt: true/);
  assert.match(gameSource, /RENDER_SCALE = window\.devicePixelRatio > 1 \? 2 : 1/);
  assert.match(gameSource, /TEXT_RESOLUTION = RENDER_SCALE \* 2/);
  assert.match(gameSource, /resolution: TEXT_RESOLUTION/);
  assert.match(gameSource, /FilterMode\.LINEAR/);
  assert.match(gameSource, /width: 430 \* RENDER_SCALE/);
});

test("root imports only the pixel experience and Phaser 3", async () => {
  const [page, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.match(page, /<PixelExperience/);
  assert.match(packageJson, /"phaser"/);
  assert.match(packageJson, /"phaser": "3\.90\.0"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
