"use client";

import { useCallback, useState } from "react";
import { PhaserGame } from "./game/PhaserGame";
import type { GameLevel } from "./game/createGame";

type Screen = "home" | "how" | GameLevel | "result";
type Pose = "stand" | "reach" | "think" | "win";

const POSES: Record<Pose, string> = {
  stand: "/apo-stand.png",
  reach: "/apo-reach.png",
  think: "/apo-think.png",
  win: "/apo-win.png",
};

function Apo({ pose = "stand", className = "" }: { pose?: Pose; className?: string }) {
  // Static PNGs intentionally bypass vinext's unavailable development image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <div className={`apo ${className}`}><img src={POSES[pose]} alt="陳太" /></div>;
}

function Home({ choose }: { choose: (level: GameLevel) => void }) {
  return <main className="phone paper-home">
    <div className="print-sun" />
    <div className="market-strip" />
    <header className="paper-brand">
      <p>香港生活體感遊戲 · 全新手繪版</p>
      <h1><span>阿婆嘅</span>一日</h1>
      <b>跟陳太行入城市日常，<br />玩一場你未必留意過嘅小挑戰。</b>
    </header>
    <Apo pose="stand" className="home-apo" />
    <span className="collage-note">今日買餸<br />唔可以慢！</span>
    <section className="level-sheet">
      <div className="sheet-heading"><span>今日兩站</span><small>PHASER 3 · 可玩原型</small></div>
      <button data-testid="level-market" className="level-ticket market-ticket" onClick={() => choose("market")}>
        <i>01</i><span><small>街市 · 45 秒</small><strong>街市搶鮮</strong><em>睇清清單 · 連擊入袋</em></span><b>→</b>
      </button>
      <button data-testid="level-twodish" className="level-ticket rice-ticket" onClick={() => choose("twodish")}>
        <i>02</i><span><small>兩餸飯 · 記憶戰</small><strong>兩餸飯配對</strong><em>望兩秒 · 憑記憶配餐</em></span><b>→</b>
      </button>
    </section>
  </main>;
}

const HOW = {
  market: {
    kicker: "第一站 · 街市",
    title: "清單會轉，貨品會走",
    body: "睇住陳太張清單，在兩行貨牌中揀啱食材。只可以拎有「鮮」印嘅貨；連續揀啱會加分，揀錯就斷連擊。",
    tags: ["睇清單", "認新鮮", "做連擊"],
    pose: "reach" as Pose,
  },
  twodish: {
    kicker: "第二站 · 兩餸飯",
    title: "望兩秒，記低嗰兩餸",
    body: "外賣單只出現兩秒。記住客人要邊兩餸，再在六格餸菜中配返出來。忘記可以再望，但會扣分。",
    tags: ["望兩秒", "記兩餸", "配返啱"],
    pose: "think" as Pose,
  },
};

function How({ level, start, back }: { level: GameLevel; start: () => void; back: () => void }) {
  const copy = HOW[level];
  return <main className={`phone paper-how ${level}`}>
    <div className="how-photo" />
    <button className="paper-back" onClick={back} aria-label="返回">←</button>
    <Apo pose={copy.pose} className="how-apo" />
    <section className="instruction-sheet">
      <p>{copy.kicker}</p><h2>{copy.title}</h2>
      <div className="how-tags">{copy.tags.map((tag, index) => <span key={tag}><i>{index + 1}</i>{tag}</span>)}</div>
      <p className="instruction-body">{copy.body}</p>
      <button data-testid="start-level" className="paper-cta" onClick={start}>落手玩一局 <b>→</b></button>
    </section>
  </main>;
}

function Result({ level, score, note, replay, home }: { level: GameLevel; score: number; note: string; replay: () => void; home: () => void }) {
  const grade = score >= 86 ? "眼明手快" : score >= 60 ? "漸入佳境" : "慢慢嚟都得";
  return <main className="phone paper-result">
    <div className="result-burst" />
    <p className="result-kicker">{level === "market" ? "買餸任務完成" : "四張外賣單完成"}</p>
    <h2>{grade}</h2>
    <Apo pose="win" className="result-apo" />
    <div className="score-stamp"><b>{score}</b><span>分</span></div>
    <section className="empathy-note"><small>玩完，留低一個觀察</small><p>{note}</p></section>
    <div className="result-actions"><button className="paper-cta" onClick={replay}>再玩一次</button><button className="paper-link" onClick={home}>揀另一關</button></div>
  </main>;
}

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>("home");
  const [level, setLevel] = useState<GameLevel>("market");
  const [score, setScore] = useState(0);
  const [note, setNote] = useState("");
  const choose = (next: GameLevel) => { setLevel(next); setScreen("how"); };
  const finish = useCallback((nextScore: number, nextNote: string) => { setScore(nextScore); setNote(nextNote); setScreen("result"); }, []);
  if (screen === "home") return <Home choose={choose} />;
  if (screen === "how") return <How level={level} start={() => setScreen(level)} back={() => setScreen("home")} />;
  if (screen === "market" || screen === "twodish") return <PhaserGame level={screen} onComplete={finish} onQuit={() => setScreen("home")} />;
  return <Result level={level} score={score} note={note} replay={() => setScreen("how")} home={() => setScreen("home")} />;
}
