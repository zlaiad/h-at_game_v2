export type PixelLevel = "market" | "twodish";

type MountOptions = {
  parent: HTMLElement;
  level: PixelLevel;
  onComplete: (score: number, note: string) => void;
};

const MARKET_SPOTS = [
  { id: "choy", mark: "菜", name: "菜心", x: 304, y: 210, width: 98, height: 76, color: 0x5aa96f },
  { id: "tomato", mark: "茄", name: "番茄", x: 224, y: 286, width: 82, height: 70, color: 0xd95b42 },
  { id: "eggplant", mark: "瓜", name: "茄子", x: 363, y: 286, width: 90, height: 70, color: 0x8f5c9b },
  { id: "fish", mark: "鱼", name: "鲜鱼", x: 205, y: 444, width: 286, height: 132, color: 0x73a9bd },
] as const;

const DISHES = [
  { id: "pork", mark: "肉", name: "咕噜肉" },
  { id: "egg", mark: "蛋", name: "蒸水蛋" },
  { id: "beef", mark: "牛", name: "豆角牛肉" },
  { id: "eggplant", mark: "茄", name: "鱼香茄子" },
  { id: "chicken", mark: "鸡", name: "豉油鸡" },
  { id: "choy", mark: "菜", name: "蒜蓉菜心" },
] as const;

