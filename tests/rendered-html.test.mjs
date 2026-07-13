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

test("server-renders the playable game entry", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="zh-Hant">/);
  assert.match(html, /<title>阿婆嘅一日 · 全新手繪試玩版<\/title>/);
  assert.match(html, /街市搶鮮/);
  assert.match(html, /兩餸飯配對/);
  assert.match(html, /data-testid="level-market"/);
  assert.match(html, /data-testid="level-twodish"/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("keeps the original route and adds a separate pixel edition", async () => {
  const response = await render("/pixel");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>阿婆嘅一日 · 像素版<\/title>/);
  assert.match(html, /像素试玩版/);
  assert.match(html, /绿灯赶路/);
  assert.match(html, /来电拆招/);
  assert.match(html, /data-testid="pixel-level-crossing"/);
  assert.match(html, /data-testid="pixel-level-phone"/);
  assert.match(html, /href="\/"/);
});

test("ships the coarse pixel character and two replacement game scenes", async () => {
  const assets = ["apo-coarse-stand.png", "apo-coarse-walk.png", "apo-coarse-phone.png", "apo-coarse-win.png", "crossing-bg.png", "phone-bg.png", "og.png"];
  await Promise.all(assets.map((asset) => access(new URL(`../public/pixel/${asset}`, import.meta.url))));
  const gameSource = await readFile(new URL("../app/pixel/game/createPixelGame.ts", import.meta.url), "utf8");
  assert.match(gameSource, /class CrossingScene/);
  assert.match(gameSource, /class PhoneScene/);
  assert.doesNotMatch(gameSource, /PixelMarketScene|PixelTwoDishScene/);
  assert.match(gameSource, /pixelArt: true/);
});

test("ships the generated art and Phaser game layer", async () => {
  const [marketArt, riceArt, characterArt, socialArt, page, packageJson, gameSource] = await Promise.all([
    access(new URL("../public/market-bg.png", import.meta.url)),
    access(new URL("../public/twodish-bg.png", import.meta.url)),
    access(new URL("../public/apo-stand.png", import.meta.url)),
    access(new URL("../public/og.png", import.meta.url)),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../app/game/createGame.ts", import.meta.url), "utf8"),
  ]);
  assert.equal(marketArt, undefined);
  assert.equal(riceArt, undefined);
  assert.equal(characterArt, undefined);
  assert.equal(socialArt, undefined);
  assert.match(page, /<PhaserGame/);
  assert.match(packageJson, /"phaser"/);
  assert.match(gameSource, /class MarketScene/);
  assert.match(gameSource, /class TwoDishScene/);
  assert.match(packageJson, /"phaser": "3\.90\.0"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
