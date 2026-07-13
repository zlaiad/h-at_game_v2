export type PixelLevel = "taichi" | "dimsum" | "minibus" | "crossing" | "phone";

type MountOptions = {
  parent: HTMLElement;
  level: PixelLevel;
  onComplete: (score: number, note: string) => void;
};

const CALLS = [
  { caller: "女儿阿 May", clue: "今晚返嚟食饭", safe: true, number: "家人来电" },
  { caller: "银行保安部", clue: "立即讲出验证码", safe: false, number: "未知号码" },
  { caller: "社区中心", clue: "通知活动改期", safe: true, number: "已储存号码" },
  { caller: "快递客服", clue: "先付手续费取件", safe: false, number: "+852 未知号码" },
  { caller: "陈师奶", clue: "约你下星期饮茶", safe: true, number: "通讯录联系人" },
  { caller: "投资专家", clue: "保证稳赚不赔", safe: false, number: "网络来电" },
  { caller: "诊所姑娘", clue: "提醒星期四复诊", safe: true, number: "已储存号码" },
  { caller: "公安专线", clue: "转账配合调查", safe: false, number: "+86 未知号码" },
  { caller: "孙仔阿朗", clue: "问你电脑点样用", safe: true, number: "家人来电" },
  { caller: "奖品中心", clue: "交税先领取大奖", safe: false, number: "隐藏号码" },
] as const;

