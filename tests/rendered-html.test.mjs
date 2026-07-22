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
  assert.match(html, /<title>阿婆嘅一日<\/title>/);
  assert.match(html, /綠燈趕路/);
  assert.match(html, /來電拆招/);
  assert.match(html, /太極雲手/);
  assert.match(html, /點心手快/);
  assert.match(html, /截小巴/);
  assert.match(html, /data-testid="pixel-level-taichi"/);
  assert.match(html, /data-testid="pixel-level-dimsum"/);
  assert.match(html, /data-testid="pixel-level-minibus"/);
  assert.match(html, /data-testid="pixel-level-crossing"/);
  assert.match(html, /data-testid="pixel-level-phone"/);
  assert.doesNotMatch(html, /公園 · 睇一次憑記憶畫|茶樓 · 開蓋記位置|街口 · 三段節奏判斷|斑馬線 · 按住與放手|客廳 · 快速來電判斷/);
  assert.doesNotMatch(html, /路線只示範一次，記住再完成|睇清四籠，合蓋後按點單搵|揚手、拍卡、上車前企穩|按住前進，放手企穩，趕上倒數|接家人、收騙徒線，關掉遮眼廣告/);
  assert.doesNotMatch(html, /粗像素版|PHASER 3|像素试玩版/);
  assert.doesNotMatch(html, /手绘版|手繪版|街市搶鮮|兩餸飯配對/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("keeps the legacy pixel URL compatible", async () => {
  const response = await render("/pixel");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>阿婆嘅一日<\/title>/);
  assert.match(html, /今日生活挑戰/);
  assert.match(html, /綠燈趕路/);
  assert.match(html, /來電拆招/);
  assert.match(html, /data-testid="pixel-level-crossing"/);
  assert.match(html, /data-testid="pixel-level-phone"/);
  assert.doesNotMatch(html, /粗像素版|PHASER 3|像素试玩版/);
  assert.doesNotMatch(html, /手绘版|手繪版/);
});