export async function mountPixelGame({ parent, level, onComplete }: MountOptions) {
  const Phaser = (await import("phaser")).default;
  const FONT = '"PingFang TC", "Microsoft JhengHei", monospace';

  class PixelScene extends Phaser.Scene {
    protected score = 0;
    protected lives = 3;
    protected paused = false;
    protected finished = false;
    protected scoreText!: Phaser.GameObjects.Text;
    protected heartsText!: Phaser.GameObjects.Text;
    protected toastText!: Phaser.GameObjects.Text;
    private pauseLayer!: Phaser.GameObjects.Container;

    protected preloadAssets() {
      this.load.image("px-stand", "/pixel/apo-stand.png");
      this.load.image("px-reach", "/pixel/apo-reach.png");
      this.load.image("px-think", "/pixel/apo-think.png");
      this.load.image("px-market", "/pixel/market-bg.png");
      this.load.image("px-rice", "/pixel/twodish-bg.png");
    }

    protected addBackground(key: string) {
      return this.add.image(215, 380, key).setDisplaySize(507, 760).setDepth(-20);
    }

    protected addHud(title: string, subtitle: string) {
      this.add.rectangle(215, 37, 430, 74, 0x172529, 0.97).setDepth(90);
      this.add.rectangle(215, 73, 430, 5, 0xc5aa70).setDepth(91);
      this.heartsText = this.add.text(63, 16, "♥ × 3", { fontFamily: FONT, fontSize: "15px", color: "#ff705d", fontStyle: "bold", stroke: "#491e1b", strokeThickness: 3 }).setDepth(92);
      this.add.text(160, 12, subtitle, { fontFamily: FONT, fontSize: "9px", color: "#d8bd7d", fontStyle: "bold" }).setDepth(92);
      this.add.text(160, 29, title, { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", fontStyle: "bold" }).setDepth(92);
      this.scoreText = this.add.text(374, 22, "000", { fontFamily: FONT, fontSize: "20px", color: "#f0c95f", fontStyle: "bold" }).setOrigin(1, 0).setDepth(92);
      const pauseShadow = this.add.rectangle(404, 31, 33, 33, 0x080d0f).setDepth(92);
      const pause = this.add.rectangle(401, 28, 33, 33, 0x38464a).setStrokeStyle(3, 0xead392).setInteractive({ useHandCursor: true }).setDepth(93);
      const pauseText = this.add.text(401, 28, "Ⅱ", { fontFamily: "monospace", fontSize: "17px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5).setDepth(94);
      pause.on("pointerdown", () => this.togglePause());
      this.toastText = this.add.text(215, 718, "", { fontFamily: FONT, fontSize: "11px", color: "#fff0c7", backgroundColor: "#172529", padding: { x: 12, y: 8 }, fontStyle: "bold", align: "center", wordWrap: { width: 350 } }).setOrigin(0.5).setDepth(110);
      this.pauseLayer = this.add.container(215, 390).setDepth(130).setVisible(false);
      const shade = this.add.rectangle(0, 0, 430, 680, 0x071013, 0.78).setInteractive();
      const cardShadow = this.add.rectangle(6, 7, 270, 150, 0x080d0f);
      const card = this.add.rectangle(0, 0, 270, 150, 0xf4dfaa).setStrokeStyle(6, 0x172529);
      const heading = this.add.text(0, -28, "暂停中", { fontFamily: FONT, fontSize: "25px", color: "#172529", fontStyle: "bold" }).setOrigin(0.5);
      const hint = this.add.text(0, 18, "再按右上角继续", { fontFamily: FONT, fontSize: "11px", color: "#6c573c", fontStyle: "bold" }).setOrigin(0.5);
      this.pauseLayer.add([shade, cardShadow, card, heading, hint]);
      this.children.bringToTop(pauseShadow); this.children.bringToTop(pause); this.children.bringToTop(pauseText);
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
      this.tweens.add({ targets: this.scoreText, scale: 1.3, duration: 80, yoyo: true, ease: "Stepped" });
    }

    protected loseLife() {
      this.lives = Math.max(0, this.lives - 1);
      this.heartsText.setText(`♥ × ${this.lives}`);
      this.cameras.main.shake(150, 0.014);
      return this.lives;
    }

    protected toast(message: string, good = true) {
      this.toastText.setText(message).setBackgroundColor(good ? "#172529" : "#8e352f");
      this.tweens.killTweensOf(this.toastText);
      this.toastText.setScale(0.9).setAlpha(0.3);
      this.tweens.add({ targets: this.toastText, scale: 1, alpha: 1, duration: 100, ease: "Stepped" });
    }

    protected pixelBurst(x: number, y: number, color = 0xf0c95f) {
      const colors = [color, 0xfff0c7, 0xd95b42, 0x5aa96f];
      for (let index = 0; index < 14; index += 1) {
        const block = this.add.rectangle(x, y, 7, 7, colors[index % colors.length]).setDepth(120);
        const angle = (Math.PI * 2 * index) / 14;
        const distance = Phaser.Math.Between(34, 74);
        this.tweens.add({ targets: block, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, alpha: 0, duration: 360, ease: "Stepped", onComplete: () => block.destroy() });
      }
    }

    protected stamp(x: number, y: number, label: string, good = true) {
      const stamp = this.add.text(x, y, label, { fontFamily: FONT, fontSize: "16px", color: "#fff0c7", backgroundColor: good ? "#397c4f" : "#a43b35", padding: { x: 8, y: 5 }, fontStyle: "bold", stroke: "#172529", strokeThickness: 2 }).setOrigin(0.5).setDepth(125).setScale(1.7);
      this.tweens.add({ targets: stamp, scale: 1, duration: 110, ease: "Stepped", onComplete: () => this.tweens.add({ targets: stamp, y: y - 34, alpha: 0, delay: 220, duration: 260, onComplete: () => stamp.destroy() }) });
    }
  }

  class PixelMarketScene extends PixelScene {
    private targetIndex = 0;
    private collected = 0;
    private combo = 0;
    private seconds = 35;
    private targetText!: Phaser.GameObjects.Text;
    private progressText!: Phaser.GameObjects.Text;
    private timeText!: Phaser.GameObjects.Text;
    private tremorBars: Phaser.GameObjects.Rectangle[] = [];
    private spotFrames: Phaser.GameObjects.Rectangle[] = [];
    private order = [0, 3, 1, 2, 3, 0, 2, 1];

    constructor() { super("pixel-market"); }
    preload() { this.preloadAssets(); }
    create() {
      this.addBackground("px-market");
      this.add.rectangle(215, 430, 430, 660, 0x071013, 0.08).setDepth(-10);
      this.addHud("街市抢鲜", "同一鱼菜档 · 找物连击");
      this.drawMissionCard();
      this.drawHotspots();
      this.add.image(371, 620, "px-reach").setDisplaySize(145, 250).setDepth(48);
      this.toast("看清上方清单，在同一个摊档里点中食材");
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
      this.time.addEvent({ delay: 4000, loop: true, callback: () => this.raiseTremor() });
    }

    private current() { return MARKET_SPOTS[this.order[this.targetIndex]]; }

    private drawMissionCard() {
      this.add.rectangle(217, 127, 382, 86, 0x0a1114, 0.8).setDepth(35);
      this.add.rectangle(213, 123, 382, 86, 0xf2dda7, 0.97).setStrokeStyle(5, 0x172529).setDepth(36);
      this.add.text(37, 91, "• 今日清单", { fontFamily: FONT, fontSize: "10px", color: "#8e352f", fontStyle: "bold" }).setDepth(37);
      this.targetText = this.add.text(42, 112, "", { fontFamily: FONT, fontSize: "24px", color: "#172529", fontStyle: "bold" }).setDepth(37);
      this.progressText = this.add.text(42, 149, "入袋 0 / 8", { fontFamily: FONT, fontSize: "10px", color: "#5e573f", fontStyle: "bold" }).setDepth(37);
      this.timeText = this.add.text(386, 105, "35", { fontFamily: FONT, fontSize: "29px", color: "#bf4f3d", fontStyle: "bold" }).setOrigin(1, 0).setDepth(37);
      this.add.text(386, 143, "秒", { fontFamily: FONT, fontSize: "9px", color: "#172529", fontStyle: "bold" }).setOrigin(1, 0).setDepth(37);
      this.add.text(248, 151, "手震", { fontFamily: FONT, fontSize: "8px", color: "#172529", fontStyle: "bold" }).setDepth(37);
      for (let i = 0; i < 5; i += 1) this.tremorBars.push(this.add.rectangle(291 + i * 14, 158, 10, 12, i === 0 ? 0xefbe44 : 0x696b60).setStrokeStyle(2, 0x172529).setDepth(37));
      this.updateTarget();
    }

    private drawHotspots() {
      MARKET_SPOTS.forEach((spot, index) => {
        const frame = this.add.rectangle(spot.x, spot.y, spot.width, spot.height, spot.color, 0.06).setStrokeStyle(3, 0xffedb5, 0.72).setDepth(20).setInteractive({ useHandCursor: true });
        const shadow = this.add.rectangle(spot.x + 3, spot.y + spot.height / 2 - 7, 61, 25, 0x0b1114, 0.95).setDepth(21);
        const tag = this.add.rectangle(spot.x, spot.y + spot.height / 2 - 10, 61, 25, spot.color, 0.96).setStrokeStyle(3, 0x172529).setDepth(22);
        const label = this.add.text(spot.x, spot.y + spot.height / 2 - 10, `${spot.mark} ${spot.name}`, { fontFamily: FONT, fontSize: "9px", color: "#fff1c9", fontStyle: "bold" }).setOrigin(0.5).setDepth(23);
        frame.on("pointerdown", () => this.choose(index, frame));
        this.spotFrames.push(frame);
        if (index !== 3) this.tweens.add({ targets: [frame, shadow, tag, label], y: `+=${index % 2 ? 2 : -2}`, duration: 920 + index * 70, yoyo: true, repeat: -1, ease: "Stepped" });
      });
    }

    private updateTarget() {
      const target = this.current();
      this.targetText.setText(`${target.mark}  ${target.name}`);
      this.targetText.setColor(`#${target.color.toString(16).padStart(6, "0")}`);
    }

    private choose(index: number, frame: Phaser.GameObjects.Rectangle) {
      if (this.paused || this.finished) return;
      const target = this.current();
      if (MARKET_SPOTS[index].id === target.id) {
        this.combo += 1; this.collected += 1;
        this.addScore(85 + this.combo * 18);
        this.pixelBurst(frame.x, frame.y, target.color);
        this.stamp(frame.x, frame.y, this.combo > 1 ? `连击 ×${this.combo}` : "拣啱！");
        this.toast(`${target.name} 入袋，继续看清下一样`);
        this.progressText.setText(`入袋 ${this.collected} / 8`);
        this.targetIndex += 1;
        if (this.collected >= 8) this.finish(true); else this.updateTarget();
      } else {
        this.combo = 0; this.addScore(-35); this.stamp(frame.x, frame.y, "唔系呢样", false);
        this.toast(`清单写住 ${target.name}，再找找看`, false);
        if (this.loseLife() <= 0) this.finish(false);
      }
    }

    private raiseTremor() {
      if (this.paused || this.finished) return;
      const active = Math.min(5, 1 + Math.floor((35 - this.seconds) / 7));
      this.tremorBars.forEach((bar, index) => bar.setFillStyle(index < active ? 0xefbe44 : 0x696b60));
      if (active > 2) this.spotFrames.forEach((frame) => this.tweens.add({ targets: frame, x: frame.x + Phaser.Math.Between(-2, 2), duration: 80, yoyo: true, repeat: 2, ease: "Stepped" }));
    }

    private tick() {
      if (this.paused || this.finished) return;
      this.seconds -= 1; this.timeText.setText(String(this.seconds));
      if (this.seconds <= 8) this.timeText.setColor("#9b312d");
      if (this.seconds <= 0) this.finish(false);
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.time.removeAllEvents();
      const score = Math.min(100, Math.round(this.score / 10));
      this.time.delayedCall(420, () => onComplete(score, success ? "同一个摊档里，货品、价牌和人声同时抢注意力。视力下降或手震，会让简单买餸变成持续的辨认压力。" : "没完成不代表不懂买餸；当视线、手部稳定和时间压力叠在一起，熟悉的街市也会变难。"));
    }
  }

  class PixelTwoDishScene extends PixelScene {
    private rounds = 0;
    private combo = 0;
    private seconds = 45;
    private order: number[] = [];
    private selected: number[] = [];
    private accepting = false;
    private peekUsed = false;
    private orderText!: Phaser.GameObjects.Text;
    private roundText!: Phaser.GameObjects.Text;
    private timeText!: Phaser.GameObjects.Text;
    private peekButton!: Phaser.GameObjects.Container;
    private frames: Phaser.GameObjects.Rectangle[] = [];

    constructor() { super("pixel-twodish"); }
    preload() { this.preloadAssets(); }
    create() {
      this.addBackground("px-rice");
      this.addHud("两餸饭配对", "同一餐柜 · 两秒记忆");
      this.drawOrderCard();
      this.drawTrays();
      this.drawPeek();
      this.add.image(62, 630, "px-think").setDisplaySize(120, 230).setDepth(50);
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
      this.nextRound();
    }

    private drawOrderCard() {
      this.add.rectangle(216, 126, 382, 91, 0x071013, 0.8).setDepth(40);
      this.add.rectangle(212, 122, 382, 91, 0xf3dda5).setStrokeStyle(5, 0x172529).setDepth(41);
      this.add.text(36, 88, "• 外卖单 · 望两秒", { fontFamily: FONT, fontSize: "10px", color: "#8e352f", fontStyle: "bold" }).setDepth(42);
      this.orderText = this.add.text(212, 125, "", { fontFamily: FONT, fontSize: "16px", color: "#172529", fontStyle: "bold", align: "center", wordWrap: { width: 330 } }).setOrigin(0.5).setDepth(42);
      this.roundText = this.add.text(385, 88, "1 / 4", { fontFamily: FONT, fontSize: "9px", color: "#fff1c9", backgroundColor: "#b84e3c", padding: { x: 5, y: 3 }, fontStyle: "bold" }).setOrigin(1, 0).setDepth(42);
      this.timeText = this.add.text(37, 152, "45 秒", { fontFamily: FONT, fontSize: "9px", color: "#6a5b42", fontStyle: "bold" }).setDepth(42);
    }

    private drawTrays() {
      const positions = [[70, 335], [215, 335], [360, 335], [70, 430], [215, 430], [360, 430]];
      DISHES.forEach((dish, index) => {
        const [x, y] = positions[index];
        const frame = this.add.rectangle(x, y, 126, 78, 0xf7e8bd, 0.04).setStrokeStyle(4, 0xffedb5, 0.92).setDepth(20).setInteractive({ useHandCursor: true });
        const mark = this.add.text(x - 46, y - 28, dish.mark, { fontFamily: FONT, fontSize: "11px", color: "#fff1c9", backgroundColor: "#1f3b42", padding: { x: 5, y: 3 }, fontStyle: "bold" }).setOrigin(0.5).setDepth(22);
        const label = this.add.text(x, y + 48, dish.name, { fontFamily: FONT, fontSize: "9px", color: "#172529", backgroundColor: "#f7e8bd", padding: { x: 5, y: 3 }, fontStyle: "bold" }).setOrigin(0.5).setDepth(22);
        frame.on("pointerdown", () => this.select(index, frame));
        this.frames.push(frame);
        this.tweens.add({ targets: [mark, label], y: `+=${index % 2 ? 1 : -1}`, duration: 900 + index * 60, yoyo: true, repeat: -1, ease: "Stepped" });
      });
    }

    private drawPeek() {
      this.peekButton = this.add.container(316, 557).setDepth(60);
      const shadow = this.add.rectangle(4, 5, 166, 48, 0x0a1114);
      const button = this.add.rectangle(0, 0, 166, 48, 0xefc450).setStrokeStyle(4, 0x172529).setInteractive({ useHandCursor: true });
      const label = this.add.text(0, 0, "再望一眼  −60", { fontFamily: FONT, fontSize: "11px", color: "#172529", fontStyle: "bold" }).setOrigin(0.5);
      this.peekButton.add([shadow, button, label]);
      button.on("pointerdown", () => this.peek());
    }

    private makeOrder() {
      const first = Phaser.Math.Between(0, DISHES.length - 1);
      let second = Phaser.Math.Between(0, DISHES.length - 1);
      while (second === first) second = Phaser.Math.Between(0, DISHES.length - 1);
      return [first, second];
    }

    private nextRound() {
      if (this.finished) return;
      this.order = this.makeOrder(); this.selected = []; this.accepting = false; this.peekUsed = false;
      this.roundText.setText(`${this.rounds + 1} / 4`); this.peekButton.setAlpha(1);
      this.frames.forEach((frame) => frame.setStrokeStyle(4, 0xffedb5, 0.92).setFillStyle(0xf7e8bd, 0.04));
      this.showOrder(false);
    }

    private showOrder(peek: boolean) {
      const [a, b] = this.order.map((index) => DISHES[index]);
      this.orderText.setText(`${a.mark} ${a.name}  ＋  ${b.mark} ${b.name}`);
      this.toast(peek ? "再望一次，记实两样餸" : "订单两秒后会盖住，记低两样餸");
      this.time.delayedCall(peek ? 1200 : 2000, () => this.hideOrder());
    }

    private hideOrder() {
      if (this.finished) return;
      this.orderText.setText("订单盖住咗！\n在同一餐柜拣两餸");
      this.accepting = true; this.toast("点两格餸菜，次序不重要");
    }

    private peek() {
      if (this.paused || !this.accepting || this.peekUsed || this.selected.length) return;
      this.peekUsed = true; this.accepting = false; this.addScore(-60); this.peekButton.setAlpha(0.35); this.showOrder(true);
    }

    private select(index: number, frame: Phaser.GameObjects.Rectangle) {
      if (this.paused || !this.accepting || this.finished || this.selected.includes(index)) return;
      this.selected.push(index); frame.setStrokeStyle(6, 0xf0c95f, 1).setFillStyle(0xf0c95f, 0.2);
      this.pixelBurst(frame.x, frame.y); this.stamp(frame.x, frame.y, String(this.selected.length));
      if (this.selected.length === 2) this.time.delayedCall(170, () => this.check());
    }

    private check() {
      this.accepting = false;
      const correct = this.order.every((index) => this.selected.includes(index));
      if (correct) {
        this.combo += 1; this.rounds += 1; this.addScore(205 + this.combo * 32);
        this.pixelBurst(215, 250, 0xd95b42); this.stamp(215, 250, this.combo > 1 ? `记忆连击 ×${this.combo}` : "配啱晒！");
        if (this.rounds >= 4) this.finish(true); else this.time.delayedCall(650, () => this.nextRound());
      } else {
        this.combo = 0; this.addScore(-45); this.stamp(215, 250, "搭错餸", false); this.toast("不是这两格，订单会再出现", false);
        if (this.loseLife() <= 0) this.finish(false); else this.time.delayedCall(600, () => {
          this.selected = []; this.frames.forEach((entry) => entry.setStrokeStyle(4, 0xffedb5, 0.92).setFillStyle(0xf7e8bd, 0.04)); this.showOrder(true);
        });
      }
    }

    private tick() {
      if (this.paused || this.finished) return;
      this.seconds -= 1; this.timeText.setText(`${this.seconds} 秒`);
      if (this.seconds <= 0) this.finish(false);
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.accepting = false; this.time.removeAllEvents();
      const score = Math.min(100, Math.round(this.score / 10));
      this.time.delayedCall(450, () => onComplete(score, success ? "餐柜没有改变，但六格餸菜相似、订单停留时间短。短期记忆退化后，熟悉的选择也需要更多时间。" : "在嘈杂餐厅里记住两样餸并不总是容易。多给几秒和少一点催促，就能让选择从容很多。"));
    }
  }

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 430,
    height: 760,
    parent,
    backgroundColor: "#0b1518",
    render: { antialias: false, pixelArt: true, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: level === "market" ? PixelMarketScene : PixelTwoDishScene,
  };
  return new Phaser.Game(config);
}
