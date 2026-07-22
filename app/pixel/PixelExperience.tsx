"use client";

import { useCallback, useState } from "react";
import { PixelPhaserGame } from "./game/PixelPhaserGame";
import type { PixelLevel } from "./game/createPixelGame";
import s from "./pixel.module.css";

type Screen = "home" | PixelLevel | "result";

const LEVEL_TITLES: Record<PixelLevel, string> = {
  taichi: "太極雲手",
  dimsum: "點心手快",
  minibus: "截小巴",
  crossing: "綠燈趕路",
  phone: "來電拆招",
};

function PixelApo({ pose, className = "" }: { pose: "stand" | "win"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${s.apo} ${className}`} src={`/pixel/apo-coarse-${pose}.png`} alt="像素陳太" />;
}

function Home({ choose }: { choose: (level: PixelLevel) => void }) {
  return <main className={`${s.phone} ${s.home}`}>
    <div className={s.heroScene} />
    <div className={s.topBar}><span>♥ × 3</span><b>今日生活挑戰</b><em>5 關任揀</em></div>
    <header className={s.brand}><small>香港生活體感遊戲</small><h1>阿婆嘅一日</h1><p>每個場景，體驗一件生活小事。</p></header>
    <PixelApo pose="stand" className={s.homeApo} />
    <section className={s.menuPanel}>
      <div className={s.panelLabel}>5 個生活挑戰</div>
      <button data-testid="pixel-level-taichi" className={`${s.levelButton} ${s.gold}`} onClick={() => choose("taichi")}>
        <i>晨</i><strong>太極雲手</strong><b aria-hidden="true">▶</b>
      </button>
      <button data-testid="pixel-level-dimsum" className={`${s.levelButton} ${s.red}`} onClick={() => choose("dimsum")}>
        <i>茶</i><strong>點心手快</strong><b aria-hidden="true">▶</b>
      </button>
      <button data-testid="pixel-level-minibus" className={`${s.levelButton} ${s.blue}`} onClick={() => choose("minibus")}>
        <i>巴</i><strong>截小巴</strong><b aria-hidden="true">▶</b>
      </button>
      <button data-testid="pixel-level-crossing" className={`${s.levelButton} ${s.green}`} onClick={() => choose("crossing")}>
        <i>行</i><strong>綠燈趕路</strong><b aria-hidden="true">▶</b>
      </button>
      <button data-testid="pixel-level-phone" className={`${s.levelButton} ${s.orange}`} onClick={() => choose("phone")}>
        <i>電</i><strong>來電拆招</strong><b aria-hidden="true">▶</b>
      </button>
    </section>
  </main>;
}

function Result({ level, score, note, replay, home }: { level: PixelLevel; score: number; note: string; replay: () => void; home: () => void }) {
  const title = score >= 85 ? "超級醒目！" : score >= 55 ? "順利完成！" : "慢慢嚟都得";
  return <main className={`${s.phone} ${s.result}`}>
    <div className={s.resultTop}><span>任務完成</span><b>{LEVEL_TITLES[level]}</b></div>
    <h2>{title}</h2>
    <PixelApo pose="win" className={s.resultApo} />
    <div className={s.scoreBox}><b>{score}</b><span>分</span></div>
    <section className={s.note}><small>生活觀察</small><p>{note}</p></section>
    <button className={s.primary} onClick={replay}>再玩一次</button>
    <button className={s.secondary} onClick={home}>返回主頁</button>
  </main>;
}

export function PixelExperience() {
  const [screen, setScreen] = useState<Screen>("home");
  const [level, setLevel] = useState<PixelLevel>("crossing");
  const [score, setScore] = useState(0);
  const [note, setNote] = useState("");
  const choose = (next: PixelLevel) => { setLevel(next); setScreen(next); };
  const complete = useCallback((nextScore: number, nextNote: string) => {
    setScore(nextScore); setNote(nextNote); setScreen("result");
  }, []);
  if (screen === "home") return <Home choose={choose} />;
  if (screen !== "home" && screen !== "result") return <PixelPhaserGame level={screen} onComplete={complete} onQuit={() => setScreen("home")} />;
  return <Result level={level} score={score} note={note} replay={() => setScreen(level)} home={() => setScreen("home")} />;
}