export async function mountPixelGame({ parent, level, onComplete }: MountOptions) {
  const Phaser = (await import("phaser")).default;
  const FONT = '"PingFang TC", "Microsoft JhengHei", monospace';
  const RENDER_SCALE = window.devicePixelRatio > 1 ? 2 : 1;
  const TEXT_RESOLUTION = RENDER_SCALE * 2;

  class CoarsePixelScene extends Phaser.Scene {
    protected score = 0;
    protected lives = 3;
    protected paused = false;
    protected finished = false;
    protected scoreText!: Phaser.GameObjects.Text;
    protected heartsText!: Phaser.GameObjects.Text;
    protected toastText!: Phaser.GameObjects.Text;
    private pauseLayer!: Phaser.GameObjects.Container;

    protected prepareViewport() {
      this.cameras.main.setZoom(RENDER_SCALE).centerOn(215, 380);
    }

    protected label(x: number, y: number, text: string | string[], style: Phaser.Types.GameObjects.Text.TextStyle) {
      const label = this.add.text(x, y, text, { ...style, resolution: TEXT_RESOLUTION });
      label.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      return label;
    }

    protected preloadAssets() {
      this.load.image("coarse-stand", "/pixel/apo-coarse-stand.png");
      this.load.image("coarse-walk", "/pixel/apo-coarse-walk.png");
      this.load.image("coarse-phone", "/pixel/apo-coarse-phone.png");
      this.load.image("coarse-win", "/pixel/apo-coarse-win.png");
      this.load.image("crossing-bg", "/pixel/crossing-bg.png");
      this.load.image("phone-bg", "/pixel/phone-bg.png");
      this.load.image("taichi-bg", "/pixel/taichi-bg.png");
      this.load.image("dimsum-bg", "/pixel/dimsum-bg.png");
      this.load.image("minibus-bg", "/pixel/minibus-bg.png");
    }

    protected background(key: string, fullScreen = false) {
      this.add.rectangle(215, 380, 430, 760, 0x1c638c).setDepth(-30);
      return fullScreen
        ? this.add.image(215, 380, key).setDisplaySize(430, 760).setDepth(-20)
        : this.add.image(215, 316, key).setDisplaySize(430, 484).setDepth(-20);
    }

    protected hud(title: string, kicker: string) {
      this.add.rectangle(215, 37, 430, 74, 0x162328, 0.98).setDepth(90);
      this.add.rectangle(215, 73, 430, 5, 0xc9ad6f).setDepth(91);
      this.heartsText = this.label(62, 18, "♥ × 3", { fontFamily: FONT, fontSize: "15px", color: "#ff705d", fontStyle: "bold", stroke: "#481d1b", strokeThickness: 3 }).setDepth(92);
      this.label(159, 10, kicker, { fontFamily: FONT, fontSize: "10px", color: "#e6cc8e", fontStyle: "bold" }).setDepth(92);
      this.label(159, 28, title, { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", fontStyle: "bold" }).setDepth(92);
      this.scoreText = this.label(374, 22, "000", { fontFamily: FONT, fontSize: "19px", color: "#f2c94c", fontStyle: "bold" }).setOrigin(1, 0).setDepth(92);
      const pause = this.add.rectangle(402, 29, 33, 33, 0x38474b).setStrokeStyle(3, 0xe9d18f).setInteractive({ useHandCursor: true }).setDepth(97);
      this.label(402, 29, "Ⅱ", { fontFamily: "monospace", fontSize: "17px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5).setDepth(98);
      pause.on("pointerdown", () => this.togglePause());
      this.toastText = this.label(215, 722, "", { fontFamily: FONT, fontSize: "11px", color: "#fff0c7", backgroundColor: "#162328", padding: { x: 13, y: 8 }, fontStyle: "bold", align: "center", wordWrap: { width: 360 } }).setOrigin(0.5).setDepth(120);
      this.pauseLayer = this.add.container(215, 390).setDepth(130).setVisible(false);
      const shade = this.add.rectangle(0, 0, 430, 680, 0x071013, 0.82).setInteractive();
      const shadow = this.add.rectangle(6, 7, 276, 145, 0x070c0f);
      const card = this.add.rectangle(0, 0, 276, 145, 0xf2dca5).setStrokeStyle(6, 0x162328);
      const heading = this.label(0, -25, "暂停中", { fontFamily: FONT, fontSize: "25px", color: "#162328", fontStyle: "bold" }).setOrigin(0.5);
      const hint = this.label(0, 20, "再按右上角继续", { fontFamily: FONT, fontSize: "10px", color: "#725b3d", fontStyle: "bold" }).setOrigin(0.5);
      this.pauseLayer.add([shade, shadow, card, heading, hint]);
      this.children.bringToTop(pause);
    }

    private togglePause() {
      if (this.finished) return;
      this.paused = !this.paused;
      this.pauseLayer.setVisible(this.paused);
      this.time.timeScale = this.paused ? 0 : 1;
      if (this.paused) this.tweens.pauseAll(); else this.tweens.resumeAll();
    }

    protected addScore(points: number) {
      this.score = Math.max(0, this.score + points);
      this.scoreText.setText(String(this.score).padStart(3, "0"));
      this.tweens.add({ targets: this.scoreText, scale: 1.28, duration: 80, yoyo: true, ease: "Stepped" });
    }

    protected loseLife() {
      this.lives = Math.max(0, this.lives - 1);
      this.heartsText.setText(`♥ × ${this.lives}`);
      this.cameras.main.shake(160, 0.016);
      return this.lives;
    }

    protected toast(message: string, good = true) {
      this.toastText.setText(message).setBackgroundColor(good ? "#162328" : "#92372f");
      this.tweens.killTweensOf(this.toastText);
      this.toastText.setScale(0.88).setAlpha(0.25);
      this.tweens.add({ targets: this.toastText, scale: 1, alpha: 1, duration: 100, ease: "Stepped" });
    }

    protected burst(x: number, y: number, color = 0xf2c94c) {
      const colors = [color, 0xfff0c7, 0xe45c43, 0x61a86b];
      for (let index = 0; index < 12; index += 1) {
        const block = this.add.rectangle(x, y, 8, 8, colors[index % colors.length]).setDepth(125);
        const angle = (Math.PI * 2 * index) / 12;
        const distance = Phaser.Math.Between(35, 76);
        this.tweens.add({ targets: block, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, alpha: 0, duration: 330, ease: "Stepped", onComplete: () => block.destroy() });
      }
    }

    protected stamp(x: number, y: number, label: string, good = true) {
      const stamp = this.label(x, y, label, { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", backgroundColor: good ? "#348052" : "#a43c34", padding: { x: 9, y: 6 }, fontStyle: "bold", stroke: "#162328", strokeThickness: 2 }).setOrigin(0.5).setDepth(128).setScale(1.7);
      this.tweens.add({ targets: stamp, scale: 1, duration: 90, ease: "Stepped", onComplete: () => this.tweens.add({ targets: stamp, y: y - 34, alpha: 0, delay: 220, duration: 240, onComplete: () => stamp.destroy() }) });
    }
  }

  class TaichiScene extends CoarsePixelScene {
    private round = 0;
    private tickIndex = 0;
    private closeTicks = 0;
    private totalTicks = 0;
    private tracing = false;
    private fingerX = 215;
    private fingerY = 380;
    private target!: Phaser.GameObjects.Arc;
    private finger!: Phaser.GameObjects.Arc;
    private pathGraphics!: Phaser.GameObjects.Graphics;
    private progressText!: Phaser.GameObjects.Text;
    private transitioning = false;

    constructor() { super("taichi"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("taichi-bg", true).setTint(0xd9e3d4);
      this.hud("太极云手", "跟住光点 · 慢慢画");
      this.add.rectangle(215, 111, 392, 55, 0xf2dca5, 0.96).setStrokeStyle(5, 0x162328).setDepth(30);
      this.progressText = this.label(35, 96, "动作 1 / 3", { fontFamily: FONT, fontSize: "14px", color: "#162328", fontStyle: "bold" }).setDepth(31);
      this.label(392, 96, "拖住", { fontFamily: FONT, fontSize: "12px", color: "#a43c34", fontStyle: "bold" }).setOrigin(1, 0).setDepth(31);
      this.pathGraphics = this.add.graphics().setDepth(32);
      this.target = this.add.circle(215, 350, 13, 0xf2c94c).setStrokeStyle(5, 0x162328).setDepth(35);
      this.finger = this.add.circle(215, 350, 9, 0x55b96f, 0.88).setStrokeStyle(3, 0xfff0c7).setDepth(36).setVisible(false);
      this.add.image(53, 545, "coarse-stand").setDisplaySize(86, 145).setDepth(33);
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => this.moveFinger(pointer, true));
      this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => { if (pointer.isDown) this.moveFinger(pointer, true); });
      this.input.on("pointerup", () => { this.tracing = false; this.finger.setVisible(false); });
      this.startRound();
      this.time.addEvent({ delay: 80, loop: true, callback: () => this.step() });
    }

    private pointAt(t: number) {
      if (this.round === 0) return { x: 82 + 270 * t, y: 340 + Math.sin(t * Math.PI * 2) * 64 };
      if (this.round === 1) return { x: 215 + Math.cos(Math.PI + t * Math.PI * 2) * 118, y: 350 + Math.sin(Math.PI + t * Math.PI * 2) * 104 };
      return { x: 215 + Math.sin(t * Math.PI * 2) * 132, y: 350 + Math.sin(t * Math.PI * 4) * 72 };
    }

    private drawPath() {
      this.pathGraphics.clear().lineStyle(9, 0x162328, 0.7);
      for (let index = 0; index <= 60; index += 1) {
        const point = this.pointAt(index / 60);
        if (index === 0) this.pathGraphics.moveTo(point.x, point.y); else this.pathGraphics.lineTo(point.x, point.y);
      }
      this.pathGraphics.strokePath().lineStyle(3, 0xffe19b, 0.9);
      for (let index = 0; index <= 60; index += 1) {
        const point = this.pointAt(index / 60);
        if (index === 0) this.pathGraphics.moveTo(point.x, point.y); else this.pathGraphics.lineTo(point.x, point.y);
      }
      this.pathGraphics.strokePath();
    }

    private moveFinger(pointer: Phaser.Input.Pointer, active: boolean) {
      if (this.paused || this.finished || this.transitioning || pointer.worldY < 145 || pointer.worldY > 555) return;
      this.tracing = active; this.fingerX = pointer.worldX; this.fingerY = pointer.worldY;
      this.finger.setPosition(this.fingerX, this.fingerY).setVisible(true);
    }

    private startRound() {
      this.tickIndex = 0; this.transitioning = false; this.tracing = false; this.finger.setVisible(false);
      this.progressText.setText(`动作 ${this.round + 1} / 3`);
      this.drawPath();
      const start = this.pointAt(0); this.target.setPosition(start.x, start.y).setVisible(true);
      this.toast(this.round === 0 ? "手指拖住绿色点，贴住黄色光点慢慢行" : "轨迹转弯了，关节反应会慢半拍");
    }

    private step() {
      if (this.paused || this.finished || this.transitioning) return;
      this.tickIndex += 1;
      const point = this.pointAt(Math.min(1, this.tickIndex / 100));
      this.target.setPosition(point.x, point.y);
      this.totalTicks += 1;
      if (this.tracing) {
        const distance = Phaser.Math.Distance.Between(this.fingerX, this.fingerY, point.x, point.y);
        if (distance <= 42) { this.closeTicks += 1; this.score += 3; }
        else if (distance <= 72) this.score += 1;
        this.scoreText.setText(String(this.score).padStart(3, "0"));
      }
      if (this.tickIndex >= 100) this.completeRound();
    }

    private completeRound() {
      this.transitioning = true; this.tracing = false; this.finger.setVisible(false); this.burst(this.target.x, this.target.y, 0xf2c94c);
      this.round += 1;
      if (this.round >= 3) this.finish(); else this.time.delayedCall(550, () => this.startRound());
    }

    private finish() {
      if (this.finished) return;
      this.finished = true; this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round((this.closeTicks / Math.max(1, this.totalTicks)) * 115));
      this.time.delayedCall(430, () => onComplete(normalized, "看似慢慢的太极，持续抬手、转腕和跟上节奏都需要关节协调。长者动作慢一点，往往是在寻找不痛又站得稳的位置。"));
    }
  }

  const DIM_SUM = ["虾饺", "烧卖", "叉烧包", "凤爪", "肠粉", "山竹牛肉", "隔夜挞", "贵价茶"];

  class DimSumScene extends CoarsePixelScene {
    private wave = 0;
    private targetDish = "";
    private progressText!: Phaser.GameObjects.Text;
    private targetText!: Phaser.GameObjects.Text;
    private baskets: Array<{ container: Phaser.GameObjects.Container; base: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text; dish: string; held: boolean; revealed: boolean; timer?: Phaser.Time.TimerEvent }> = [];
    private npcTimer?: Phaser.Time.TimerEvent;
    private transitioning = false;

    constructor() { super("dimsum"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("dimsum-bg", true).setTint(0xd4c6aa);
      this.hud("点心手快", "按住睇 · 松手夹");
      this.add.rectangle(215, 110, 392, 58, 0xf2dca5, 0.97).setStrokeStyle(5, 0x162328).setDepth(30);
      this.progressText = this.label(32, 91, "第 1 / 8 笼", { fontFamily: FONT, fontSize: "11px", color: "#72523c", fontStyle: "bold" }).setDepth(31);
      this.targetText = this.label(215, 116, "想食：虾饺", { fontFamily: FONT, fontSize: "19px", color: "#a43c34", fontStyle: "bold" }).setOrigin(0.5).setDepth(31);
      this.add.image(48, 576, "coarse-stand").setDisplaySize(82, 138).setDepth(34);
      this.nextWave();
    }

    private clearBaskets() {
      this.npcTimer?.remove(false);
      this.baskets.forEach((basket) => { basket.timer?.remove(false); basket.container.destroy(true); });
      this.baskets = [];
    }

    private nextWave() {
      if (this.finished) return;
      if (this.wave >= 8) { this.finish(true); return; }
      this.clearBaskets(); this.transitioning = false;
      const safeTargets = DIM_SUM.slice(0, 6);
      this.targetDish = safeTargets[this.wave % safeTargets.length];
      const others = Phaser.Utils.Array.Shuffle(DIM_SUM.filter((dish) => dish !== this.targetDish).slice());
      const options = Phaser.Utils.Array.Shuffle([this.targetDish, ...others.slice(0, 3)]);
      this.progressText.setText(`第 ${this.wave + 1} / 8 笼`); this.targetText.setText(`想食：${this.targetDish}`);
      const positions = [{ x: 118, y: 300 }, { x: 312, y: 300 }, { x: 118, y: 468 }, { x: 312, y: 468 }];
      options.forEach((dish, index) => this.makeBasket(positions[index].x, positions[index].y, dish));
      this.toast(this.wave === 0 ? "按住竹笼睇清楚，认啱先松手夹走" : "阿伯三秒后会落筷，睇清楚又要够快");
      this.npcTimer = this.time.delayedCall(3400, () => this.npcSteals());
    }

    private makeBasket(x: number, y: number, dish: string) {
      const container = this.add.container(x, y).setDepth(38);
      const shadow = this.add.ellipse(7, 12, 138, 82, 0x071013, 0.7);
      const base = this.add.circle(0, 0, 62, 0xc88b3e).setStrokeStyle(7, 0x39271d).setInteractive({ useHandCursor: true });
      const rim = this.add.circle(0, 0, 48, 0xe4b663).setStrokeStyle(4, 0x7a4a27);
      const label = this.label(0, 0, "按住\n睇清", { fontFamily: FONT, fontSize: "16px", color: "#3a281e", fontStyle: "bold", align: "center" }).setOrigin(0.5);
      container.add([shadow, base, rim, label]);
      const basket = { container, base, label, dish, held: false, revealed: false, timer: undefined as Phaser.Time.TimerEvent | undefined };
      this.baskets.push(basket);
      base.on("pointerdown", () => this.holdBasket(basket));
      base.on("pointerup", () => this.releaseBasket(basket));
      base.on("pointerupoutside", () => this.releaseBasket(basket));
    }

    private holdBasket(basket: (typeof this.baskets)[number]) {
      if (this.paused || this.finished || this.transitioning) return;
      basket.held = true; basket.base.setFillStyle(0xe8bd6d);
      basket.timer = this.time.delayedCall(420, () => {
        if (!basket.held || this.transitioning) return;
        basket.revealed = true; basket.label.setText(basket.dish).setColor(basket.dish === this.targetDish ? "#17623c" : "#7b332c");
      });
    }

    private releaseBasket(basket: (typeof this.baskets)[number]) {
      if (!basket.held || this.paused || this.finished || this.transitioning) return;
      basket.held = false; basket.timer?.remove(false); basket.base.setFillStyle(0xc88b3e);
      this.chooseBasket(basket);
    }

    private chooseBasket(basket: (typeof this.baskets)[number]) {
      this.transitioning = true; this.npcTimer?.remove(false);
      this.baskets.forEach((item) => item.label.setText(item.dish));
      const correct = basket.dish === this.targetDish;
      if (correct) {
        this.addScore(basket.revealed ? 220 : 120); this.burst(basket.container.x, basket.container.y); this.stamp(basket.container.x, basket.container.y - 80, basket.revealed ? "睇清先夹！" : "撞彩都中！");
      } else {
        this.stamp(basket.container.x, basket.container.y - 80, basket.revealed ? "夹错咗" : "未睇清！", false); this.toast(`陈太想食 ${this.targetDish}，你夹咗 ${basket.dish}`, false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
      }
      this.wave += 1; this.time.delayedCall(650, () => this.nextWave());
    }

    private npcSteals() {
      if (this.finished || this.transitioning) return;
      this.transitioning = true; this.stamp(215, 380, "阿伯夹走咗！", false); this.toast("等得太耐，点心车不会一直停在面前", false);
      if (this.loseLife() <= 0) { this.finish(false); return; }
      this.wave += 1; this.time.delayedCall(650, () => this.nextWave());
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.clearBaskets(); this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round(this.score / 16));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "当点心车不停、旁人又催着落筷时，看清食物和价钱都会变成竞速。视力慢一点，不代表长者选择慢，只是需要更近、更清楚。" : "看不清又怕被抢走，长者很容易在压力下拿错。把菜单做大、让点心车多停一会，已经能少很多狼狈。"));
    }
  }

  class MinibusScene extends CoarsePixelScene {
    private round = 0;
    private busIndex = 0;
    private stage: "bus" | "card" | "stop" = "bus";
    private statusText!: Phaser.GameObjects.Text;
    private activeBus?: Phaser.GameObjects.Container;
    private activeRoute = "";
    private stageObjects: Phaser.GameObjects.GameObject[] = [];
    private needle?: Phaser.GameObjects.Rectangle;
    private transitioning = false;
    private readonly routes = ["旺角", "北角", "观塘"];

    constructor() { super("minibus"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("minibus-bg", true).setTint(0xcbd3ce);
      this.hud("截小巴", "认车 · 拍卡 · 有落");
      this.add.rectangle(215, 110, 392, 58, 0xf2dca5, 0.97).setStrokeStyle(5, 0x162328).setDepth(30);
      this.statusText = this.label(215, 110, "第 1 程 · 等旺角车", { fontFamily: FONT, fontSize: "17px", color: "#162328", fontStyle: "bold" }).setOrigin(0.5).setDepth(31);
      this.add.image(48, 570, "coarse-stand").setDisplaySize(82, 138).setDepth(34);
      this.startBusStage();
    }

    private clearStage() {
      this.activeBus = undefined; this.needle = undefined;
      this.stageObjects.forEach((object) => { this.tweens.killTweensOf(object); object.destroy(); });
      this.stageObjects = [];
    }

    private makeButton(label: string, action: () => void) {
      const shadow = this.add.rectangle(229, 656, 292, 76, 0x071013).setDepth(50);
      const button = this.add.rectangle(215, 646, 292, 76, 0x3f9e58).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(51);
      const text = this.label(215, 646, label, { fontFamily: FONT, fontSize: "23px", color: "#fff0c7", fontStyle: "bold", stroke: "#245b36", strokeThickness: 3 }).setOrigin(0.5).setDepth(52);
      button.on("pointerdown", action); this.stageObjects.push(shadow, button, text);
    }

    private startBusStage() {
      this.clearStage(); this.stage = "bus"; this.transitioning = false; this.busIndex = 0;
      const target = this.routes[this.round]; this.statusText.setText(`第 ${this.round + 1} 程 · 等「${target}」`);
      const zone = this.add.rectangle(215, 330, 116, 108, 0xf2c94c, 0.15).setStrokeStyle(4, 0xf2c94c, 0.75).setDepth(36);
      this.stageObjects.push(zone);
      this.makeButton("见啱车就扬手！", () => this.flagBus()); this.spawnBus();
      this.toast("先看清目的地，再等小巴驶入黄色区域");
    }

    private spawnBus() {
      if (this.finished || this.stage !== "bus" || this.transitioning) return;
      if (this.activeBus) {
        this.tweens.killTweensOf(this.activeBus); this.activeBus.destroy(true);
        this.stageObjects = this.stageObjects.filter((object) => object !== this.activeBus);
      }
      const target = this.routes[this.round];
      this.activeRoute = this.busIndex % 3 === 1 ? target : this.routes[(this.round + 1 + this.busIndex) % this.routes.length];
      this.busIndex += 1;
      const bus = this.add.container(-95, 330).setDepth(38); this.activeBus = bus; this.stageObjects.push(bus);
      const shadow = this.add.rectangle(7, 9, 150, 82, 0x071013);
      const body = this.add.rectangle(0, 0, 150, 82, 0xe7d5a7).setStrokeStyle(6, 0x162328);
      const roof = this.add.rectangle(0, -35, 146, 18, 0xb84035).setStrokeStyle(4, 0x162328);
      const windowA = this.add.rectangle(-45, -8, 38, 29, 0x376273).setStrokeStyle(3, 0x162328);
      const windowB = this.add.rectangle(3, -8, 38, 29, 0x376273).setStrokeStyle(3, 0x162328);
      const route = this.label(48, 14, this.activeRoute, { fontFamily: FONT, fontSize: "15px", color: "#9c2f29", fontStyle: "bold", backgroundColor: "#fff0c7", padding: { x: 6, y: 3 } }).setOrigin(0.5);
      bus.add([shadow, body, roof, windowA, windowB, route]);
      this.tweens.add({ targets: bus, x: 525, duration: 2700, ease: "Linear", onComplete: () => {
        if (this.stage === "bus" && !this.transitioning) this.time.delayedCall(180, () => this.spawnBus());
      } });
    }

    private flagBus() {
      if (this.paused || this.finished || this.transitioning || this.stage !== "bus" || !this.activeBus) return;
      const inZone = this.activeBus.x >= 150 && this.activeBus.x <= 280;
      const correct = this.activeRoute === this.routes[this.round];
      if (inZone && correct) {
        this.transitioning = true; this.addScore(180); this.burst(215, 330); this.stamp(215, 250, "截到喇！");
        this.time.delayedCall(520, () => this.startMeterStage("card"));
      } else {
        this.stamp(215, 250, !inZone ? "太早／太迟" : "睇错目的地", false); this.toast(!inZone ? "小巴未驶入黄色等车位" : `呢架去 ${this.activeRoute}，唔系你要去嘅地方`, false);
        if (this.loseLife() <= 0) this.finish(false);
      }
    }

    private startMeterStage(stage: "card" | "stop") {
      this.clearStage(); this.stage = stage; this.transitioning = false;
      const isCard = stage === "card";
      this.statusText.setText(isCard ? `第 ${this.round + 1} 程 · 拍八达通` : `第 ${this.round + 1} 程 · 准备有落`);
      const panel = this.add.rectangle(215, 360, 352, 150, 0x142328, 0.94).setStrokeStyle(5, 0xd6bf80).setDepth(40);
      const track = this.add.rectangle(215, 385, 292, 34, 0x7f332f).setStrokeStyle(5, 0x071013).setDepth(41);
      const zoneX = isCard ? 215 : 302; const zoneWidth = isCard ? 86 : 66;
      const zone = this.add.rectangle(zoneX, 385, zoneWidth, 26, 0x55a96c).setDepth(42);
      this.needle = this.add.rectangle(72, 385, 9, 50, 0xfff0c7).setStrokeStyle(3, 0x162328).setDepth(43);
      const hint = this.label(215, 325, isCard ? "黄针入绿色区就拍卡" : "到站前入绿色区就喊", { fontFamily: FONT, fontSize: "15px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5).setDepth(43);
      this.stageObjects.push(panel, track, zone, this.needle, hint);
      this.tweens.add({ targets: this.needle, x: 358, duration: isCard ? 980 : 740, yoyo: true, repeat: -1, ease: "Linear" });
      this.makeButton(isCard ? "拍卡  嘟！" : "有落，唔该！", () => this.hitMeter());
      this.toast(isCard ? "手慢会挡住后面乘客，太急又会拍唔到" : "喊得太早会尴尬，太迟就坐过站");
    }

    private hitMeter() {
      if (this.paused || this.finished || this.transitioning || !this.needle) return;
      const success = this.stage === "card" ? this.needle.x >= 172 && this.needle.x <= 258 : this.needle.x >= 269 && this.needle.x <= 335;
      if (!success) {
        this.stamp(215, 285, this.stage === "card" ? "拍唔到" : "坐过站", false); this.toast("反应窗口很短，再稳住节奏试一次", false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
        this.transitioning = true; const retry = this.stage; this.time.delayedCall(500, () => this.startMeterStage(retry)); return;
      }
      this.transitioning = true; this.addScore(180); this.burst(this.needle.x, 385); this.stamp(215, 285, this.stage === "card" ? "嘟到！" : "落啱站！");
      if (this.stage === "card") this.time.delayedCall(520, () => this.startMeterStage("stop"));
      else {
        this.round += 1;
        if (this.round >= 3) this.time.delayedCall(520, () => this.finish(true)); else this.time.delayedCall(520, () => this.startBusStage());
      }
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.clearStage(); this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round(this.score / 16.2));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "看清小巴目的地、及时扬手、拍卡再喊有落，每一步都只给很短反应时间。对视力和动作较慢的长者，一程车其实是连续考试。" : "看错车牌或坐过站不一定是大意。字牌细、车辆快、车厢又催促时，给长者多几秒和更清楚的提示，会差很多。"));
    }
  }

  class CrossingScene extends CoarsePixelScene {
    private round = 0;
    private countdown = 17;
    private progress = 0;
    private strain = 28;
    private holding = false;
    private combo = 0;
    private walker!: Phaser.GameObjects.Image;
    private countdownText!: Phaser.GameObjects.Text;
    private roundText!: Phaser.GameObjects.Text;
    private progressFill!: Phaser.GameObjects.Rectangle;
    private strainNeedle!: Phaser.GameObjects.Rectangle;
    private walkButton!: Phaser.GameObjects.Rectangle;
    private walkLabel!: Phaser.GameObjects.Text;
    private durations = [17, 15, 13];
    private transitioning = false;

    constructor() { super("crossing"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("crossing-bg");
      this.hud("绿灯赶路", "按住行 · 松手站稳");
      this.drawStatus();
      this.walker = this.add.image(38, 470, "coarse-walk").setDisplaySize(105, 170).setDepth(35);
      this.drawControl();
      this.startRound();
      this.time.addEvent({ delay: 100, loop: true, callback: () => this.step() });
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
      this.input.keyboard?.on("keydown-SPACE", () => this.setWalking(true));
      this.input.keyboard?.on("keyup-SPACE", () => this.setWalking(false));
    }

    private drawStatus() {
      this.add.rectangle(215, 115, 398, 65, 0xf2dca5).setStrokeStyle(5, 0x162328).setDepth(30);
      this.roundText = this.label(34, 92, "第 1 / 3 次", { fontFamily: FONT, fontSize: "10px", color: "#7d4936", fontStyle: "bold" }).setDepth(31);
      this.label(34, 112, "赶喺绿灯内过到对面", { fontFamily: FONT, fontSize: "14px", color: "#162328", fontStyle: "bold" }).setDepth(31);
      this.countdownText = this.label(388, 91, "17", { fontFamily: FONT, fontSize: "32px", color: "#2d9c55", fontStyle: "bold", stroke: "#162328", strokeThickness: 3 }).setOrigin(1, 0).setDepth(31);
      this.add.rectangle(215, 156, 342, 15, 0x162328).setStrokeStyle(3, 0xf5e4b6).setDepth(30);
      this.progressFill = this.add.rectangle(45, 156, 0, 9, 0x55b96f).setOrigin(0, 0.5).setDepth(31);
    }

    private drawControl() {
      this.add.rectangle(215, 594, 354, 58, 0x101a1e).setStrokeStyle(4, 0xd9c387).setDepth(40);
      this.label(50, 568, "步伐稳定", { fontFamily: FONT, fontSize: "9px", color: "#fff0c7", fontStyle: "bold" }).setDepth(42);
      this.add.rectangle(215, 600, 294, 22, 0xa43c34).setStrokeStyle(4, 0x162328).setDepth(41);
      this.add.rectangle(188, 600, 150, 18, 0x54a767).setDepth(42);
      this.strainNeedle = this.add.rectangle(93, 600, 8, 30, 0xfff0c7).setStrokeStyle(2, 0x162328).setDepth(43);
      this.label(73, 615, "稳", { fontFamily: FONT, fontSize: "8px", color: "#fff0c7", fontStyle: "bold" }).setDepth(43);
      this.label(335, 615, "跌", { fontFamily: FONT, fontSize: "8px", color: "#fff0c7", fontStyle: "bold" }).setDepth(43);
      this.add.rectangle(220, 671, 306, 84, 0x0a1114).setDepth(40);
      this.walkButton = this.add.rectangle(215, 665, 306, 84, 0x3f9e58).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(41);
      this.walkLabel = this.label(215, 665, "按住行  ▶", { fontFamily: FONT, fontSize: "24px", color: "#fff0c7", fontStyle: "bold", stroke: "#245b36", strokeThickness: 3 }).setOrigin(0.5).setDepth(42);
      this.walkButton.on("pointerdown", () => this.setWalking(true));
      this.walkButton.on("pointerup", () => this.setWalking(false));
      this.walkButton.on("pointerout", () => this.setWalking(false));
    }

    private setWalking(value: boolean) {
      if (this.paused || this.finished || this.transitioning) return;
      this.holding = value;
      this.walkButton.setFillStyle(value ? 0x2d7d45 : 0x3f9e58);
      this.walkLabel.setText(value ? "行紧！松手站稳" : "按住行  ▶");
      this.walker.setTexture(value ? "coarse-walk" : "coarse-stand");
    }

    private startRound() {
      this.progress = 0; this.strain = 28; this.holding = false; this.transitioning = false;
      this.countdown = this.durations[this.round];
      this.roundText.setText(`第 ${this.round + 1} / 3 次`);
      this.countdownText.setText(String(this.countdown)).setColor("#2d9c55");
      this.walker?.setPosition(38, 470).setTexture("coarse-stand");
      this.progressFill?.setDisplaySize(0, 9);
      this.toast(this.round === 0 ? "按住绿色按钮前进；步伐太晃就松手休息" : "绿灯时间短咗，留意稳定条！");
    }

    private step() {
      if (this.paused || this.finished || this.transitioning) return;
      if (this.holding) {
        this.progress = Math.min(100, this.progress + 1.25);
        this.strain = Math.min(100, this.strain + 2.25);
        if (this.strain >= 22 && this.strain <= 78) this.addScore(1);
      } else this.strain = Math.max(8, this.strain - 3.5);
      this.progressFill.setDisplaySize(3.42 * this.progress, 9);
      this.strainNeedle.x = 68 + this.strain * 2.94;
      this.walker.x = 35 + this.progress * 3.48;
      this.walker.y = 470 + (this.holding ? (Math.floor(this.progress / 3) % 2) * 3 : 0);
      if (this.strain >= 98) this.stumble();
      if (this.progress >= 100) this.crossed();
    }

    private stumble() {
      this.holding = false; this.strain = 48; this.progress = Math.max(0, this.progress - 11); this.combo = 0;
      this.setWalking(false); this.stamp(this.walker.x, 405, "企唔稳！", false); this.toast("行得太急，松手让步伐回到绿色", false);
      if (this.loseLife() <= 0) this.finish(false);
    }

    private crossed() {
      if (this.finished) return;
      this.holding = false; this.transitioning = true; this.combo += 1; this.addScore(230 + this.countdown * 10 + this.combo * 25);
      this.burst(370, 445, 0x55b96f); this.stamp(330, 395, this.countdown >= 3 ? "赶得切！" : "最后一秒！");
      this.round += 1;
      if (this.round >= 3) this.finish(true); else this.time.delayedCall(700, () => this.startRound());
    }

    private tick() {
      if (this.paused || this.finished || this.transitioning) return;
      this.countdown -= 1; this.countdownText.setText(String(Math.max(0, this.countdown)));
      if (this.countdown <= 5) this.countdownText.setColor("#df5441");
      if (this.countdown <= 0 && this.progress < 100) {
        this.holding = false; this.transitioning = true; this.stamp(215, 390, "转红灯！", false); this.toast("绿灯完咗，陈太仲未过到对面", false);
        if (this.loseLife() <= 0) this.finish(false); else {
          this.round += 1;
          if (this.round >= 3) this.finish(false); else this.time.delayedCall(650, () => this.startRound());
        }
      }
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.holding = false; this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round(this.score / 12));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "绿灯倒数不会因为步伐慢而暂停。对需要站稳、休息或推购物车的长者，短短一条斑马线也是速度与安全的拉扯。" : "赶不上绿灯不等于不守规则。倒数太短、路面压力和身体稳定性叠在一起，会让过马路变成冒险。"));
    }
  }

  class PhoneScene extends CoarsePixelScene {
    private callIndex = 0;
    private callSeconds = 5;
    private combo = 0;
    private callerText!: Phaser.GameObjects.Text;
    private clueText!: Phaser.GameObjects.Text;
    private numberText!: Phaser.GameObjects.Text;
    private timerText!: Phaser.GameObjects.Text;
    private progressText!: Phaser.GameObjects.Text;
    private phoneBody!: Phaser.GameObjects.Container;
    private popup!: Phaser.GameObjects.Container;
    private blocked = false;
    private transitioning = false;

    constructor() { super("phone"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("phone-bg");
      this.hud("来电拆招", "接家人 · 挂骗局");
      this.drawProgress();
      this.drawPhone();
      this.drawButtons();
      this.add.image(62, 622, "coarse-phone").setDisplaySize(112, 225).setDepth(45);
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
      this.nextCall();
    }

    private drawProgress() {
      this.add.rectangle(215, 101, 394, 43, 0xf2dca5).setStrokeStyle(5, 0x162328).setDepth(35);
      this.progressText = this.label(35, 90, "来电 1 / 10", { fontFamily: FONT, fontSize: "12px", color: "#162328", fontStyle: "bold" }).setDepth(36);
      this.timerText = this.label(389, 86, "5", { fontFamily: FONT, fontSize: "23px", color: "#bd4b3c", fontStyle: "bold" }).setOrigin(1, 0).setDepth(36);
    }

    private drawPhone() {
      this.phoneBody = this.add.container(235, 326).setDepth(40);
      const shadow = this.add.rectangle(8, 9, 252, 350, 0x071013);
      const shell = this.add.rectangle(0, 0, 252, 350, 0x263238).setStrokeStyle(7, 0x11191c);
      const screen = this.add.rectangle(0, -7, 218, 292, 0xdce9e5).setStrokeStyle(5, 0x10181b);
      const speaker = this.add.rectangle(0, -164, 52, 7, 0x10181b);
      const avatar = this.add.circle(0, -84, 39, 0x6f9aa7).setStrokeStyle(5, 0x162328);
      const head = this.add.circle(0, -92, 13, 0xf0b27d);
      const shoulders = this.add.rectangle(0, -64, 45, 19, 0x397c4f);
      this.callerText = this.label(0, -28, "", { fontFamily: FONT, fontSize: "22px", color: "#162328", fontStyle: "bold", align: "center", wordWrap: { width: 194 } }).setOrigin(0.5);
      this.numberText = this.label(0, 6, "", { fontFamily: FONT, fontSize: "11px", color: "#465958", fontStyle: "bold", align: "center" }).setOrigin(0.5);
      const cluePlate = this.add.rectangle(0, 65, 188, 68, 0xfff1c9).setStrokeStyle(4, 0x162328);
      this.clueText = this.label(0, 65, "", { fontFamily: FONT, fontSize: "15px", color: "#8d362f", fontStyle: "bold", align: "center", wordWrap: { width: 174 } }).setOrigin(0.5);
      this.phoneBody.add([shadow, shell, screen, speaker, avatar, head, shoulders, this.callerText, this.numberText, cluePlate, this.clueText]);
      this.popup = this.add.container(240, 330).setDepth(70).setVisible(false);
      const popShadow = this.add.rectangle(6, 7, 230, 145, 0x071013);
      const popCard = this.add.rectangle(0, 0, 230, 145, 0xffe5a6).setStrokeStyle(6, 0xa43c34);
      this.label(240, 285, "", { fontFamily: FONT, fontSize: "1px" });
      const badge = this.label(0, -35, "限时大奖！", { fontFamily: FONT, fontSize: "18px", color: "#a43c34", fontStyle: "bold" }).setOrigin(0.5);
      const copy = this.label(0, 12, "点这里免费领取\n（广告遮住来电）", { fontFamily: FONT, fontSize: "11px", color: "#5c4935", fontStyle: "bold", align: "center" }).setOrigin(0.5);
      const close = this.add.rectangle(95, -57, 31, 31, 0xa43c34).setStrokeStyle(4, 0x162328).setInteractive({ useHandCursor: true });
      const closeText = this.label(95, -57, "×", { fontFamily: FONT, fontSize: "20px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5);
      this.popup.add([popShadow, popCard, badge, copy, close, closeText]);
      close.on("pointerdown", () => this.closePopup());
    }

    private drawButtons() {
      this.add.rectangle(201, 624, 112, 72, 0x071013).setDepth(40);
      const reject = this.add.rectangle(197, 619, 112, 72, 0xd94d40).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(41);
      this.label(197, 619, "挂断\n骗局", { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", fontStyle: "bold", align: "center" }).setOrigin(0.5).setDepth(42);
      this.add.rectangle(337, 624, 112, 72, 0x071013).setDepth(40);
      const accept = this.add.rectangle(333, 619, 112, 72, 0x3f9e58).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(41);
      this.label(333, 619, "接听\n熟人", { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", fontStyle: "bold", align: "center" }).setOrigin(0.5).setDepth(42);
      reject.on("pointerdown", () => this.answer(false));
      accept.on("pointerdown", () => this.answer(true));
    }

    private current() { return CALLS[this.callIndex]; }

    private nextCall() {
      if (this.finished) return;
      const call = this.current();
      this.callSeconds = 5; this.blocked = false; this.transitioning = false;
      this.progressText.setText(`来电 ${this.callIndex + 1} / ${CALLS.length}`);
      this.timerText.setText("5");
      this.callerText.setText(call.caller); this.clueText.setText(call.clue); this.numberText.setText(call.number);
      this.popup.setVisible(false);
      this.phoneBody.setAngle(-1);
      this.tweens.add({ targets: this.phoneBody, angle: 1, duration: 80, yoyo: true, repeat: 5, ease: "Stepped" });
      if (this.callIndex === 2 || this.callIndex === 5 || this.callIndex === 8) {
        this.blocked = true; this.popup.setVisible(true); this.toast("广告遮住来电资料，先点右上角 ×");
      } else this.toast("看清来电人和说话内容，再决定接还是挂");
    }

    private closePopup() {
      if (this.paused || this.finished || !this.blocked) return;
      this.blocked = false; this.popup.setVisible(false); this.addScore(25); this.burst(335, 273, 0xf2c94c); this.toast("广告关掉了，快看清楚来电");
    }

    private answer(accept: boolean) {
      if (this.paused || this.finished || this.transitioning) return;
      if (this.blocked) { this.stamp(235, 520, "先关广告", false); return; }
      const call = this.current();
      const correct = accept === call.safe;
      if (correct) {
        this.combo += 1; this.addScore(100 + this.combo * 18 + this.callSeconds * 8);
        this.burst(235, 330, accept ? 0x3f9e58 : 0xd94d40); this.stamp(235, 500, this.combo > 1 ? `连中 ×${this.combo}` : "判断啱！");
      } else {
        this.combo = 0; this.addScore(-45); this.stamp(235, 500, call.safe ? "挂错熟人" : "接咗骗局", false);
        this.toast(call.safe ? "这是已储存的熟人来电" : `危险提示：${call.clue}`, false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
      }
      this.transitioning = true; this.callIndex += 1;
      if (this.callIndex >= CALLS.length) this.finish(true); else this.time.delayedCall(480, () => this.nextCall());
    }

    private tick() {
      if (this.paused || this.finished || this.transitioning) return;
      this.callSeconds -= 1; this.timerText.setText(String(Math.max(0, this.callSeconds)));
      if (this.callSeconds <= 0) {
        const call = this.current(); this.combo = 0; this.stamp(235, 500, "来电错过", false); this.toast(`来不及判断：${call.clue}`, false);
        this.transitioning = true;
        if (this.loseLife() <= 0) this.finish(false); else {
          this.callIndex += 1;
          if (this.callIndex >= CALLS.length) this.finish(false); else this.time.delayedCall(420, () => this.nextCall());
        }
      }
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.time.removeAllEvents(); this.popup.setVisible(false);
      const normalized = Math.min(100, Math.round(this.score / 13));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "诈骗来电会借助紧迫语气、陌生号码和遮眼广告抢走判断时间。把验证码和转账要求当成红灯，能替家人多守一道门。" : "字细、弹窗多、来电又急时，任何人都可能按错。与其责怪长者，不如教会一起看号码、看要求、慢一点决定。"));
    }
  }

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 430 * RENDER_SCALE,
    height: 760 * RENDER_SCALE,
    parent,
    backgroundColor: "#10232b",
    render: { antialias: false, pixelArt: true, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: {
      taichi: TaichiScene,
      dimsum: DimSumScene,
      minibus: MinibusScene,
      crossing: CrossingScene,
      phone: PhoneScene,
    }[level],
  };
  return new Phaser.Game(config);
}
