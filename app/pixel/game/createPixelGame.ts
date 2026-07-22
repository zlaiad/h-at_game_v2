export type PixelLevel = "taichi" | "dimsum" | "minibus" | "crossing" | "phone";

type MountOptions = {
  parent: HTMLElement;
  level: PixelLevel;
  onComplete: (score: number, note: string) => void;
};

const CALLS = [
  { caller: "女兒阿 May", clue: "今晚返嚟食飯", safe: true, number: "家人來電" },
  { caller: "銀行保安部", clue: "即刻講出驗證碼", safe: false, number: "未知號碼" },
  { caller: "社區中心", clue: "通知活動改期", safe: true, number: "已儲存號碼" },
  { caller: "速遞客服", clue: "先畀手續費先取件", safe: false, number: "+852 未知號碼" },
  { caller: "陳師奶", clue: "約你下星期飲茶", safe: true, number: "通訊錄聯絡人" },
  { caller: "投資專家", clue: "保證穩賺唔賠", safe: false, number: "網絡來電" },
  { caller: "診所姑娘", clue: "提你星期四覆診", safe: true, number: "已儲存號碼" },
  { caller: "公安專線", clue: "轉賬配合調查", safe: false, number: "+86 未知號碼" },
  { caller: "孫仔阿朗", clue: "問你部電腦點樣用", safe: true, number: "家人來電" },
  { caller: "獎品中心", clue: "交稅先可以攞大獎", safe: false, number: "隱藏號碼" },
  { caller: "屋苑管理處", clue: "提醒聽日朝早暫停食水", safe: true, number: "已儲存號碼" },
  { caller: "家庭醫生", clue: "提你驗血之前要空肚", safe: true, number: "已儲存號碼" },
  { caller: "老友記阿芳", clue: "約你星期六去公園晨運", safe: true, number: "通訊錄聯絡人" },
  { caller: "長者中心姑娘", clue: "問你下個月仲參唔參加旅行", safe: true, number: "已儲存號碼" },
  { caller: "電訊優惠專員", clue: "撳連結即送超市禮券", safe: false, number: "網絡來電" },
  { caller: "退稅中心", clue: "講銀行密碼先可以收退款", safe: false, number: "+852 未知號碼" },
  { caller: "社交平台客服", clue: "畀錢先可以解鎖帳戶", safe: false, number: "未知號碼" },
  { caller: "孫仔新號碼", clue: "急要你轉數快交保釋金", safe: false, number: "未儲存號碼" },
] as const;

