export type GameLevel = "minibus" | "dimsum";

type MountOptions = {
  parent: HTMLElement;
  level: GameLevel;
  onComplete: (score: number, note: string) => void;
};

const ROUTES = ["旺角", "觀塘", "佐敦"];
const FOODS = [
  { id: "hargow", mark: "蝦", name: "蝦餃", color: 0xf7e2c2 },
  { id: "siumai", mark: "燒", name: "燒賣", color: 0xf6c93e },
  { id: "bun", mark: "包", name: "叉燒包", color: 0xfff0cf },
  { id: "feet", mark: "鳳", name: "鳳爪", color: 0xb96a46 },
];

export async function mountPhaserGame({ parent, level, onComplete }: MountOptions) {
  const Phaser = (await import("phaser")).default;

  class JuiceScene extends Phaser.Scene {
    protected score = 0;
    protected scoreText!: Phaser.GameObjects.Text;
    protected toastText!: Phaser.GameObjects.Text;

    protected preloadCommon() {
      this.load.image("chan-stand", "/chan-stand.png");
      this.load.image("chan-hail", "/chan-hail.png");
      this.load.image("chan-grab", "/chan-grab.png");
      this.load.image("minibus-bg", "/minibus-bg.png");
      this.load.image("dimsum-bg", "/dimsum-bg.png");
    }

    protected background(key: string, tint = 0xffffff) {
      this.add.image(215, 380, key).setDisplaySize(430, 760).setTint(tint);
    }

    protected hud(title: string, step: string) {
      this.add.rectangle(215, 35, 430, 70, 0x101d31, .9);
      this.add.text(61, 14, title, { fontFamily: "PingFang TC, sans-serif", fontSize: "13px", color: "#ffffff", fontStyle: "bold" });
      this.scoreText = this.add.text(61, 34, "0 分", { fontFamily: "PingFang TC, sans-serif", fontSize: "22px", color: "#ffc72c", fontStyle: "bold" });
      this.add.text(372, 20, step, { fontFamily: "sans-serif", fontSize: "14px", color: "#172842", backgroundColor: "#ffc72c", padding: { x: 8, y: 5 }, fontStyle: "bold" }).setOrigin(.5, 0);
      this.toastText = this.add.text(215, 724, "", { fontFamily: "PingFang TC, sans-serif", fontSize: "13px", color: "#ffffff", backgroundColor: "#172842", padding: { x: 14, y: 8 }, fontStyle: "bold", align: "center", wordWrap: { width: 360 } }).setOrigin(.5).setDepth(50);
    }

    protected addScore(points: number) {
      this.score = Math.max(0, this.score + points);
      this.scoreText.setText(`${this.score} 分`);
      this.tweens.add({ targets: this.scoreText, scale: 1.22, duration: 90, yoyo: true });
    }

    protected toast(message: string, good = true) {
      this.toastText.setText(message).setBackgroundColor(good ? "#172842" : "#a52f2a");
      this.tweens.killTweensOf(this.toastText);
      this.toastText.setScale(.86).setAlpha(.2);
      this.tweens.add({ targets: this.toastText, scale: 1, alpha: 1, duration: 150, ease: "Back.Out" });
    }

    protected burst(x: number, y: number, color = 0xffc72c) {
      for (let i = 0; i < 12; i++) {
        const particle = this.add.rectangle(x, y, 6, 6, i % 3 === 0 ? 0xffffff : color).setDepth(60);
        const angle = (Math.PI * 2 * i) / 12;
        this.tweens.add({ targets: particle, x: x + Math.cos(angle) * Phaser.Math.Between(35, 78), y: y + Math.sin(angle) * Phaser.Math.Between(35, 78), angle: 180, alpha: 0, scale: .2, duration: 420, ease: "Cubic.Out", onComplete: () => particle.destroy() });
      }
    }

    protected floatLabel(x: number, y: number, text: string, color = "#ffc72c") {
      const label = this.add.text(x, y, text, { fontFamily: "sans-serif", fontSize: "20px", color, fontStyle: "bold", stroke: "#172842", strokeThickness: 5 }).setOrigin(.5).setDepth(70);
      this.tweens.add({ targets: label, y: y - 55, alpha: 0, scale: 1.25, duration: 650, ease: "Cubic.Out", onComplete: () => label.destroy() });
    }
  }

  class MinibusScene extends JuiceScene {
    private stage = 0;
    private hits = 0;
    private combo = 0;
    private targetIndex = 0;
    private spawnCount = 0;
    private spawnEvent?: Phaser.Time.TimerEvent;
    private buses: Phaser.GameObjects.Container[] = [];
    private stageText!: Phaser.GameObjects.Text;
    private cursor?: Phaser.GameObjects.Rectangle;
    private swipeY = 0;

    constructor() { super("minibus"); }
    preload() { this.preloadCommon(); }
    create() {
      this.background("minibus-bg", 0xe6c49b);
      this.add.rectangle(215, 580, 430, 360, 0x333b49, .95);
      this.add.rectangle(215, 580, 430, 7, 0xf8e3a5, .9);
      this.add.text(215, 92, "睇實目的地牌，截啱先揚手！", { fontFamily: "PingFang TC, sans-serif", fontSize: "15px", color: "#ffffff", backgroundColor: "#b52e2b", padding: { x: 12, y: 7 }, fontStyle: "bold" }).setOrigin(.5);
      this.hud(`目的地：${ROUTES[0]}`, "1 / 3");
      this.stageText = this.children.getByName("unused") as Phaser.GameObjects.Text;
      const chan = this.add.image(370, 620, "chan-hail").setDisplaySize(150, 300).setDepth(20);
      this.tweens.add({ targets: chan, y: 614, duration: 650, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      this.toast("紅 VAN 嚟喇！目標：旺角");
      this.spawnBus();
      this.spawnEvent = this.time.addEvent({ delay: 1050, loop: true, callback: () => this.spawnBus() });
    }

    private currentTarget() { return ROUTES[this.targetIndex]; }

    private spawnBus() {
      if (this.stage !== 0) return;
      const target = this.currentTarget();
      const isTarget = this.spawnCount++ % 3 === 1;
      const route = isTarget ? target : ROUTES.filter(item => item !== target)[Phaser.Math.Between(0, 1)];
      const y = this.spawnCount % 2 ? 400 : 505;
      const bus = this.add.container(-90, y).setDepth(15);
      const shadow = this.add.rectangle(5, 8, 157, 91, 0x101725, .7).setOrigin(.5);
      const body = this.add.rectangle(0, 0, 157, 91, 0xd93e33).setStrokeStyle(5, 0x172842);
      const window = this.add.rectangle(-25, -15, 78, 36, 0xfff4d3).setStrokeStyle(3, 0x172842);
      const routeText = this.add.text(-25, -15, route, { fontFamily: "PingFang TC, sans-serif", fontSize: "19px", color: "#172842", fontStyle: "bold" }).setOrigin(.5);
      const vanText = this.add.text(42, -15, "紅\nVAN", { fontFamily: "sans-serif", fontSize: "10px", color: "#ffffff", align: "center", fontStyle: "bold" }).setOrigin(.5);
      const wheel1 = this.add.circle(-50, 45, 13, 0x111827).setStrokeStyle(4, 0xe4caa7);
      const wheel2 = this.add.circle(50, 45, 13, 0x111827).setStrokeStyle(4, 0xe4caa7);
      bus.add([shadow, body, window, routeText, vanText, wheel1, wheel2]);
      bus.setSize(170, 110).setInteractive({ useHandCursor: true }).on("pointerdown", () => this.tapBus(bus, route));
      this.buses.push(bus);
      this.tweens.add({ targets: bus, x: 530, duration: y === 400 ? 3900 : 3350, ease: "Linear", onComplete: () => { this.buses = this.buses.filter(item => item !== bus); bus.destroy(); } });
    }

    private tapBus(bus: Phaser.GameObjects.Container, route: string) {
      if (!bus.active) return;
      const target = this.currentTarget();
      this.tweens.killTweensOf(bus); this.buses = this.buses.filter(item => item !== bus);
      if (route === target) {
        this.combo++; this.hits++; this.addScore(110 + this.combo * 25); this.burst(bus.x, bus.y); this.floatLabel(bus.x, bus.y - 45, `COMBO ×${this.combo}`); this.toast(`截到 ${target}！`);
        this.tweens.add({ targets: bus, scale: 1.18, alpha: 0, duration: 180, onComplete: () => bus.destroy() });
        this.targetIndex = (this.targetIndex + 1) % ROUTES.length;
        const hudTitle = this.children.list.find(item => item instanceof Phaser.GameObjects.Text && item.text.startsWith("目的地")) as Phaser.GameObjects.Text | undefined;
        hudTitle?.setText(`目的地：${this.currentTarget()}`);
        if (this.hits >= 3) this.time.delayedCall(420, () => this.startCardStage());
      } else {
        this.combo = 0; this.addScore(-45); this.cameras.main.shake(180, .018); this.toast(`唔係去 ${target}！`, false); this.floatLabel(bus.x, bus.y, "錯車！", "#ff6b5f"); bus.destroy();
      }
    }

    private clearStage() {
      this.spawnEvent?.remove(false); this.buses.forEach(bus => bus.destroy()); this.buses = [];
      this.children.list.filter(item => item.depth > 2 && item.depth < 30).forEach(item => { if (item !== this.scoreText && item !== this.toastText) item.destroy(); });
    }

    private startCardStage() {
      this.stage = 1; this.hits = 0; this.clearStage();
      this.background("minibus-bg", 0x6d6b70).setDepth(0);
      this.add.rectangle(215, 395, 430, 650, 0x111827, .58).setDepth(1);
      this.add.text(215, 105, "上車！拍準金色區域", { fontFamily: "PingFang TC, sans-serif", fontSize: "21px", color: "#ffffff", fontStyle: "bold" }).setOrigin(.5).setDepth(3);
      const reader = this.add.rectangle(215, 265, 160, 125, 0x69aaa1).setStrokeStyle(8, 0x172842).setDepth(3);
      this.add.text(215, 247, "八達通", { fontFamily: "PingFang TC, sans-serif", fontSize: "18px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setDepth(4);
      this.add.text(215, 285, "))) ", { fontFamily: "monospace", fontSize: "25px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setDepth(4);
      const bar = this.add.rectangle(215, 405, 330, 28, 0x172842).setStrokeStyle(4, 0xffffff).setDepth(3);
      this.add.rectangle(215, 405, 76, 24, 0xffc72c).setDepth(4);
      this.cursor = this.add.rectangle(62, 405, 9, 31, 0xffffff).setDepth(5);
      this.tweens.add({ targets: this.cursor, x: 368, duration: 820, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      const tap = this.add.rectangle(215, 505, 220, 66, 0xffc72c).setStrokeStyle(5, 0x172842).setDepth(3).setInteractive({ useHandCursor: true });
      this.add.text(215, 505, "拍卡　💳", { fontFamily: "PingFang TC, sans-serif", fontSize: "20px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setDepth(4);
      tap.on("pointerdown", () => this.tapCard(reader, bar));
      this.toast("連續拍準 3 次");
    }

    private tapCard(reader: Phaser.GameObjects.Rectangle, bar: Phaser.GameObjects.Rectangle) {
      if (!this.cursor) return;
      const distance = Math.abs(this.cursor.x - 215);
      if (distance < 46) {
        this.hits++; const perfect = distance < 20; this.addScore(perfect ? 180 : 120); this.burst(this.cursor.x, 405, 0x62d5c4); this.floatLabel(215, 355, perfect ? "PERFECT!" : "GOOD!"); this.toast(perfect ? "嘟～ PERFECT！" : "嘟～ GOOD！");
        this.tweens.add({ targets: reader, fillColor: 0xffc72c, duration: 90, yoyo: true });
        if (this.hits >= 3) this.time.delayedCall(420, () => this.startShoutStage());
      } else { this.addScore(-25); this.cameras.main.shake(140, .012); this.toast("嘟唔準，再拍！", false); }
      this.tweens.add({ targets: bar, scaleY: 1.25, duration: 80, yoyo: true });
    }

    private startShoutStage() {
      this.stage = 2; this.hits = 0; this.children.removeAll(true);
      this.background("minibus-bg", 0x777075);
      this.add.rectangle(215, 380, 430, 760, 0x111827, .55);
      this.hud("落車前嗌聲", "3 / 3");
      this.add.text(215, 122, "到站喇！", { fontFamily: "PingFang TC, sans-serif", fontSize: "28px", color: "#ffffff", fontStyle: "bold" }).setOrigin(.5);
      const arrow = this.add.text(215, 315, "↑", { fontFamily: "sans-serif", fontSize: "150px", color: "#ffc72c", stroke: "#172842", strokeThickness: 8 }).setOrigin(.5);
      this.tweens.add({ targets: arrow, y: 270, duration: 580, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      this.add.text(215, 420, "喺畫面向上大力滑", { fontFamily: "PingFang TC, sans-serif", fontSize: "18px", color: "#ffffff", fontStyle: "bold" }).setOrigin(.5);
      this.add.image(72, 610, "chan-hail").setDisplaySize(150, 300);
      this.toast("連續嗌 3 次「有落！」");
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => { this.swipeY = pointer.y; });
      this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
        if (this.swipeY - pointer.y > 75) {
          this.hits++; this.addScore(150); this.burst(pointer.x, pointer.y); this.floatLabel(215, 500, "有落——！"); this.cameras.main.flash(90, 255, 220, 90, false); this.toast(`有落！${this.hits}/3`);
          if (this.hits >= 3) this.time.delayedCall(500, () => onComplete(Math.min(100, Math.round(this.score / 12)), "車牌細、反應時間又短；對視力和反應退化的長者，一程普通小巴也有三重壓力。"));
        } else this.toast("向上滑得再大力啲！", false);
      });
    }
  }

  class DimSumScene extends JuiceScene {
    private order = this.makeOrder();
    private orderIndex = 0;
    private ordersDone = 0;
    private combo = 0;
    private rival = 100;
    private focusing = false;
    private orderObjects: Phaser.GameObjects.GameObject[] = [];
    private dishCovers: Phaser.GameObjects.Rectangle[] = [];
    private dishLabels: Phaser.GameObjects.Text[] = [];
    private rivalFill!: Phaser.GameObjects.Rectangle;
    private orderCountText!: Phaser.GameObjects.Text;

    constructor() { super("dimsum"); }
    preload() { this.preloadCommon(); }
    create() {
      this.background("dimsum-bg", 0xa68b79);
      this.add.rectangle(215, 425, 430, 670, 0x2c2026, .35);
      this.hud("點心訂單連擊", "×1");
      this.orderCountText = this.add.text(215, 81, "完成 0 / 4 張單", { fontFamily: "PingFang TC, sans-serif", fontSize: "14px", color: "#ffffff", backgroundColor: "#b52e2b", padding: { x: 12, y: 5 }, fontStyle: "bold" }).setOrigin(.5);
      this.drawOrder(); this.drawRival(); this.drawDishes();
      this.add.image(366, 640, "chan-grab").setDisplaySize(155, 310).setDepth(20);
      this.toast("照住點心紙，順序搶齊三籠！");
      this.time.addEvent({ delay: 100, loop: true, callback: () => this.tickRival() });
    }

    private makeOrder() { return Array.from({ length: 3 }, () => FOODS[Phaser.Math.Between(0, FOODS.length - 1)]); }

    private drawOrder() {
      this.orderObjects.forEach(object => object.destroy()); this.orderObjects = [];
      const paper = this.add.rectangle(215, 145, 400, 105, 0xfffaed).setStrokeStyle(5, 0x172842).setDepth(4); this.orderObjects.push(paper);
      this.order.forEach((food, index) => {
        const x = 88 + index * 127, active = index === this.orderIndex, done = index < this.orderIndex;
        const tile = this.add.rectangle(x, 145, 112, 66, active ? 0xffe39a : 0xf4ecda).setStrokeStyle(active ? 4 : 2, active ? 0xdf3f32 : 0xaaa18f).setAlpha(done ? .42 : 1).setDepth(5);
        const mark = this.add.text(x - 29, 145, food.mark, { fontFamily: "PingFang TC, sans-serif", fontSize: "23px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setAlpha(done ? .42 : 1).setDepth(6);
        const name = this.add.text(x + 10, 145, food.name, { fontFamily: "PingFang TC, sans-serif", fontSize: "12px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setAlpha(done ? .42 : 1).setDepth(6);
        this.orderObjects.push(tile, mark, name);
      });
    }

    private drawRival() {
      this.add.text(20, 208, "阿伯隻筷子", { fontFamily: "PingFang TC, sans-serif", fontSize: "11px", color: "#ffffff", fontStyle: "bold" });
      this.add.rectangle(220, 230, 340, 17, 0x172842).setStrokeStyle(3, 0xffffff);
      this.rivalFill = this.add.rectangle(52, 230, 332, 11, 0xffc72c).setOrigin(0, .5);
      this.add.text(394, 220, "🥢", { fontSize: "22px" }).setOrigin(.5);
    }

    private drawDishes() {
      const positions = [[115, 340], [315, 340], [115, 500], [315, 500]];
      FOODS.forEach((food, index) => {
        const [x, y] = positions[index];
        const plate = this.add.circle(x, y, 72, 0xc18a52).setStrokeStyle(7, 0x433239).setDepth(5).setInteractive({ useHandCursor: true });
        this.add.circle(x, y, 53, food.color).setStrokeStyle(3, 0x8c603d).setDepth(6);
        this.add.text(x, y - 12, food.mark, { fontFamily: "PingFang TC, sans-serif", fontSize: "37px", color: "#5a352e", fontStyle: "bold" }).setOrigin(.5).setDepth(7);
        const label = this.add.text(x, y + 38, "？？", { fontFamily: "PingFang TC, sans-serif", fontSize: "12px", color: "#172842", backgroundColor: "#fff1c9", padding: { x: 7, y: 2 }, fontStyle: "bold" }).setOrigin(.5).setDepth(9);
        const cover = this.add.circle(x, y, 68, 0xbfa97d, .52).setDepth(8);
        this.dishCovers.push(cover); this.dishLabels.push(label);
        plate.on("pointerdown", () => this.grab(food, x, y));
        this.tweens.add({ targets: [plate, cover], y: y - 4, duration: 700 + index * 90, yoyo: true, repeat: -1, ease: "Sine.InOut" });
      });
      const focusButton = this.add.rectangle(215, 615, 250, 54, 0xffc72c).setStrokeStyle(5, 0x172842).setDepth(25).setInteractive({ useHandCursor: true });
      this.add.text(215, 615, "按住眯眼睇清楚　👓", { fontFamily: "PingFang TC, sans-serif", fontSize: "14px", color: "#172842", fontStyle: "bold" }).setOrigin(.5).setDepth(26);
      focusButton.on("pointerdown", () => this.setFocus(true));
      this.input.on("pointerup", () => this.setFocus(false));
    }

    private setFocus(active: boolean) {
      this.focusing = active;
      this.dishCovers.forEach(cover => this.tweens.add({ targets: cover, alpha: active ? .05 : .52, duration: 100 }));
      this.dishLabels.forEach((label, index) => label.setText(active ? FOODS[index].name : "？？"));
      if (active) this.cameras.main.zoomTo(1.035, 120); else this.cameras.main.zoomTo(1, 120);
    }

    private tickRival() {
      this.rival -= this.focusing ? 1.35 : .78;
      this.rivalFill.displayWidth = Math.max(0, 332 * this.rival / 100);
      this.rivalFill.setFillStyle(this.rival < 32 ? 0xdf3f32 : 0xffc72c);
      if (this.rival <= 0) {
        this.combo = 0; this.rival = 100; this.order = this.makeOrder(); this.orderIndex = 0; this.drawOrder(); this.cameras.main.shake(180, .016); this.floatLabel(215, 285, "俾阿伯搶咗！", "#ff6b5f"); this.toast("阿伯快一步，換過張單！", false);
      }
    }

    private grab(food: typeof FOODS[number], x: number, y: number) {
      const expected = this.order[this.orderIndex];
      if (food.id === expected.id) {
        this.combo++; this.addScore(70 + this.combo * 16); this.orderIndex++; this.rival = Math.min(100, this.rival + 18); this.burst(x, y); this.floatLabel(x, y - 25, `×${this.combo}`); this.toast(`啱！${this.orderIndex < 3 ? `下一籠 ${this.order[this.orderIndex].name}` : "出單！"}`);
        if (this.orderIndex >= 3) {
          this.ordersDone++; this.orderCountText.setText(`完成 ${this.ordersDone} / 4 張單`); this.cameras.main.flash(90, 255, 215, 65, false);
          if (this.ordersDone >= 4) { this.time.delayedCall(500, () => onComplete(Math.min(100, Math.round(this.score / 10)), "等近一點或眯眼才能看清，但等待又会被人抢先——视力退化会把普通选择变成压力。")); return; }
          this.order = this.makeOrder(); this.orderIndex = 0; this.rival = 100;
        }
        this.drawOrder();
      } else {
        this.combo = 0; this.addScore(-40); this.rival = Math.max(0, this.rival - 16); this.cameras.main.shake(150, .014); this.floatLabel(x, y, "落錯手！", "#ff6b5f"); this.toast(`要 ${expected.name}，唔係 ${food.name}`, false);
      }
    }
  }

  const SceneClass = level === "minibus" ? MinibusScene : DimSumScene;
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: 430,
    height: 760,
    backgroundColor: "#172842",
    transparent: false,
    render: { pixelArt: true, antialias: false, roundPixels: true },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [SceneClass],
    input: { activePointers: 2 },
  });
}