test("serves the independent embodied-life edition", async () => {
  const response = await render("/mirror");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>阿婆嘅一日 · 體感篇<\/title>/);
  assert.match(html, /香港生活體感/);
  assert.match(html, /起身企穩/);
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
  assert.doesNotMatch(html, /粗像素版|PHASER 3/);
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
  assert.match(games, /架車仲行緊，依家起身會失平衡/);
  assert.match(games, /沿途認站名、提早按鐘/);
  assert.match(games, /function PillGame/);
  assert.match(games, /const BLISTER_ROUNDS = 5/);
  assert.match(games, /makeBlisterSequence/);
  assert.match(games, /const oneWay = 1250 - round \* 85/);
  assert.match(games, /velocityY \+= 720 \* delta/);
  assert.match(games, /Math\.abs\(x - cupCenter\) <= 47/);
  assert.match(games, /power < sweetSpot\.start/);
  assert.match(games, /左右拖動藥杯接住/);
  assert.match(games, /五粒之中接到三粒就過關/);
  assert.match(games, /DeviceOrientationEvent/);
  assert.match(games, /OrientationEventApi\.requestPermission/);
  assert.match(games, /addEventListener\("deviceorientation", listener\)/);
  assert.match(games, /event\.gamma - tiltCenterRef\.current/);
  assert.match(games, /Math\.abs\(filteredTiltRef\.current\) < 2\.4/);
  assert.match(games, /setTimeout\(\(\) => \{[\s\S]*setOrientationStatus\("unavailable"\)[\s\S]*1500\)/);
  assert.match(games, /傾斜手機/);
  assert.match(games, /手指左右拖動/);
  assert.match(games, /void ensureOrientationPermission\(\)/);
  assert.match(games, /stage === "catch" && !cupDraggingRef\.current/);
  assert.doesNotMatch(games, /controlMode|chooseDragControl|enableTiltControl/);
  assert.doesNotMatch(experience, /[♥✓▶◀▲▼👁]/);
  assert.doesNotMatch(games, /[♥✓▶◀▲▼👁]/);
  assert.match(games, /aria-label="向左行"/);
  assert.match(games, /aria-label="向右行"/);
  assert.doesNotMatch(games, /PILL_DAYS|makeTabletTray|weekPillBox|capProgressRef|releaseShake|bottleCap/);
  assert.match(games, /實際服藥必須依照個人藥物標籤及醫護指示/);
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
  assert.match(mirrorStyles, /\.speedMeter i\{/);
  assert.match(mirrorStyles, /\.blisterStage\{/);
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

test("ships the coarse pixel character and five playable game scenes", async () => {
  const assets = ["apo-coarse-stand.png", "apo-coarse-walk.png", "apo-coarse-phone.png", "apo-coarse-win.png", "apo-coarse-lose.png", "apo-coarse-taichi.png", "apo-coarse-minibus.png", "apo-coarse-sleep.png", "taichi-bg.png", "dimsum-bg.png", "minibus-bg.png", "crossing-bg.png", "phone-bg.png", "stairs-bg.png", "balance-bedside-bg.png", "night-slippers.png", "night-cable.png", "night-rug.png", "night-puddle.png", "night-stool.png", "og.png"];
  await Promise.all(assets.map((asset) => access(new URL(`../public/pixel/${asset}`, import.meta.url))));
  const [gameSource, experienceSource, pixelStyles] = await Promise.all([
    readFile(new URL("../app/pixel/game/createPixelGame.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/pixel/PixelExperience.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/pixel/pixel.module.css", import.meta.url), "utf8"),
  ]);
  assert.match(experienceSource, /返回主頁/);
  assert.equal(experienceSource.match(/aria-hidden="true">▶/g)?.length, 5);
  assert.match(pixelStyles, /width:100dvw/);
  assert.match(pixelStyles, /height:100dvh/);
  assert.match(pixelStyles, /image-rendering:auto!important/);
  assert.match(gameSource, /class CrossingScene/);
  assert.match(gameSource, /class PhoneScene/);
  assert.match(gameSource, /class TaichiScene/);
  assert.match(gameSource, /class DimSumScene/);
  assert.match(gameSource, /class MinibusScene/);
  assert.match(gameSource, /beginDrawingPhase/);
  assert.match(gameSource, /路線已消失/);
  assert.match(gameSource, /closeLids/);
  assert.match(gameSource, /合蓋後再按點單搵出嚟/);
  assert.match(gameSource, /pathPointCount = 96/);
  assert.match(gameSource, /offPathSamples/);
  assert.match(gameSource, /generatePath\(variant: number, round: number\)/);
  assert.match(gameSource, /Phaser\.Utils\.Array\.Shuffle\(\[0, 1, 2, 3\]\)/);
  assert.match(gameSource, /Phaser\.Math\.FloatBetween/);
  assert.doesNotMatch(gameSource, /patternOrder/);
  assert.match(gameSource, /已到終點，放開滑鼠或手指先評分/);
  assert.doesNotMatch(gameSource, /this\.traceIndex >= this\.pathPointCount\) this\.endTrace\(\)/);
  assert.match(gameSource, /phaseElapsed >= 10_800 && !this\.tracing/);
  assert.equal(gameSource.match(/update\(_time: number, delta: number\)/g)?.length, 2);
  assert.match(gameSource, /const frameScale = delta \/ 100/);
  assert.doesNotMatch(gameSource, /delay: 60, loop: true, callback: \(\) => this\.step/);
  assert.doesNotMatch(gameSource, /delay: 100, loop: true, callback: \(\) => this\.step/);
  assert.match(gameSource, /Phaser\.Math\.Between\(Math\.ceil\(78 \+ zoneWidth \/ 2\)/);
  assert.match(gameSource, /const meterDurations = isCard \? \[1100, 880, 680\]/);
  assert.match(gameSource, /coarse-taichi/);
  assert.match(gameSource, /coarse-minibus/);
  assert.match(gameSource, /groundedCharacter/);
  assert.match(gameSource, /footOrigins: Record<string, number>/);
  assert.match(gameSource, /setOrigin\(0\.5, footOrigins\[key\] \?\? 0\.88\)/);
  assert.match(gameSource, /groundedCharacter\("coarse-taichi", 112, 660, 105, 172/);
  assert.match(gameSource, /groundedCharacter\("coarse-minibus", 215, 620, 168, 276/);
  assert.match(gameSource, /groundedCharacter\("coarse-walk", 50, 465, 78, 125/);
  assert.match(gameSource, /groundedCharacter\("coarse-phone", 72, 650, 92, 178/);
  assert.match(gameSource, /safeCalls = Phaser\.Utils\.Array\.Shuffle/);
  assert.match(gameSource, /scamCalls = Phaser\.Utils\.Array\.Shuffle/);
  assert.match(gameSource, /this\.calls = Phaser\.Utils\.Array\.Shuffle\(\[\.\.\.safeCalls, \.\.\.scamCalls\]\)/);
  assert.match(gameSource, /屋苑管理處/);
  assert.match(gameSource, /孫仔新號碼/);
  assert.doesNotMatch(gameSource, /PixelMarketScene|PixelTwoDishScene/);
  assert.match(gameSource, /pixelArt: true/);
  assert.match(gameSource, /RENDER_SCALE = window\.devicePixelRatio > 1 \? 2 : 1/);
  assert.match(gameSource, /TEXT_RESOLUTION = RENDER_SCALE \* 2/);
  assert.match(gameSource, /resolution: TEXT_RESOLUTION/);
  assert.match(gameSource, /FilterMode\.LINEAR/);
  assert.match(gameSource, /protected hud\(title: string\)/);
  assert.match(gameSource, /this\.label\(215, 37, title/);
  assert.doesNotMatch(gameSource, /togglePause|已暫停|rectangle\(396, 34, 40, 40/);
  assert.doesNotMatch(gameSource, /睇一次 · 憑記憶畫|開蓋睇 · 合蓋搵|認車 · 拍卡 · 企穩|按住行 · 放手企穩|接家人 · 收騙徒線/);
  assert.match(gameSource, /shake\(100, 0\.004\)/);
  assert.match(gameSource, /angle: 0\.35/);
  assert.match(gameSource, /width: 430 \* RENDER_SCALE/);
  assert.match(gameSource, /fps: \{ target: 60, min: 30, smoothStep: true \}/);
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
