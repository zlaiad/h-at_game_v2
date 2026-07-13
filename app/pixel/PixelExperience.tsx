"use client";

import { useCallback, useState } from "react";
import { PixelPhaserGame } from "./game/PixelPhaserGame";
import type { PixelLevel } from "./game/createPixelGame";
import s from "./pixel.module.css";

type Screen = "home" | PixelLevel | "result";

const LEVEL_TITLES: Record<PixelLevel, string> = {
  taichi: "太极云手",
  dimsum: "点心手快",
  minibus: "截小巴",
  crossing: "绿灯赶路",
  phone: "来电拆招",
};

function PixelApo({ pose, className = "" }: { pose: "stand" | "win"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${s.apo} ${className}`} src={`/pixel/apo-coarse-${pose}.png`} alt="像素陈太" />;
}

function Home({ choose }: { choose: (level: PixelLevel) => void }) {
  return <main className={`${s.phone} ${s.home}`}>
    <div className={s.heroScene} />
    <div className={s.topBar}><span>♥ × 3</span><b>粗像素版</b><em>PHASER 3</em></div>
    <header className={s.brand}><small>香港生活体感游戏</small><h1>阿婆嘅一日</h1><p>同一场景，玩尽一件生活小事。</p></header>
    <PixelApo pose="stand" className={s.homeApo} />
    <section className={s.menuPanel}>
      <div className={s.panelLabel}>5 个生活挑战</div>
      <button data-testid="pixel-level-taichi" className={`${s.levelButton} ${s.gold}`} onClick={() => choose("taichi")}>
        <i>晨</i><span><small>公园 · 拖动跟随轨迹</small><strong>太极云手</strong><em>跟住光点慢慢画，急不得</em></span><b>▶</b>
      </button>
      <button data-testid="pixel-level-dimsum" className={`${s.levelButton} ${s.red}`} onClick={() => choose("dimsum")}>
        <i>茶</i><span><small>茶楼 · 按住看清</small><strong>点心手快</strong><em>睇清楚先松手，阿伯都在抢</em></span><b>▶</b>
      </button>
      <button data-testid="pixel-level-minibus" className={`${s.levelButton} ${s.blue}`} onClick={() => choose("minibus")}>
        <i>巴</i><span><small>街口 · 三段节奏判断</small><strong>截小巴</strong><em>扬手、拍卡、及时喊有落</em></span><b>▶</b>
      </button>
      <button data-testid="pixel-level-crossing" className={`${s.levelButton} ${s.green}`} onClick={() => choose("crossing")}>
        <i>行</i><span><small>斑马线 · 按住与松手</small><strong>绿灯赶路</strong><em>按住前进，松手站稳，赶上倒数</em></span><b>▶</b>
      </button>
      <button data-testid="pixel-level-phone" className={`${s.levelButton} ${s.orange}`} onClick={() => choose("phone")}>
        <i>电</i><span><small>客厅 · 快速来电判断</small><strong>来电拆招</strong><em>接家人、挂骗局，关闭遮眼广告</em></span><b>▶</b>
      </button>
    </section>
  </main>;
}

function Result({ level, score, note, replay, home }: { level: PixelLevel; score: number; note: string; replay: () => void; home: () => void }) {
  const title = score >= 85 ? "超级醒目！" : score >= 55 ? "顺利完成！" : "慢慢来都得";
  return <main className={`${s.phone} ${s.result}`}>
    <div className={s.resultTop}><span>任务完成</span><b>{LEVEL_TITLES[level]}</b></div>
    <h2>{title}</h2>
    <PixelApo pose="win" className={s.resultApo} />
    <div className={s.scoreBox}><b>{score}</b><span>分</span></div>
    <section className={s.note}><small>生活观察</small><p>{note}</p></section>
    <button className={s.primary} onClick={replay}>再玩一次</button>
    <button className={s.secondary} onClick={home}>选择另一关</button>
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
