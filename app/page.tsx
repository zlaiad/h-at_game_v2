"use client";

import { useCallback, useState } from "react";
import { PhaserGame } from "./game/PhaserGame";
import type { GameLevel } from "./game/createGame";

type Screen = "home" | "how" | GameLevel | "result";
type Pose = "stand" | "hail" | "grab" | "win";

function Sprite({ pose = "stand", className = "" }: { pose?: Pose; className?: string }) {
  return <div className={`sprite sprite-${pose} ${className}`} role="img" aria-label={`陳太：${pose}`} />;
}

function Home({ choose }: { choose: (level: GameLevel) => void }) {
  return <main className="phone home-v2">
    <div className="home-scene" />
    <header className="brand"><p>香港生活體感遊戲</p><h1>阿婆嘅一日</h1><span>Phaser 3 引擎試玩版</span></header>
    <Sprite pose="stand" className="home-chan" />
    <section className="mission-panel">
      <div className="mission-head"><b>揀一程出發</b><small>遊戲引擎版 · 2 關</small></div>
      <button data-testid="level-minibus" className="mission red" onClick={() => choose("minibus")}>
        <span className="mission-time">10:00</span><i>🚐</i><span><strong>截小巴三連擊</strong><small>Tween 移動 · 節拍 · 手勢</small></span><b>›</b>
      </button>
      <button data-testid="level-dimsum" className="mission gold" onClick={() => choose("dimsum")}>
        <span className="mission-time">08:00</span><i>♨</i><span><strong>茶樓點心爭奪戰</strong><small>訂單連擊 · 粒子 · 搶先壓力</small></span><b>›</b>
      </button>
    </section>
  </main>;
}

const HOW = {
  minibus: { time: "上午 10:00", title: "一程車，三個考驗", body: "截中三架正確目的地小巴，再拍準三次八達通，最後向上滑三次大嗌「有落！」。引擎會即時計算位置和手勢。", pose: "hail" as Pose },
  dimsum: { time: "早上 8:00", title: "照住點心紙，連續落手", body: "依次序完成四張點心單。按住「眯眼」才能看清，但阿伯的搶先條會加速；落錯手還會扣分。", pose: "grab" as Pose },
};

function How({ level, start, back }: { level: GameLevel; start: () => void; back: () => void }) {
  const copy = HOW[level];
  return <main className={`phone how-v2 ${level}`}>
    <button className="round-back" onClick={back} aria-label="返回">‹</button>
    <div className="how-scene" /><Sprite pose={copy.pose} className="how-chan" />
    <section className="how-card"><p>PHASER 3 · {copy.time}</p><h2>{copy.title}</h2>
      <div className="how-icons">{level === "minibus" ? <><span>🚐</span><i>→</i><span>💳</span><i>→</i><span>☝️</span></> : <><span>📋</span><i>→</i><span>🥟</span><i>→</i><span>✨</span></>}</div>
      <p className="how-body">{copy.body}</p><button data-testid="start-level" className="big-cta" onClick={start}>用遊戲引擎開波！</button>
    </section>
  </main>;
}

function Result({ level, score, note, replay, home }: { level: GameLevel; score: number; note: string; replay: () => void; home: () => void }) {
  const grade = score >= 90 ? "勁" : score >= 60 ? "靚" : "穩";
  return <main className="phone result-v2"><div className="result-rays"/><Sprite pose="win" className="result-chan"/><p>{level === "minibus" ? "成功落車" : "飲茶完成"}</p><h2>{grade}！</h2><div className="result-score"><b>{score}</b><span>分</span></div><section><strong>原來每日都要咁趕</strong><p>{note}</p></section><button className="big-cta" onClick={replay}>再玩一次</button><button className="plain" onClick={home}>揀另一關</button></main>;
}

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>("home"), [level, setLevel] = useState<GameLevel>("minibus"), [score, setScore] = useState(0), [note, setNote] = useState("");
  const choose = (next: GameLevel) => { setLevel(next); setScreen("how"); };
  const finish = useCallback((nextScore: number, nextNote: string) => { setScore(nextScore); setNote(nextNote); setScreen("result"); }, []);
  if (screen === "home") return <Home choose={choose}/>;
  if (screen === "how") return <How level={level} start={() => setScreen(level)} back={() => setScreen("home")}/>;
  if (screen === "minibus" || screen === "dimsum") return <PhaserGame level={screen} onComplete={finish} onQuit={() => setScreen("home")}/>;
  return <Result level={level} score={score} note={note} replay={() => setScreen("how")} home={() => setScreen("home")}/>;
}