export async function mountPixelGame({ parent, level, onComplete }: MountOptions) {
  const Phaser = (await import("phaser")).default;
  const FONT = '"PingFang HK", "PingFang TC", "Microsoft JhengHei", sans-serif';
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
      this.load.image("coarse-taichi", "/pixel/apo-coarse-taichi.png");
      this.load.image("coarse-minibus", "/pixel/apo-coarse-minibus.png");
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

    protected groundedCharacter(key: string, x: number, footY: number, width: number, height: number, depth = 33) {
      const footOrigins: Record<string, number> = {
        "coarse-taichi": 0.887,
        "coarse-minibus": 0.853,
        "coarse-walk": 0.871,
        "coarse-stand": 0.88,
        "coarse-phone": 0.881,
      };
      const shadow = this.add.ellipse(x, footY + 2, width * 0.72, Math.max(9, height * 0.075), 0x071013, 0.38).setDepth(depth - 1);
      const sprite = this.add.image(x, footY, key).setDisplaySize(width, height).setOrigin(0.5, footOrigins[key] ?? 0.88).setDepth(depth);
      return { sprite, shadow };
    }

    protected hud(title: string) {
      this.add.rectangle(215, 37, 430, 74, 0x162328, 0.98).setDepth(90);
      this.add.rectangle(215, 73, 430, 5, 0xc9ad6f).setDepth(91);
      this.heartsText = this.label(64, 37, "♥ × 3", { fontFamily: FONT, fontSize: "15px", color: "#ff705d", fontStyle: "bold", stroke: "#481d1b", strokeThickness: 3 }).setOrigin(0, 0.5).setDepth(92);
      this.label(215, 37, title, { fontFamily: FONT, fontSize: "20px", color: "#fff0c7", fontStyle: "bold", align: "center" }).setOrigin(0.5).setDepth(92);
      this.scoreText = this.label(396, 37, "000", { fontFamily: FONT, fontSize: "19px", color: "#f2c94c", fontStyle: "bold" }).setOrigin(1, 0.5).setDepth(92);
      this.toastText = this.label(215, 722, "", { fontFamily: FONT, fontSize: "12px", color: "#fff0c7", backgroundColor: "#162328", padding: { x: 13, y: 8 }, fontStyle: "bold", align: "center", wordWrap: { width: 360 } }).setOrigin(0.5).setDepth(120);
    }

    protected addScore(points: number) {
      this.score = Math.max(0, this.score + points);
      this.scoreText.setText(String(this.score).padStart(3, "0"));
      this.tweens.add({ targets: this.scoreText, scale: 1.12, duration: 70, yoyo: true, ease: "Stepped" });
    }

    protected loseLife() {
      this.lives = Math.max(0, this.lives - 1);
      this.heartsText.setText(`♥ × ${this.lives}`);
      this.cameras.main.shake(100, 0.004);
      return this.lives;
    }

    protected toast(message: string, good = true) {
      this.toastText.setText(message).setBackgroundColor(good ? "#162328" : "#92372f");
      this.tweens.killTweensOf(this.toastText);
      this.toastText.setScale(0.96).setAlpha(0.55);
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
      const stamp = this.label(x, y, label, { fontFamily: FONT, fontSize: "17px", color: "#fff0c7", backgroundColor: good ? "#348052" : "#a43c34", padding: { x: 9, y: 6 }, fontStyle: "bold", stroke: "#162328", strokeThickness: 2 }).setOrigin(0.5).setDepth(128).setScale(1.25);
      this.tweens.add({ targets: stamp, scale: 1, duration: 90, ease: "Stepped", onComplete: () => this.tweens.add({ targets: stamp, y: y - 34, alpha: 0, delay: 220, duration: 240, onComplete: () => stamp.destroy() }) });
    }
  }

  class TaichiScene extends CoarsePixelScene {
    private readonly pathPointCount = 96;
    private generatedPaths: Array<Array<{ x: number; y: number }>> = [];
    private demoTicks: number[] = [];
    private round = 0;
    private phase: "demo" | "draw" | "judge" = "demo";
    private phaseElapsed = 0;
    private tracing = false;
    private traceIndex = 0;
    private traceError = 0;
    private traceSamples = 0;
    private offPathSamples = 0;
    private traceDistance = 0;
    private endReached = false;
    private lastTracePoint?: { x: number; y: number };
    private target!: Phaser.GameObjects.Arc;
    private startMarker!: Phaser.GameObjects.Arc;
    private pathGraphics!: Phaser.GameObjects.Graphics;
    private traceGraphics!: Phaser.GameObjects.Graphics;
    private progressText!: Phaser.GameObjects.Text;
    private instructionText!: Phaser.GameObjects.Text;
    private transitioning = false;

    constructor() { super("taichi"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      const variants = Phaser.Utils.Array.Shuffle([0, 1, 2, 3]);
      this.generatedPaths = variants.slice(0, 3).map((variant, round) => this.generatePath(variant, round));
      this.demoTicks = this.generatedPaths.map((path) => Phaser.Math.Clamp(Math.round(this.pathLength(path) / 8), 56, 78));
      this.background("taichi-bg", true).setTint(0xd9e3d4);
      this.hud("太極雲手");
      this.add.rectangle(215, 111, 392, 55, 0xf2dca5, 0.96).setStrokeStyle(5, 0x162328).setDepth(30);
      this.progressText = this.label(35, 111, "招式 1 / 3", { fontFamily: FONT, fontSize: "14px", color: "#162328", fontStyle: "bold" }).setOrigin(0, 0.5).setDepth(31);
      this.instructionText = this.label(392, 111, "先睇示範", { fontFamily: FONT, fontSize: "13px", color: "#a43c34", fontStyle: "bold" }).setOrigin(1, 0.5).setDepth(31);
      this.pathGraphics = this.add.graphics().setDepth(32);
      this.traceGraphics = this.add.graphics().setDepth(34);
      this.target = this.add.circle(215, 350, 13, 0xf2c94c).setStrokeStyle(5, 0x162328).setDepth(35);
      this.startMarker = this.add.circle(215, 350, 11, 0x55b96f).setStrokeStyle(4, 0xfff0c7).setDepth(35).setVisible(false);
      this.groundedCharacter("coarse-taichi", 112, 660, 105, 172, 33);
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => this.beginTrace(pointer));
      this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => { if (pointer.isDown) this.extendTrace(pointer); });
      this.input.on("pointerup", () => this.endTrace());
      this.startRound();
    }

    update(_time: number, delta: number) { this.step(Math.min(delta, 100)); }

    private generatePath(variant: number, round: number) {
      const phase = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      const secondaryPhase = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
      const frequency = Phaser.Math.FloatBetween(1.35 + round * 0.08, 2.15 + round * 0.12);
      const angleSpan = Phaser.Math.FloatBetween(variant === 2 ? 2.9 : 2.2, variant === 2 ? 3.7 : 3.1);
      const radiusGrowth = Phaser.Math.FloatBetween(0.68, 0.9);
      const raw = Array.from({ length: this.pathPointCount + 1 }, (_, index) => {
        const t = index / this.pathPointCount;
        if (variant === 0) return {
          x: t * 2 - 1,
          y: Math.sin((t * frequency * 2 + 0.15) * Math.PI + phase) + Math.sin(t * Math.PI * 5 + secondaryPhase) * 0.28,
        };
        if (variant === 1) return {
          x: Math.sin((t * frequency * 2 + 0.1) * Math.PI + phase) + Math.sin(t * Math.PI * 4 + secondaryPhase) * 0.25,
          y: t * 2 - 1,
        };
        if (variant === 2) {
          const angle = phase + t * Math.PI * angleSpan;
          return { x: Math.sin(angle), y: Math.sin(angle * 2 + secondaryPhase) * 0.72 + (t - 0.5) * 0.22 };
        }
        const angle = phase + t * Math.PI * angleSpan;
        const radius = 0.32 + t * radiusGrowth;
        return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
      });
      const minX = Math.min(...raw.map((point) => point.x));
      const maxX = Math.max(...raw.map((point) => point.x));
      const minY = Math.min(...raw.map((point) => point.y));
      const maxY = Math.max(...raw.map((point) => point.y));
      const width = Phaser.Math.Between(245, 290);
      const height = Phaser.Math.Between(205, 285);
      const centerX = Phaser.Math.Between(205, 225);
      const centerY = Phaser.Math.Between(340, 370);
      const normalized = raw.map((point) => ({
        x: centerX + ((point.x - (minX + maxX) / 2) / Math.max(0.01, maxX - minX)) * width,
        y: centerY + ((point.y - (minY + maxY) / 2) / Math.max(0.01, maxY - minY)) * height,
      }));
      return Phaser.Math.Between(0, 1) ? normalized.reverse() : normalized;
    }

    private pointAt(t: number) {
      const path = this.generatedPaths[this.round] ?? this.generatedPaths[0];
      if (!path?.length) return { x: 215, y: 350 };
      const scaled = Phaser.Math.Clamp(t, 0, 1) * this.pathPointCount;
      const startIndex = Math.floor(scaled);
      const endIndex = Math.min(this.pathPointCount, startIndex + 1);
      const mix = scaled - startIndex;
      return {
        x: Phaser.Math.Linear(path[startIndex].x, path[endIndex].x, mix),
        y: Phaser.Math.Linear(path[startIndex].y, path[endIndex].y, mix),
      };
    }

    private pathLength(path: Array<{ x: number; y: number }>) {
      return path.slice(1).reduce((length, point, index) => length + Phaser.Math.Distance.Between(path[index].x, path[index].y, point.x, point.y), 0);
    }

    private drawPath() {
      this.pathGraphics.clear().lineStyle(9, 0x162328, 0.7);
      for (let index = 0; index <= this.pathPointCount; index += 1) {
        const point = this.pointAt(index / this.pathPointCount);
        if (index === 0) this.pathGraphics.moveTo(point.x, point.y); else this.pathGraphics.lineTo(point.x, point.y);
      }
      this.pathGraphics.strokePath().lineStyle(3, 0xffe19b, 0.9);
      for (let index = 0; index <= this.pathPointCount; index += 1) {
        const point = this.pointAt(index / this.pathPointCount);
        if (index === 0) this.pathGraphics.moveTo(point.x, point.y); else this.pathGraphics.lineTo(point.x, point.y);
      }
      this.pathGraphics.strokePath();
    }

    private beginTrace(pointer: Phaser.Input.Pointer) {
      if (this.phase !== "draw" || this.paused || this.finished || this.transitioning) return;
      const start = this.pointAt(0);
      if (Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, start.x, start.y) > 55) {
        this.toast("由綠色起點開始畫", false); return;
      }
      this.tracing = true; this.traceIndex = 0; this.traceError = 0; this.traceSamples = 0; this.offPathSamples = 0; this.traceDistance = 0; this.endReached = false;
      this.lastTracePoint = { x: pointer.worldX, y: pointer.worldY };
      this.traceGraphics.clear().lineStyle(7, 0x55b96f, 0.95).moveTo(pointer.worldX, pointer.worldY);
      this.extendTrace(pointer);
    }

    private extendTrace(pointer: Phaser.Input.Pointer) {
      if (!this.tracing || this.phase !== "draw" || pointer.worldY < 145 || pointer.worldY > 555) return;
      this.traceGraphics.lineTo(pointer.worldX, pointer.worldY).strokePath().beginPath().moveTo(pointer.worldX, pointer.worldY);
      let bestIndex = this.traceIndex; let bestDistance = Number.POSITIVE_INFINITY;
      for (let index = this.traceIndex; index <= Math.min(this.pathPointCount, this.traceIndex + 14); index += 1) {
        const expected = this.pointAt(index / this.pathPointCount);
        const distance = Phaser.Math.Distance.Between(pointer.worldX, pointer.worldY, expected.x, expected.y);
        if (distance < bestDistance) { bestDistance = distance; bestIndex = index; }
      }
      if (this.lastTracePoint) this.traceDistance += Phaser.Math.Distance.Between(this.lastTracePoint.x, this.lastTracePoint.y, pointer.worldX, pointer.worldY);
      this.lastTracePoint = { x: pointer.worldX, y: pointer.worldY };
      this.traceSamples += 1; this.traceError += Math.min(100, bestDistance);
      if (bestDistance > 26) this.offPathSamples += 1;
      if (bestDistance <= 46) this.traceIndex = Math.max(this.traceIndex, bestIndex + 1);
      if (this.traceIndex >= this.pathPointCount && !this.endReached) {
        this.endReached = true;
        this.instructionText.setText("放手評分");
        this.toast("已到終點，放開滑鼠或手指先評分");
      }
    }

    private endTrace() {
      if (!this.tracing || this.phase !== "draw") return;
      this.tracing = false;
      if (this.traceIndex < 8) {
        this.traceGraphics.clear(); this.toast("手指唔好太快離開，再由綠色點開始"); return;
      }
      this.judgeTrace();
    }

    private startRound() {
      this.phase = "demo"; this.phaseElapsed = 0; this.transitioning = false; this.tracing = false; this.endReached = false;
      this.progressText.setText(`招式 ${this.round + 1} / 3`);
      this.instructionText.setText("先睇示範"); this.drawPath(); this.traceGraphics.clear(); this.startMarker.setVisible(false);
      const start = this.pointAt(0); this.target.setPosition(start.x, start.y).setVisible(true);
      this.toast(this.round === 0 ? "黃色光點只會示範一次，記住成條路線" : "每局路線都會重新生成，留意今次轉彎方向");
    }

    private step(delta: number) {
      if (this.paused || this.finished || this.transitioning) return;
      this.phaseElapsed += delta;
      if (this.phase === "demo") {
        const demoTicks = this.demoTicks[this.round] ?? 62;
        const demoDuration = demoTicks * 60;
        const point = this.pointAt(Math.min(1, this.phaseElapsed / demoDuration)); this.target.setPosition(point.x, point.y);
        if (this.phaseElapsed >= demoDuration) this.beginDrawingPhase();
      } else if (this.phase === "draw" && this.phaseElapsed >= 10_800 && !this.tracing) {
        this.judgeTrace();
      }
    }

    private beginDrawingPhase() {
      this.phase = "draw"; this.phaseElapsed = 0; this.pathGraphics.clear(); this.target.setVisible(false); this.tracing = false;
      const start = this.pointAt(0); this.startMarker.setPosition(start.x, start.y).setVisible(true);
      this.instructionText.setText("到你畫"); this.toast("路線已消失：由綠色點開始，憑記憶畫完整");
    }

    private targetPathLength() {
      let length = 0;
      let previous = this.pointAt(0);
      for (let index = 1; index <= this.pathPointCount; index += 1) {
        const point = this.pointAt(index / this.pathPointCount);
        length += Phaser.Math.Distance.Between(previous.x, previous.y, point.x, point.y);
        previous = point;
      }
      return length;
    }

    private judgeTrace() {
      if (this.phase !== "draw") return;
      this.phase = "judge"; this.transitioning = true; this.tracing = false; this.startMarker.setVisible(false);
      const completion = Math.min(1, this.traceIndex / this.pathPointCount);
      const meanError = this.traceSamples ? this.traceError / this.traceSamples : 100;
      const precision = Phaser.Math.Clamp(1 - Math.max(0, meanError - 4) / 44, 0, 1);
      const control = this.traceSamples ? 1 - this.offPathSamples / this.traceSamples : 0;
      const targetLength = this.targetPathLength();
      const efficiency = this.traceDistance ? Math.max(0, 1 - Math.abs(this.traceDistance - targetLength) / targetLength) : 0;
      const roundScore = Math.round(completion * 45 + precision * 32 + control * 15 + efficiency * 8);
      this.addScore(roundScore); this.drawPath();
      this.toast(`完成度 ${Math.round(completion * 100)}% · 平均偏差 ${Math.round(meanError)}`);
      if (roundScore >= 88) { this.stamp(215, 245, `今次 ${roundScore} 分`); this.burst(215, 350); }
      else if (roundScore >= 60) this.stamp(215, 245, `今次 ${roundScore} 分`);
      else {
        this.stamp(215, 245, `今次 ${roundScore} 分`, false);
        if (this.loseLife() <= 0) { this.finish(); return; }
      }
      this.round += 1;
      if (this.round >= 3) this.finish(); else this.time.delayedCall(550, () => this.startRound());
    }

    private finish() {
      if (this.finished) return;
      this.finished = true; this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round(this.score / Math.max(1, this.round || 1)));
      this.time.delayedCall(430, () => onComplete(normalized, "招式示範只睇一次，再靠記憶完成整套路線，需要視覺記憶、關節協調同持續專注。長者跟唔上，未必係唔認真，而係每一步都要同時處理更多困難。"));
    }
  }

  const DIM_SUM = ["蝦餃", "燒賣", "叉燒包", "鳳爪", "腸粉", "山竹牛肉", "隔夜撻", "貴價茶"];

  class DimSumScene extends CoarsePixelScene {
    private wave = 0;
    private targetDish = "";
    private progressText!: Phaser.GameObjects.Text;
    private targetText!: Phaser.GameObjects.Text;
    private phaseText!: Phaser.GameObjects.Text;
    private baskets: Array<{ container: Phaser.GameObjects.Container; base: Phaser.GameObjects.Ellipse; lid: Phaser.GameObjects.Ellipse; label: Phaser.GameObjects.Text; dish: string }> = [];
    private npcTimer?: Phaser.Time.TimerEvent;
    private transitioning = false;
    private choosing = false;

    constructor() { super("dimsum"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("dimsum-bg", true).setTint(0xd4c6aa);
      this.hud("點心手快");
      this.add.rectangle(215, 112, 392, 66, 0xf2dca5, 0.97).setStrokeStyle(5, 0x162328).setDepth(30);
      this.progressText = this.label(32, 88, "第 1 / 8 輪", { fontFamily: FONT, fontSize: "12px", color: "#72523c", fontStyle: "bold" }).setDepth(31);
      this.targetText = this.label(215, 112, "點單：蝦餃", { fontFamily: FONT, fontSize: "20px", color: "#a43c34", fontStyle: "bold" }).setOrigin(0.5).setDepth(31);
      this.phaseText = this.label(398, 91, "先記位置", { fontFamily: FONT, fontSize: "12px", color: "#72523c", fontStyle: "bold" }).setOrigin(1, 0).setDepth(31);
      this.nextWave();
    }

    private clearBaskets() {
      this.npcTimer?.remove(false);
      this.baskets.forEach((basket) => basket.container.destroy(true));
      this.baskets = [];
    }

    private nextWave() {
      if (this.finished) return;
      if (this.wave >= 8) { this.finish(true); return; }
      this.clearBaskets(); this.transitioning = false; this.choosing = false;
      const safeTargets = DIM_SUM.slice(0, 6);
      this.targetDish = safeTargets[this.wave % safeTargets.length];
      const others = Phaser.Utils.Array.Shuffle(DIM_SUM.filter((dish) => dish !== this.targetDish).slice());
      const options = Phaser.Utils.Array.Shuffle([this.targetDish, ...others.slice(0, 3)]);
      this.progressText.setText(`第 ${this.wave + 1} / 8 輪`); this.targetText.setText(`點單：${this.targetDish}`); this.phaseText.setText("先記位置");
      const positions = [{ x: 142, y: 365, scale: 0.74 }, { x: 290, y: 365, scale: 0.74 }, { x: 116, y: 505, scale: 1 }, { x: 314, y: 505, scale: 1 }];
      options.forEach((dish, index) => this.makeBasket(positions[index].x, positions[index].y, positions[index].scale, dish));
      this.toast(this.wave === 0 ? "四籠會開蓋一秒：記住點單嘅點心喺邊" : "先睇位置，合蓋後再按點單搵出嚟");
      this.time.delayedCall(1500, () => this.closeLids());
    }

    private makeBasket(x: number, y: number, scale: number, dish: string) {
      const container = this.add.container(x, y).setDepth(38);
      const shadow = this.add.ellipse(7, 15, 134, 70, 0x071013, 0.62);
      const base = this.add.ellipse(0, 0, 128, 74, 0xb87934).setStrokeStyle(6, 0x39271d).setInteractive({ useHandCursor: true });
      const food = this.add.ellipse(0, -3, 108, 52, 0xf0c16c).setStrokeStyle(4, 0x7a4a27);
      const label = this.label(0, -3, dish, { fontFamily: FONT, fontSize: "17px", color: "#6f2c27", fontStyle: "bold", align: "center" }).setOrigin(0.5);
      const lid = this.add.ellipse(0, -5, 124, 68, 0xd49a4b).setStrokeStyle(6, 0x4b2d1c).setVisible(false);
      const knob = this.add.rectangle(0, -10, 28, 9, 0x7a4a27).setStrokeStyle(3, 0x39271d).setVisible(false);
      lid.setData("knob", knob);
      container.add([shadow, base, food, label, lid, knob]); container.setScale(scale);
      const basket = { container, base, lid, label, dish };
      this.baskets.push(basket);
      base.on("pointerdown", () => this.chooseBasket(basket));
    }

    private closeLids() {
      if (this.finished || this.transitioning) return;
      this.choosing = true; this.phaseText.setText("已合蓋，快搵");
      this.baskets.forEach((basket) => {
        basket.label.setVisible(false); basket.lid.setVisible(true); (basket.lid.getData("knob") as Phaser.GameObjects.Rectangle).setVisible(true);
      });
      this.toast(`而家撳出「${this.targetDish}」，阿伯三秒後就會落筷`);
      this.npcTimer = this.time.delayedCall(3200, () => this.npcSteals());
    }

    private chooseBasket(basket: (typeof this.baskets)[number]) {
      if (!this.choosing || this.paused || this.finished || this.transitioning) return;
      this.transitioning = true; this.npcTimer?.remove(false);
      this.baskets.forEach((item) => { item.lid.setVisible(false); (item.lid.getData("knob") as Phaser.GameObjects.Rectangle).setVisible(false); item.label.setVisible(true); });
      const correct = basket.dish === this.targetDish;
      if (correct) {
        this.addScore(180); this.burst(basket.container.x, basket.container.y); this.stamp(basket.container.x, basket.container.y - 70, "記啱位置！");
      } else {
        this.stamp(basket.container.x, basket.container.y - 70, "開錯籠", false); this.toast(`點單要 ${this.targetDish}，呢籠係 ${basket.dish}`, false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
      }
      this.wave += 1; this.time.delayedCall(650, () => this.nextWave());
    }

    private npcSteals() {
      if (this.finished || this.transitioning) return;
      this.transitioning = true; this.stamp(215, 420, "阿伯夾走咗！", false); this.toast("諗得太耐，畀人夾走咗件點心", false);
      if (this.loseLife() <= 0) { this.finish(false); return; }
      this.wave += 1; this.time.delayedCall(650, () => this.nextWave());
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.clearBaskets(); this.time.removeAllEvents();
      const normalized = Math.min(100, Math.round(this.score / 14.4));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "點心只開蓋一瞬間，合蓋後既要記位置又要對點單，仲要面對身邊人催促。餐牌清楚啲、侍應多等幾秒，長者就可以從容好多。" : "短暫睇清之後仲要記住位置，任何人喺催促之下都可能開錯籠。畀長者多一點確認時間，比怪佢手慢更有用。"));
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
    private meterZoneStart = 0;
    private meterZoneEnd = 0;
    private transitioning = false;
    private readonly routes = ["旺角", "北角", "觀塘"];

    constructor() { super("minibus"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("minibus-bg", true).setTint(0xcbd3ce);
      this.hud("截小巴");
      this.add.rectangle(215, 110, 392, 58, 0xf2dca5, 0.97).setStrokeStyle(5, 0x162328).setDepth(30);
      this.statusText = this.label(215, 110, "第 1 程 · 等旺角車", { fontFamily: FONT, fontSize: "17px", color: "#162328", fontStyle: "bold" }).setOrigin(0.5).setDepth(31);
      this.groundedCharacter("coarse-minibus", 215, 620, 168, 276, 34);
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
      this.makeButton("見啱車就揚手！", () => this.flagBus()); this.spawnBus();
      this.toast("先睇清目的地，再等小巴駛入黃色區域");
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
        this.stamp(215, 250, !inZone ? "太早／太遲" : "睇錯目的地", false); this.toast(!inZone ? "小巴未駛入黃色等車位" : `呢架去 ${this.activeRoute}，唔係你要去嘅地方`, false);
        if (this.loseLife() <= 0) this.finish(false);
      }
    }

    private startMeterStage(stage: "card" | "stop") {
      this.clearStage(); this.stage = stage; this.transitioning = false;
      const isCard = stage === "card";
      this.statusText.setText(isCard ? `第 ${this.round + 1} 程 · 拍八達通` : `第 ${this.round + 1} 程 · 上車企穩`);
      const panel = this.add.rectangle(215, 360, 352, 150, 0x142328, 0.94).setStrokeStyle(5, 0xd6bf80).setDepth(40);
      const track = this.add.rectangle(215, 385, 292, 34, 0x7f332f).setStrokeStyle(5, 0x071013).setDepth(41);
      const zoneWidths = isCard ? [92, 76, 60] : [82, 66, 50];
      const zoneWidth = zoneWidths[Math.min(this.round, zoneWidths.length - 1)];
      const zoneX = Phaser.Math.Between(Math.ceil(78 + zoneWidth / 2), Math.floor(352 - zoneWidth / 2));
      this.meterZoneStart = zoneX - zoneWidth / 2;
      this.meterZoneEnd = zoneX + zoneWidth / 2;
      const zone = this.add.rectangle(zoneX, 385, zoneWidth, 26, 0x55a96c).setDepth(42);
      this.needle = this.add.rectangle(72, 385, 9, 50, 0xfff0c7).setStrokeStyle(3, 0x162328).setDepth(43);
      const hint = this.label(215, 325, isCard ? "黃針入綠色區就拍卡" : "黃針入綠色區就企穩", { fontFamily: FONT, fontSize: "15px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5).setDepth(43);
      this.stageObjects.push(panel, track, zone, this.needle, hint);
      const meterDurations = isCard ? [1100, 880, 680] : [980, 760, 560];
      this.tweens.add({ targets: this.needle, x: 358, duration: meterDurations[Math.min(this.round, meterDurations.length - 1)], yoyo: true, repeat: -1, ease: "Linear" });
      this.makeButton(isCard ? "拍卡  嘟！" : "企穩扶好！", () => this.hitMeter());
      this.toast(isCard ? "綠色區每次位置都唔同，越後越窄、黃針越快" : "車廂一開車就搖，趁黃針入綠色區企穩");
    }

    private hitMeter() {
      if (this.paused || this.finished || this.transitioning || !this.needle) return;
      const success = this.needle.x >= this.meterZoneStart && this.needle.x <= this.meterZoneEnd;
      if (!success) {
        this.stamp(215, 285, this.stage === "card" ? "拍唔到" : "企唔穩", false); this.toast("反應窗口好短，睇準綠色區再試一次", false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
        this.transitioning = true; const retry = this.stage === "card" ? "card" : "stop"; this.time.delayedCall(500, () => this.startMeterStage(retry)); return;
      }
      this.transitioning = true; this.addScore(180); this.burst(this.needle.x, 385); this.stamp(215, 285, this.stage === "card" ? "嘟到！" : "企穩喇！");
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
      this.time.delayedCall(430, () => onComplete(normalized, success ? "睇清小巴目的地、及時揚手、拍卡再喺開車前企穩，每一步都只得好短反應時間。對視力同動作較慢嘅長者，一程車其實係連續考試。" : "睇錯車牌、拍唔到卡或者企唔穩，未必係大意。字牌細、架車快、後面又有人催，畀長者多幾秒同更清楚嘅提示，已經差好遠。"));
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
    private walkerShadow!: Phaser.GameObjects.Ellipse;
    private walkButton!: Phaser.GameObjects.Rectangle;
    private walkLabel!: Phaser.GameObjects.Text;
    private durations = [17, 15, 13];
    private countdownElapsed = 0;
    private movementScore = 0;
    private transitioning = false;

    constructor() { super("crossing"); }
    preload() { this.preloadAssets(); }
    create() {
      this.prepareViewport();
      this.background("crossing-bg");
      this.hud("綠燈趕路");
      this.drawStatus();
      const walkerParts = this.groundedCharacter("coarse-walk", 50, 465, 78, 125, 35);
      this.walker = walkerParts.sprite;
      this.walkerShadow = walkerParts.shadow;
      this.drawControl();
      this.startRound();
      this.input.keyboard?.on("keydown-SPACE", () => this.setWalking(true));
      this.input.keyboard?.on("keyup-SPACE", () => this.setWalking(false));
    }

    update(_time: number, delta: number) {
      if (this.paused || this.finished || this.transitioning) return;
      const frameDelta = Math.min(delta, 100);
      this.step(frameDelta);
      if (this.finished || this.transitioning) return;
      this.countdownElapsed += frameDelta;
      while (this.countdownElapsed >= 1000 && !this.finished && !this.transitioning) {
        this.countdownElapsed -= 1000;
        this.tick();
      }
    }

    private drawStatus() {
      this.add.rectangle(215, 115, 398, 65, 0xf2dca5).setStrokeStyle(5, 0x162328).setDepth(30);
      this.roundText = this.label(34, 92, "第 1 / 3 次", { fontFamily: FONT, fontSize: "12px", color: "#7d4936", fontStyle: "bold" }).setDepth(31);
      this.label(34, 112, "趕喺綠燈內過到對面", { fontFamily: FONT, fontSize: "15px", color: "#162328", fontStyle: "bold" }).setDepth(31);
      this.countdownText = this.label(388, 91, "17", { fontFamily: FONT, fontSize: "32px", color: "#2d9c55", fontStyle: "bold", stroke: "#162328", strokeThickness: 3 }).setOrigin(1, 0).setDepth(31);
      this.add.rectangle(215, 156, 342, 15, 0x162328).setStrokeStyle(3, 0xf5e4b6).setDepth(30);
      this.progressFill = this.add.rectangle(45, 156, 0, 9, 0x55b96f).setOrigin(0, 0.5).setDepth(31);
    }

    private drawControl() {
      this.add.rectangle(215, 594, 354, 58, 0x101a1e).setStrokeStyle(4, 0xd9c387).setDepth(40);
      this.label(50, 568, "步伐穩定", { fontFamily: FONT, fontSize: "11px", color: "#fff0c7", fontStyle: "bold" }).setDepth(42);
      this.add.rectangle(215, 600, 294, 22, 0xa43c34).setStrokeStyle(4, 0x162328).setDepth(41);
      this.add.rectangle(188, 600, 150, 18, 0x54a767).setDepth(42);
      this.strainNeedle = this.add.rectangle(93, 600, 8, 30, 0xfff0c7).setStrokeStyle(2, 0x162328).setDepth(43);
      this.label(73, 615, "穩", { fontFamily: FONT, fontSize: "10px", color: "#fff0c7", fontStyle: "bold" }).setDepth(43);
      this.label(335, 615, "跌", { fontFamily: FONT, fontSize: "10px", color: "#fff0c7", fontStyle: "bold" }).setDepth(43);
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
      this.walkLabel.setText(value ? "行緊！放手企穩" : "按住行  ▶");
      this.walker.setTexture(value ? "coarse-walk" : "coarse-stand");
    }

    private startRound() {
      this.progress = 0; this.strain = 28; this.holding = false; this.transitioning = false; this.countdownElapsed = 0; this.movementScore = 0;
      this.countdown = this.durations[this.round];
      this.roundText.setText(`第 ${this.round + 1} / 3 次`);
      this.countdownText.setText(String(this.countdown)).setColor("#2d9c55");
      this.walker?.setPosition(50, 465).setTexture("coarse-stand");
      this.walkerShadow?.setPosition(50, 467);
      this.progressFill?.setDisplaySize(0, 9);
      this.toast(this.round === 0 ? "按住綠色掣前進；步伐太搖就放手休息" : "綠燈時間短咗，留意穩定條！");
    }

    private step(delta: number) {
      const frameScale = delta / 100;
      if (this.holding) {
        this.progress = Math.min(100, this.progress + 1.25 * frameScale);
        this.strain = Math.min(100, this.strain + 2.25 * frameScale);
        if (this.strain >= 22 && this.strain <= 78) {
          this.movementScore += frameScale;
          const points = Math.floor(this.movementScore);
          if (points > 0) { this.movementScore -= points; this.addScore(points); }
        }
      } else this.strain = Math.max(8, this.strain - 3.5 * frameScale);
      this.progressFill.setDisplaySize(3.42 * this.progress, 9);
      this.strainNeedle.x = 68 + this.strain * 2.94;
      this.walker.x = 50 + this.progress * 3.3;
      this.walker.y = 465 + (this.holding ? Math.sin(this.progress * Math.PI / 4) * 1.5 : 0);
      this.walkerShadow.x = this.walker.x;
      if (this.strain >= 98) this.stumble();
      if (!this.finished && this.progress >= 100) this.crossed();
    }

    private stumble() {
      this.holding = false; this.strain = 48; this.progress = Math.max(0, this.progress - 11); this.combo = 0;
      this.setWalking(false); this.stamp(this.walker.x, 405, "企唔穩！", false); this.toast("行得太急，放手等步伐返到綠色", false);
      if (this.loseLife() <= 0) this.finish(false);
    }

    private crossed() {
      if (this.finished) return;
      this.holding = false; this.transitioning = true; this.combo += 1; this.addScore(230 + this.countdown * 10 + this.combo * 25);
      this.burst(370, 445, 0x55b96f); this.stamp(330, 395, this.countdown >= 3 ? "趕得切！" : "最後一秒！");
      this.round += 1;
      if (this.round >= 3) this.finish(true); else this.time.delayedCall(700, () => this.startRound());
    }

    private tick() {
      if (this.paused || this.finished || this.transitioning) return;
      this.countdown -= 1; this.countdownText.setText(String(Math.max(0, this.countdown)));
      if (this.countdown <= 5) this.countdownText.setColor("#df5441");
      if (this.countdown <= 0 && this.progress < 100) {
        this.holding = false; this.transitioning = true; this.stamp(215, 390, "轉紅燈！", false); this.toast("綠燈完咗，陳太仲未過到對面", false);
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
      this.time.delayedCall(430, () => onComplete(normalized, success ? "綠燈倒數唔會因為步伐慢而暫停。對需要企穩、休息或者推住購物車嘅長者，短短一條斑馬線都係速度同安全之間嘅拉扯。" : "趕唔切綠燈唔代表唔守規則。倒數太短、路面壓力同身體穩定性疊埋一齊，會令過馬路變成冒險。"));
    }
  }

  class PhoneScene extends CoarsePixelScene {
    private callIndex = 0;
    private callSeconds = 5;
    private combo = 0;
    private calls: Array<(typeof CALLS)[number]> = [];
    private popupCallIndexes = new Set<number>();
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
      const safeCalls = Phaser.Utils.Array.Shuffle(CALLS.filter((call) => call.safe)).slice(0, 5);
      const scamCalls = Phaser.Utils.Array.Shuffle(CALLS.filter((call) => !call.safe)).slice(0, 5);
      this.calls = Phaser.Utils.Array.Shuffle([...safeCalls, ...scamCalls]);
      this.popupCallIndexes = new Set(Phaser.Utils.Array.Shuffle(Array.from({ length: this.calls.length - 2 }, (_, index) => index + 1)).slice(0, 3));
      this.background("phone-bg");
      this.hud("來電拆招");
      this.drawProgress();
      this.drawPhone();
      this.drawButtons();
      this.groundedCharacter("coarse-phone", 72, 650, 92, 178, 35);
      this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
      this.nextCall();
    }

    private drawProgress() {
      this.add.rectangle(215, 101, 394, 43, 0xf2dca5).setStrokeStyle(5, 0x162328).setDepth(35);
      this.progressText = this.label(35, 90, `來電 1 / ${this.calls.length}`, { fontFamily: FONT, fontSize: "13px", color: "#162328", fontStyle: "bold" }).setDepth(36);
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
      const badge = this.label(0, -35, "限時大獎！", { fontFamily: FONT, fontSize: "18px", color: "#a43c34", fontStyle: "bold" }).setOrigin(0.5);
      const copy = this.label(0, 12, "撳呢度免費領取\n（廣告遮住來電）", { fontFamily: FONT, fontSize: "12px", color: "#5c4935", fontStyle: "bold", align: "center" }).setOrigin(0.5);
      const close = this.add.rectangle(95, -57, 31, 31, 0xa43c34).setStrokeStyle(4, 0x162328).setInteractive({ useHandCursor: true });
      const closeText = this.label(95, -57, "×", { fontFamily: FONT, fontSize: "20px", color: "#fff0c7", fontStyle: "bold" }).setOrigin(0.5);
      this.popup.add([popShadow, popCard, badge, copy, close, closeText]);
      close.on("pointerdown", () => this.closePopup());
    }

    private drawButtons() {
      this.add.rectangle(201, 624, 112, 72, 0x071013).setDepth(40);
      const reject = this.add.rectangle(197, 619, 112, 72, 0xd94d40).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(41);
      this.label(197, 619, "收線\n騙徒", { fontFamily: FONT, fontSize: "18px", color: "#fff0c7", fontStyle: "bold", align: "center" }).setOrigin(0.5).setDepth(42);
      this.add.rectangle(337, 624, 112, 72, 0x071013).setDepth(40);
      const accept = this.add.rectangle(333, 619, 112, 72, 0x3f9e58).setStrokeStyle(6, 0x162328).setInteractive({ useHandCursor: true }).setDepth(41);
      this.label(333, 619, "接聽\n熟人", { fontFamily: FONT, fontSize: "18px", color: "#fff0c7", fontStyle: "bold", align: "center" }).setOrigin(0.5).setDepth(42);
      reject.on("pointerdown", () => this.answer(false));
      accept.on("pointerdown", () => this.answer(true));
    }

    private current() { return this.calls[this.callIndex]; }

    private nextCall() {
      if (this.finished) return;
      const call = this.current();
      this.callSeconds = 5; this.blocked = false; this.transitioning = false;
      this.progressText.setText(`來電 ${this.callIndex + 1} / ${this.calls.length}`);
      this.timerText.setText("5");
      this.callerText.setText(call.caller); this.clueText.setText(call.clue); this.numberText.setText(call.number);
      this.popup.setVisible(false);
      this.phoneBody.setAngle(-0.35);
      this.tweens.add({ targets: this.phoneBody, angle: 0.35, duration: 110, yoyo: true, repeat: 3, ease: "Stepped" });
      if (this.popupCallIndexes.has(this.callIndex)) {
        this.blocked = true; this.popup.setVisible(true); this.toast("廣告遮住來電資料，先撳右上角 ×");
      } else this.toast("睇清來電人同講話內容，再決定接聽定收線");
    }

    private closePopup() {
      if (this.paused || this.finished || !this.blocked) return;
      this.blocked = false; this.popup.setVisible(false); this.addScore(25); this.burst(335, 273, 0xf2c94c); this.toast("廣告關咗，快啲睇清楚來電");
    }

    private answer(accept: boolean) {
      if (this.paused || this.finished || this.transitioning) return;
      if (this.blocked) { this.stamp(235, 520, "先關廣告", false); return; }
      const call = this.current();
      const correct = accept === call.safe;
      if (correct) {
        this.combo += 1; this.addScore(100 + this.combo * 18 + this.callSeconds * 8);
        this.burst(235, 330, accept ? 0x3f9e58 : 0xd94d40); this.stamp(235, 500, this.combo > 1 ? `連中 ×${this.combo}` : "判斷啱！");
      } else {
        this.combo = 0; this.addScore(-45); this.stamp(235, 500, call.safe ? "收錯熟人線" : "接咗騙徒電話", false);
        this.toast(call.safe ? "呢個係已儲存嘅熟人來電" : `危險提示：${call.clue}`, false);
        if (this.loseLife() <= 0) { this.finish(false); return; }
      }
      this.transitioning = true; this.callIndex += 1;
      if (this.callIndex >= this.calls.length) this.finish(true); else this.time.delayedCall(480, () => this.nextCall());
    }

    private tick() {
      if (this.paused || this.finished || this.transitioning) return;
      this.callSeconds -= 1; this.timerText.setText(String(Math.max(0, this.callSeconds)));
      if (this.callSeconds <= 0) {
        const call = this.current(); this.combo = 0; this.stamp(235, 500, "錯過來電", false); this.toast(`趕唔切判斷：${call.clue}`, false);
        this.transitioning = true;
        if (this.loseLife() <= 0) this.finish(false); else {
          this.callIndex += 1;
          if (this.callIndex >= this.calls.length) this.finish(false); else this.time.delayedCall(420, () => this.nextCall());
        }
      }
    }

    private finish(success: boolean) {
      if (this.finished) return;
      this.finished = true; this.time.removeAllEvents(); this.popup.setVisible(false);
      const normalized = Math.min(100, Math.round(this.score / 13));
      this.time.delayedCall(430, () => onComplete(normalized, success ? "騙徒來電會用緊迫語氣、陌生號碼同遮眼廣告搶走判斷時間。見到驗證碼同轉賬要求就當係紅燈，可以幫屋企人多守一道門。" : "字細、彈窗多、來電又急，任何人都可能撳錯。與其責怪長者，不如一齊學識睇號碼、睇要求，慢一點先決定。"));
    }
  }

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 430 * RENDER_SCALE,
    height: 760 * RENDER_SCALE,
    parent,
    backgroundColor: "#10232b",
    fps: { target: 60, min: 30, smoothStep: true },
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
