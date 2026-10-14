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

async function assertMirrorPage(pathname) {
  const response = await render(pathname);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html lang="zh-Hant">/);
  assert.match(html, /<title>阿婆嘅一日 · 體感篇<\/title>/);
  assert.match(html, /香港長者生活體驗/);
  assert.match(html, /data-testid="home-total-score"/);
  assert.doesNotMatch(html, /十段香港生活時光|香港生活體感|totalScoreDisplay/);
  assert.match(html, /起身企穩/);
  assert.match(html, /總積分/);
  assert.doesNotMatch(html, /查看積分|各關積分/);
  assert.doesNotMatch(html, /唔係做唔到，只係每一步都更費力|進度儲存喺呢部裝置/);
  assert.match(html, /睇清醫院藥袋/);
  assert.match(html, /截綠色小巴/);
  assert.match(html, /安全島分段過路/);
  assert.match(html, /街市買餸找續/);
  assert.match(html, /公立醫院覆診/);
  assert.match(html, /舊樓行樓梯/);
  assert.match(html, /猜猜我是誰/);
  assert.match(html, /按時食降壓藥/);
  assert.match(html, /摸黑去洗手間/);
  assert.match(html, /data-testid="mirror-level-balance"/);
  assert.match(html, /data-testid="mirror-level-scam"/);
  assert.match(html, /data-testid="mirror-level-market"/);
  assert.match(html, /data-testid="mirror-level-pills"/);
  assert.match(html, /data-testid="mirror-level-night"/);
  assert.equal(html.match(/data-testid="mirror-level-/g)?.length, 10);
  assert.doesNotMatch(html, /樂悠咭|拍樂悠咭/);
  assert.doesNotMatch(html, /記住三樣嘢|聽清覆診時間|跟上晨運節奏|穿針引線|覆一個短訊|接到視像電話/);
  assert.doesNotMatch(html, /粗像素版|PHASER 3|今日生活挑戰|太極雲手|點心手快|來電拆招/);
  return html;
}

test("serves the embodied-life edition at the root URL", async () => {
  await assertMirrorPage("/");
});

test("keeps the mirror URL as an alias", async () => {
  await assertMirrorPage("/mirror");
});

test("removes the legacy five-challenge route", async () => {
  const response = await render("/pixel");
  assert.equal(response.status, 404);
});

test("keeps the ten Hong Kong scenes and local interactions", async () => {
  const [experience, games, mirrorStyles] = await Promise.all([
    readFile(new URL("../app/mirror/MirrorExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/mirror/HongKongGames.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/mirror/mirror.module.css", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(experience, /樂悠咭|拍樂悠咭/);
  assert.match(experience, /防騙易 18222/);
  assert.match(games, /function MinibusGame/);
  assert.doesNotMatch(games, /拍樂悠咭|cardTapped/);
  assert.match(games, /const MINIBUS_STOPS = \["沙田圍", "博康邨", "車公廟", "港鐵站"\]/);
  assert.match(games, /下一站就係港鐵站，依家要按鐘/);
  assert.match(games, /下一站顯示港鐵站時按鐘/);
  assert.match(games, /className=\{s\.destinationPanel\}/);
  assert.match(games, /s\.targetStop/);
  assert.match(games, /s\.bellReady/);
  assert.match(games, /stop === MINIBUS_STOPS\.length - 1 \? 4000 : 2200/);
  assert.match(games, /架車仲行緊，依家起身會失平衡/);
  assert.match(games, /車速條清空後再按/);
  assert.match(games, /架車已停 · 起身落車/);
  assert.match(games, /className=\{s\.standFeedback\}/);
  assert.match(games, /沿途認站名、提早按鐘/);
  assert.match(games, /function PillGame/);
  assert.match(games, /const BLISTER_ROUNDS = 5/);
  assert.match(games, /makeBlisterSequence/);
  assert.match(games, /const oneWay = 1250 - round \* 85/);
  assert.match(games, /velocityY \+= 720 \* delta/);
  assert.match(games, /crossesCupRim\(previousPosition/);
  assert.match(games, /power < sweetSpot\.start/);
  assert.match(games, /傾斜或拖動藥杯/);
  assert.match(games, /接到三粒過關/);
  assert.match(games, /DeviceOrientationEvent/);
  assert.match(games, /DeviceMotionEvent/);
  assert.match(games, /await requestSensorAccess\(\)/);
  assert.match(games, /probeSensorAccess\(controller\.signal\)/);
  assert.match(experience, /probeSensorAccess\(controller\.signal\)/);
  assert.doesNotMatch(games, /\.requestPermission\(/);
  assert.match(games, /addEventListener\("deviceorientation", orientationListener\)/);
  assert.match(games, /addEventListener\("devicemotion", motionListener\)/);
  assert.match(games, /const offset = clamp\(rawValue \* gain, -20, 20\)/);
  assert.match(games, /applyReading\("orientation", orientationToGameTilt\(event\.gamma, event\.beta, sensorScreenAngle\(\)\), 1\)/);
  assert.match(games, /applyReading\("motion", motionToGameTilt\(gravity\.x, gravity\.y, sensorScreenAngle\(\)\), 3\.2\)/);
  assert.doesNotMatch(games, /sensorToGameDirection/);
  assert.match(games, /Math\.abs\(filteredTiltRef\.current\) < 2\.4/);
  assert.match(games, /setTimeout\(\(\) => \{[\s\S]*setOrientationStatus\("unsupported"\)[\s\S]*2500\)/);
  assert.match(games, /傾斜或拖動藥杯/);
  assert.match(games, /await ensureOrientationPermission\(\)/);
  assert.match(games, /重力：開/);
  assert.match(games, /重力：連接中/);
  assert.match(games, /className=\{s\.sensorBadge\}/);
  assert.match(games, /sensorPromptOpen/);
  assert.match(games, /開啟重力感應/);
  assert.match(games, /允許並開始/);
  assert.doesNotMatch(games, /tiltCenterRef|校準/);
  assert.doesNotMatch(games, /重力感應已啟用 · 傾斜／拖動/);
  assert.match(games, /if \(!cupDraggingRef\.current\)/);
  assert.doesNotMatch(games, /stage === "catch" && !cupDraggingRef\.current/);
  assert.doesNotMatch(games, /stage !== "catch" \|\| !cupDraggingRef\.current/);
  assert.doesNotMatch(games, /controlMode|chooseDragControl|enableTiltControl/);
  assert.doesNotMatch(experience, /[♥✓▶◀▲▼👁]/);
  assert.doesNotMatch(games, /[♥✓▶◀▲▼👁]/);
  assert.match(games, /aria-label="向左行"/);
  assert.match(games, /aria-label="向右行"/);
  assert.doesNotMatch(games, /PILL_DAYS|makeTabletTray|weekPillBox|capProgressRef|releaseShake|bottleCap/);
  assert.match(games, /實際服藥請依照藥物標籤及醫護指示/);
  assert.match(games, /排隊易/);
  assert.match(games, /升降機維修/);
  assert.match(games, /kind: "coin"/);
  assert.match(games, /label: "50¢"/);
  assert.match(games, /pose="sleep"/);
  assert.match(games, /className=\{s\.stairsBackdrop\}/);
  assert.match(games, /const STAIR_ROUTE = \[/);
  assert.match(games, /lastBpmPaintRef\.current >= 100/);
  assert.match(games, /floorTimerRef\.current = setTimeout/);
  assert.doesNotMatch(games, /stairWindow|stairFlight|stairRail/);
  assert.match(games, /nightFacingRight/);
  assert.match(games, /night-slippers\.png/);
  assert.match(games, /night-cable\.png/);
  assert.match(games, /night-rug\.png/);
  assert.match(games, /night-puddle\.png/);
  assert.match(games, /night-stool\.png/);
  assert.match(games, /捲起嘅地毯邊/);
  assert.doesNotMatch(games, /門檻|雜物/);
  assert.doesNotMatch(games, /className=\{s\.groceryBags\}/);
  assert.match(experience, /setPointerCapture/);
  assert.match(experience, /left: `\$\{8 \+ progress \* 0\.84\}%`/);
  assert.match(experience, /Math\.min\(100, progressRef\.current \+ speed \* delta\)/);
  assert.match(experience, /可繼續或停低/);
  assert.match(experience, /s\.staminaMeter/);
  assert.doesNotMatch(experience, /phaseRef|redSeenAtIslandRef|activatedRef/);
  assert.match(experience, /className=\{s\.homeFrame\}/);
  assert.match(experience, /choicePressed/);
  assert.match(experience, /score: Math\.round\(debrief\.score\)/);
  assert.match(experience, /result\.outcome === "failure" \? "lose" : "win"/);
  assert.equal(experience.match(/outcome: "failure"/g)?.length, 3);
  assert.equal(games.match(/outcome: "failure"/g)?.length, 4);
  assert.match(mirrorStyles, /\.moneyCoin\{/);
  assert.match(mirrorStyles, /\.kioskShaded \.kioskScreen/);
  assert.match(mirrorStyles, /mix-blend-mode:screen;opacity:\.76/);
  assert.match(mirrorStyles, /\.homeFrame:after/);
  assert.match(mirrorStyles, /clip-path:polygon\(31% 0,69% 0,100% 100%,0 100%\)/);
  assert.match(mirrorStyles, /\.crossingPhase\{/);
  assert.match(mirrorStyles, /\.roadStage:before,\.roadStage:after\{display:none\}/);
  assert.match(mirrorStyles, /\.staminaMeter i\{width:100%;transform-origin:left center/);
  assert.match(mirrorStyles, /url\('\/pixel\/stairs-bg\.png'\)/);
  assert.match(mirrorStyles, /\.stairMover\{[^}]*width:120px;height:180px/);
  assert.match(mirrorStyles, /url\('\/pixel\/balance-bedside-bg\.png'\)/);
  assert.match(mirrorStyles, /\.nightObstacle\{/);
  assert.match(mirrorStyles, /\.journeyPanel,\.stopPanel\{/);
  assert.match(mirrorStyles, /\.destinationPanel\{/);
  assert.match(mirrorStyles, /\.bellReady\{/);
  assert.match(mirrorStyles, /\.stopGuide\{/);
  assert.match(mirrorStyles, /\.standButton\[data-ready="true"\]/);
  assert.match(mirrorStyles, /\.standFeedback\{/);
  assert.match(mirrorStyles, /\.speedMeter i\{/);
  assert.match(mirrorStyles, /\.blisterStage\{/);
  assert.match(mirrorStyles, /\.sensorPermission\{/);
  assert.match(mirrorStyles, /\.forceMeter\{/);
  assert.match(mirrorStyles, /\.blisterPack\{/);
  assert.match(mirrorStyles, /\.flyingPill\{/);
  assert.match(mirrorStyles, /\.movingMedicineCup\{/);
  assert.match(mirrorStyles, /-webkit-touch-callout:none/);
  assert.match(mirrorStyles, /\.controlGlyphUp\{/);
  assert.match(mirrorStyles, /\.controlGlyphLeft\{/);
  assert.match(mirrorStyles, /\.blisterPack\{[^}]*width:min\(258px,calc\(100% - 32px\)\)[^}]*transform:translateX\(-50%\) rotate\(-2deg\)/);
  assert.match(mirrorStyles, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(mirrorStyles, /\.sensorControls\{|\.sensorControlActive\{/);
  assert.match(mirrorStyles, /@keyframes activeBlister/);
  assert.doesNotMatch(mirrorStyles, /\.pillPlanStage\{|\.weekPillBox\{|\.pillBottle\{|pillBottleShake/);
  assert.doesNotMatch(mirrorStyles, /\.nightStage>i\{/);
  assert.match(mirrorStyles, /translate3d\(calc\(var\(--stair-x\) - 50%\),var\(--stair-y\),0\)/);
  assert.match(mirrorStyles, /will-change:transform/);
  assert.doesNotMatch(experience, /function BottleGame|function PopupGame/);
});

test("ships the artwork required by the embodied-life edition", async () => {
  const assets = ["apo-coarse-stand.png", "apo-coarse-walk.png", "apo-coarse-phone.png", "apo-coarse-win.png", "apo-coarse-lose.png", "apo-coarse-minibus.png", "apo-coarse-sleep.png", "dimsum-bg.png", "minibus-bg.png", "crossing-bg.png", "phone-bg.png", "stairs-bg.png", "balance-bedside-bg.png", "night-slippers.png", "night-cable.png", "night-rug.png", "night-puddle.png", "night-stool.png", "og.png"];
  await Promise.all(assets.map((asset) => access(new URL(`../public/pixel/${asset}`, import.meta.url))));
});

test("keeps only the mirror experience and its required runtime", async () => {
  const [page, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);
  assert.match(page, /<MirrorExperience/);
  assert.doesNotMatch(page, /PixelExperience/);
  assert.match(packageJson, /"name": "apo-one-day-mirror"/);
  assert.match(packageJson, /"dev:lan":/);
  assert.match(packageJson, /"tunnel:https":/);
  assert.doesNotMatch(packageJson, /"phaser"/);
  assert.doesNotMatch(packageJson, /drizzle|tailwind/);
  await assert.rejects(access(new URL("../app/pixel", import.meta.url)));
  await assert.rejects(access(new URL("../app/chatgpt-auth.ts", import.meta.url)));
  await assert.rejects(access(new URL("../db", import.meta.url)));
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});
