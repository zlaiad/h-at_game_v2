export type GameLevel = "market" | "twodish";

type MountOptions = {
  parent: HTMLElement;
  level: GameLevel;
  onComplete: (score: number, note: string) => void;
};

const MARKET_ITEMS = [
  { id: "choy", mark: "菜", name: "菜心", color: 0x3d8b68 },
  { id: "fish", mark: "魚", name: "鮮魚", color: 0x5f91a5 },
  { id: "tomato", mark: "茄", name: "番茄", color: 0xd9583b },
  { id: "pork", mark: "肉", name: "瘦肉", color: 0xb76b73 },
] as const;

const DISHES = [
  { id: "fish", mark: "魚", name: "豉汁蒸魚" },
  { id: "veg", mark: "菜", name: "蒜蓉菜心" },
  { id: "tofu", mark: "腐", name: "紅燒豆腐" },
  { id: "beef", mark: "牛", name: "薯仔炆牛肉" },
  { id: "egg", mark: "蛋", name: "番茄炒蛋" },
  { id: "pork", mark: "豬", name: "咕嚕肉" },
] as const;

export async function mountPhaserGame({ parent, level, onComplete }: MountOptions) {
  const Phaser = (await import("phaser")).default;
  const FONT = '"PingFang TC", "Microsoft JhengHei", sans-serif';

  class PaperScene extends Phaser.Scene {
    protected score = 0;
    protected scoreText!: Phaser.GameObjects.Text;
    protected toastText!: Phaser.GameObjects.Text;

    protected preloadCommon() {
      this.load.image("apo-stand", "/apo-stand.png");
      this.load.image("apo-reach", "/apo-reach.png");
      this.load.image("apo-think", "/apo-think.png");
      this.load.image("apo-win", "/apo-win.png");
      this.load.image("market-bg", "/market-bg.png");
      this.load.image("twodish-bg", "/twodish-bg.png");
    }

    protected background(key: string) {
      return this.add.image(215, 380, key).setDisplaySize(570, 760).setDepth(-20);
    }

    protected hud(kicker: string, title: string) {
      this.add.rectangle(215, 39, 430, 78, 0x112f36, 0.94).setDepth(80);
      this.add.rectangle(215, 77, 430, 5, 0xd95a3e).setDepth(81);
      this.add.text(62, 12, kicker, { fontFamily: FONT, fontSize: "10px", color: "#f1cc75", fontStyle: "bold" }).setDepth(82);
      this.add.text(62, 29, title, { fontFamily: FONT, fontSize: "19px", color: "#fff8e8", fontStyle: "bold" }).setDepth(82);
      this.scoreText = this.add.text(407, 22, "000", { fontFamily: FONT, fontSize: "24px", color: "#f1cc75", fontStyle: "bold" }).setOrigin(1, 0).setDepth(82);
      this.toastText = this.add.text(215, 725, "", { fontFamily: FONT, fontSize: "12px", color: "#fff8e8", backgroundColor: "#112f36", padding: { x: 14, y: 8 }, fontStyle: "bold", align: "center", wordWrap: { width: 360 } }).setOrigin(0.5).setDepth(100);
    }

    protected addScore(points: number) {
      this.score = Math.max(0, this.score + points);
      this.scoreText.setText(String(this.score).padStart(3, "0"));
      this.tweens.add({ targets: this.scoreText, scale: 1.28, angle: -4, duration: 90, yoyo: true, ease: "Back.Out" });
    }

    protected toast(message: string, good = true) {
      this.toastText.setText(message).setBackgroundColor(good ? "#112f36" : "#a43b36");
      this.tweens.killTweensOf(this.toastText);
      this.toastText.setScale(0.85).setAlpha(0.2);
      this.tweens.add({ targets: this.toastText, scale: 1, alpha: 1, duration: 160, ease: "Back.Out" });
    }

    protected burst(x: number, y: number, color = 0xf1cc75) {
      const colors = [color, 0xd9583b, 0x3d8b68, 0xfff4db];
      for (let index = 0; index < 15; index += 1) {
        const piece = index % 2
          ? this.add.circle(x, y, Phaser.Math.Between(3, 6), colors[index % colors.length])
          : this.add.rectangle(x, y, 8, 4, colors[index % colors.length]);
        piece.setDepth(120).setAngle(Phaser.Math.Between(-30, 30));
        const angle = (Math.PI * 2 * index) / 15;
        const distance = Phaser.Math.Between(42, 92);
        this.tweens.add({ targets: piece, x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance, angle: 220, alpha: 0, scale: 0.25, duration: 520, ease: "Cubic.Out", onComplete: () => piece.destroy() });
      }
    }

    protected stamp(x: number, y: number, text: string, good = true) {
      const stamp = this.add.text(x, y, text, { fontFamily: FONT, fontSize: "18px", color: good ? "#fff4db" : "#fff4db", backgroundColor: good ? "#d9583b" : "#7d3438", padding: { x: 9, y: 5 }, fontStyle: "bold" }).setOrigin(0.5).setDepth(125).setAngle(-8).setScale(1.8).setAlpha(0);
      this.tweens.add({ targets: stamp, scale: 1, alpha: 1, duration: 150, ease: "Back.Out", onComplete: () => this.tweens.add({ targets: stamp, y: y - 42, alpha: 0, delay: 260, duration: 300, onComplete: () => stamp.destroy() }) });
    }
  }

  class MarketScene extends PaperScene {
    private targetIndex = 0;
    private collected = 0;
    private combo = 0;
    private targetText!: Phaser.GameObjects.Text;
    private countText!: Phaser.GameObjects.Text;
    private timeText!: Phaser.GameObjects.Text;
    private seconds = 45;
    private spawnCounter = 0;
    private cards: Phaser.GameObjects.Container[] = [];
    private finished = false;

    constructor() { super("market"); }
    preload() { this.preloadCommon(); }

    create() {
      this.background("market-bg");
      this.add.rectangle(215, 420, 430, 680, 0x112f36, 0.18).setDepth(-10);
      this.hud("街市清單 · 45 秒", "街市搶鮮");
      this.drawShoppingList();

      this.add.rectangle(215, 473, 430, 300, 0x102d33, 0.52).setDepth(2);
      this.add.rectangle(215, 322, 430, 4, 0xf1cc75, 0.85).setDepth(3);
      this.add.rectangle(215, 624, 430, 4, 0xf1cc75, 0.85).setDepth(3);
      this.add.image(360, 626, "apo-reach").setDisplaySize(175, 313).setDepth(35);
      this.add.text(22, 647, "手震模擬", { fontFamily: FONT, fontSize: "9px", color: "#fff4db", backgroundColor: "#a43b36", padding: { x: 7, y: 4 }, fontStyle: "bold" }).setDepth(40).setAngle(-3);
      this.add.text(22, 671, "貨牌會輕輕郁，\n睇清『鮮』先落手", { fontFamily: FONT, fontSize: "10px", color: "#fff4db", lineSpacing: 3, fontStyle: "bold" }).setDepth(40);
      this.toast("搵啱清單，再揀有『鮮』印嘅貨！");

      this.spawnCard();
      this.time.addEvent({ delay: 760, loop: true, callback: () => this.spawnCard() });
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
    }

    private currentTarget() { return MARKET_ITEMS[this.targetIndex % MARKET_ITEMS.length]; }

    private drawShoppingList() {
      const panel = this.add.rectangle(215, 172, 392, 158, 0xfff4db, 0.96).setStrokeStyle(5, 0x112f36).setDepth(10).setAngle(-1);
      this.add.rectangle(215, 110, 392, 30, 0xd9583b).setDepth(11).setAngle(-1);
      this.add.text(33, 96, "陳太今日要買", { fontFamily: FONT, fontSize: "12px", color: "#fff4db", fontStyle: "bold" }).setDepth(12);
      this.targetText = this.add.text(42, 132, "", { fontFamily: FONT, fontSize: "29px", color: "#112f36", fontStyle: "bold" }).setDepth(12);
      this.countText = this.add.text(42, 184, "袋中 0 / 8", { fontFamily: FONT, fontSize: "13px", color: "#7d3438", fontStyle: "bold" }).setDepth(12);
      this.timeText = this.add.text(384, 137, "45", { fontFamily: FONT, fontSize: "35px", color: "#d9583b", fontStyle: "bold" }).setOrigin(1, 0).setDepth(12);
      this.add.text(383, 178, "秒", { fontFamily: FONT, fontSize: "10px", color: "#112f36", fontStyle: "bold" }).setOrigin(1, 0).setDepth(12);
      this.updateTarget();
      this.tweens.add({ targets: panel, angle: 1, duration: 1200, yoyo: true, repeat: -1, ease: "Sine.InOut" });
    }

    private updateTarget() {
      const target = this.currentTarget();
      this.targetText.setText(`${target.mark}  ${target.name}`);
      this.targetText.setColor(`#${target.color.toString(16).padStart(6, "0")}`);
    }

    private spawnCard() {
      if (this.finished || this.cards.length > 7) return;
      this.spawnCounter += 1;
      const target = this.currentTarget();
      const mustTarget = this.spawnCounter % 4 === 2;
      const item = mustTarget ? target : MARKET_ITEMS[Phaser.Math.Between(0, MARKET_ITEMS.length - 1)];
      const fresh = mustTarget || Phaser.Math.Between(0, 99) > 27;
      const lane = this.spawnCounter % 2;
      const y = lane ? 420 : 535;
      const card = this.add.container(-70, y).setDepth(20);
      const shadow = this.add.rectangle(5, 7, 108, 87, 0x112f36, 0.75).setOrigin(0.5).setAngle(2);
      const basket = this.add.rectangle(0, 0, 108, 87, fresh ? 0xfff4db : 0xb9aa83).setStrokeStyle(4, 0x112f36).setAngle(-2);
      const swatch = this.add.circle(-30, -7, 25, fresh ? item.color : 0x746d59).setStrokeStyle(3, 0x112f36);
      const mark = this.add.text(-30, -8, item.mark, { fontFamily: FONT, fontSize: "24px", color: "#fff4db", fontStyle: "bold" }).setOrigin(0.5);
      const name = this.add.text(24, -16, item.name, { fontFamily: FONT, fontSize: "13px", color: "#112f36", fontStyle: "bold" }).setOrigin(0.5);
      const seal = this.add.text(24, 17, fresh ? "鮮" : "蔫", { fontFamily: FONT, fontSize: "12px", color: "#fff4db", backgroundColor: fresh ? "#3d8b68" : "#7d3438", padding: { x: 7, y: 3 }, fontStyle: "bold" }).setOrigin(0.5).setAngle(fresh ? -5 : 7);
      card.add([shadow, basket, swatch, mark, name, seal]);
      card.setSize(118, 96).setInteractive({ useHandCursor: true }).on("pointerdown", () => this.pick(card, item.id, fresh));
      this.cards.push(card);
      const duration = lane ? 3750 : 4300;
      this.tweens.add({ targets: card, x: 500, y: y + Phaser.Math.Between(-10, 10), angle: Phaser.Math.Between(-3, 3), duration, ease: "Linear", onComplete: () => { this.cards = this.cards.filter((entry) => entry !== card); card.destroy(); } });
      this.tweens.add({ targets: card, scaleY: 0.96, duration: 180, yoyo: true, repeat: -1, ease: "Sine.InOut" });
    }

    private pick(card: Phaser.GameObjects.Container, id: string, fresh: boolean) {
      if (this.finished || !card.active) return;
      const target = this.currentTarget();
      this.tweens.killTweensOf(card);
      this.cards = this.cards.filter((entry) => entry !== card);
      if (id === target.id && fresh) {
        this.combo += 1;
        this.collected += 1;
        this.addScore(90 + this.combo * 18);
        this.burst(card.x, card.y, target.color);
        this.stamp(card.x, card.y - 25, this.combo > 1 ? `連擊 ×${this.combo}` : "新鮮！");
        this.toast(`${target.name} 入袋！連擊 ${this.combo}`);
        this.tweens.add({ targets: card, x: 360, y: 655, scale: 0.25, angle: 18, alpha: 0, duration: 260, ease: "Back.In", onComplete: () => card.destroy() });
        this.targetIndex += 1;
        this.countText.setText(`袋中 ${this.collected} / 8`);
        this.updateTarget();
        this.tweens.add({ targets: this.targetText, scale: 1.16, duration: 100, yoyo: true });
        if (this.collected >= 8) this.finish();
      } else {
        this.combo = 0;
        this.addScore(-45);
        this.cameras.main.shake(170, 0.014);
        this.stamp(card.x, card.y - 20, !fresh ? "唔新鮮" : "清單唔啱", false);
        this.toast(!fresh ? "睇漏咗：呢份貨唔夠新鮮！" : `今日要買 ${target.name} 呀！`, false);
        this.tweens.add({ targets: card, alpha: 0, angle: 16, scale: 0.5, duration: 220, onComplete: () => card.destroy() });
      }
    }

    private tick() {
      if (this.finished) return;
      this.seconds -= 1;
      this.timeText.setText(String(this.seconds));
      if (this.seconds <= 10) this.timeText.setColor("#a43b36");
      if (this.seconds <= 0) this.finish();
    }

    private finish() {
      if (this.finished) return;
      this.finished = true;
      this.time.removeAllEvents();
      this.cards.forEach((card) => card.destroy());
      const normalized = Math.min(100, Math.round(this.score / 11));
      this.cameras.main.flash(260, 241, 204, 117, false);
      this.time.delayedCall(450, () => onComplete(normalized, "貨牌細、貨品又密，手震同視力退化會令『買餸』變成一場高壓辨認賽。慢半拍，不代表不懂生活。"));
    }
  }

  class TwoDishScene extends PaperScene {
    private rounds = 0;
    private combo = 0;
    private order: number[] = [];
    private selected: number[] = [];
    private accepting = false;
    private peekUsed = false;
    private orderCard!: Phaser.GameObjects.Container;
    private orderText!: Phaser.GameObjects.Text;
    private roundText!: Phaser.GameObjects.Text;
    private peekButton!: Phaser.GameObjects.Container;
    private trayFrames: Phaser.GameObjects.Rectangle[] = [];
    private finished = false;

    constructor() { super("twodish"); }
    preload() { this.preloadCommon(); }

    create() {
      this.background("twodish-bg");
      this.add.rectangle(215, 410, 430, 700, 0x112f36, 0.13).setDepth(-10);
      this.hud("記住客人要求", "兩餸飯配對");
      this.roundText = this.add.text(395, 86, "1 / 4", { fontFamily: FONT, fontSize: "11px", color: "#fff4db", backgroundColor: "#d9583b", padding: { x: 8, y: 4 }, fontStyle: "bold" }).setOrigin(1, 0).setDepth(55).setAngle(2);
      this.buildOrderCard();
      this.buildTrays();
      this.buildPeekButton();
      this.add.image(75, 645, "apo-think").setDisplaySize(142, 307).setDepth(45);
      this.add.text(123, 653, "一眼記低兩餸", { fontFamily: FONT, fontSize: "10px", color: "#fff4db", backgroundColor: "#112f36", padding: { x: 7, y: 4 }, fontStyle: "bold" }).setDepth(50).setAngle(-3);
      this.nextRound();
    }

    private buildOrderCard() {
      this.orderCard = this.add.container(215, 145).setDepth(50);
      const shadow = this.add.rectangle(6, 7, 380, 110, 0x112f36, 0.8).setAngle(2);
      const paper = this.add.rectangle(0, 0, 380, 110, 0xfff4db).setStrokeStyle(5, 0x112f36).setAngle(-1);
      const tape = this.add.rectangle(0, -53, 75, 16, 0xf1cc75, 0.8).setAngle(3);
      const kicker = this.add.text(-167, -41, "外賣單 · 望兩秒", { fontFamily: FONT, fontSize: "10px", color: "#a43b36", fontStyle: "bold" });
      this.orderText = this.add.text(0, 12, "", { fontFamily: FONT, fontSize: "20px", color: "#112f36", fontStyle: "bold", align: "center", wordWrap: { width: 340 } }).setOrigin(0.5);
      this.orderCard.add([shadow, paper, tape, kicker, this.orderText]);
    }

    private buildTrays() {
      const positions = [
        [77, 337], [215, 337], [353, 337],
        [77, 445], [215, 445], [353, 445],
      ];
      DISHES.forEach((dish, index) => {
        const [x, y] = positions[index];
        const hit = this.add.rectangle(x, y, 124, 90, 0xfff4db, 0.05).setStrokeStyle(4, 0xfff4db, 0.88).setDepth(20).setInteractive({ useHandCursor: true });
        const mark = this.add.text(x - 43, y - 28, dish.mark, { fontFamily: FONT, fontSize: "13px", color: "#fff4db", backgroundColor: "#112f36", padding: { x: 6, y: 3 }, fontStyle: "bold" }).setOrigin(0.5).setDepth(22).setAngle(index % 2 ? 3 : -3);
        const label = this.add.text(x, y + 50, dish.name, { fontFamily: FONT, fontSize: "10px", color: "#112f36", backgroundColor: "#fff4db", padding: { x: 6, y: 3 }, fontStyle: "bold" }).setOrigin(0.5).setDepth(22);
        hit.on("pointerdown", () => this.selectDish(index, hit));
        this.trayFrames.push(hit);
        this.tweens.add({ targets: [mark, label], y: `+=${index % 2 ? 2 : -2}`, duration: 900 + index * 70, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      });
    }

    private buildPeekButton() {
      this.peekButton = this.add.container(310, 560).setDepth(55);
      const shadow = this.add.rectangle(4, 5, 170, 48, 0x112f36, 0.85);
      const button = this.add.rectangle(0, 0, 170, 48, 0xf1cc75).setStrokeStyle(4, 0x112f36).setInteractive({ useHandCursor: true });
      const text = this.add.text(0, 0, "再望一眼  −60", { fontFamily: FONT, fontSize: "12px", color: "#112f36", fontStyle: "bold" }).setOrigin(0.5);
      this.peekButton.add([shadow, button, text]);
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
      this.order = this.makeOrder();
      this.selected = [];
      this.accepting = false;
      this.peekUsed = false;
      this.roundText.setText(`${this.rounds + 1} / 4`);
      this.trayFrames.forEach((frame) => frame.setStrokeStyle(4, 0xfff4db, 0.88).setFillStyle(0xfff4db, 0.05));
      this.peekButton.setAlpha(1);
      this.showOrder(false);
    }

    private showOrder(isPeek: boolean) {
      const [first, second] = this.order.map((index) => DISHES[index]);
      this.orderText.setText(`${first.mark} ${first.name}  ＋  ${second.mark} ${second.name}`);
      this.orderCard.setScale(0.82).setAlpha(0).setAngle(-4);
      this.tweens.add({ targets: this.orderCard, scale: 1, alpha: 1, angle: 0, duration: 220, ease: "Back.Out" });
      this.toast(isPeek ? "再望一眼，今次記實喇！" : "兩秒後張單會反轉，記住兩餸！");
      this.time.delayedCall(isPeek ? 1300 : 2100, () => this.hideOrder());
    }

    private hideOrder() {
      this.tweens.add({ targets: this.orderCard, scaleX: 0, duration: 130, onComplete: () => {
        this.orderText.setText("張單反轉咗！\n落手揀兩餸");
        this.orderCard.setAngle(1);
        this.tweens.add({ targets: this.orderCard, scaleX: 1, duration: 150, ease: "Back.Out", onComplete: () => { this.accepting = true; } });
      } });
      this.toast("靠記憶揀返嗰兩餸，次序唔緊要");
    }

    private peek() {
      if (!this.accepting || this.peekUsed || this.selected.length > 0) return;
      this.peekUsed = true;
      this.accepting = false;
      this.addScore(-60);
      this.peekButton.setAlpha(0.38);
      this.showOrder(true);
    }

    private selectDish(index: number, frame: Phaser.GameObjects.Rectangle) {
      if (!this.accepting || this.selected.includes(index) || this.finished) return;
      this.selected.push(index);
      frame.setStrokeStyle(6, 0xf1cc75, 1).setFillStyle(0xf1cc75, 0.22);
      this.burst(frame.x, frame.y, 0xf1cc75);
      this.stamp(frame.x, frame.y, `${this.selected.length}`);
      this.tweens.add({ targets: frame, scale: 1.08, duration: 90, yoyo: true });
      if (this.selected.length === 2) this.time.delayedCall(180, () => this.checkOrder());
    }

    private checkOrder() {
      this.accepting = false;
      const correct = this.order.every((index) => this.selected.includes(index));
      if (correct) {
        this.combo += 1;
        this.rounds += 1;
        this.addScore(210 + this.combo * 35);
        this.burst(215, 255, 0xd9583b);
        this.stamp(215, 253, this.combo > 1 ? `記憶連擊 ×${this.combo}` : "配啱晒！");
        this.toast(`配餐完成！連擊 ${this.combo}`);
        this.cameras.main.flash(100, 241, 204, 117, false);
        if (this.rounds >= 4) {
          this.finished = true;
          const normalized = Math.min(100, Math.round(this.score / 11));
          this.time.delayedCall(720, () => onComplete(normalized, "檔口嘈、餸菜相似、落單又快；短期記憶一退化，普通配餐也會令人怕揀錯、怕阻住人。多等幾秒已經幫到手。"));
        } else this.time.delayedCall(760, () => this.nextRound());
      } else {
        this.combo = 0;
        this.addScore(-55);
        this.cameras.main.shake(180, 0.016);
        this.stamp(215, 253, "搭錯餸", false);
        this.toast("唔係呢一對！張單再出現一次", false);
        this.time.delayedCall(620, () => {
          this.selected = [];
          this.trayFrames.forEach((entry) => entry.setStrokeStyle(4, 0xfff4db, 0.88).setFillStyle(0xfff4db, 0.05));
          this.showOrder(true);
        });
      }
    }
  }

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 430,
    height: 760,
    parent,
    backgroundColor: "#112f36",
    transparent: false,
    render: { antialias: true, pixelArt: false, roundPixels: false },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: level === "market" ? MarketScene : TwoDishScene,
  };

  return new Phaser.Game(config);
}
