"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { PixelPhaserGame } from "./game/PixelPhaserGame";
import type { PixelLevel } from "./game/createPixelGame";
import s from "./pixel.module.css";

type Screen = "home" | PixelLevel | "result";

function PixelApo({ pose, className = "" }: { pose: "stand" | "win"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${s.apo} ${className}`} src={`/pixel/apo-${pose}.png`} alt="像素陈太" />;
}

function Home({ choose }: { choose: (level: PixelLevel) => void }) {
  return <main className={`${s.phone} ${s.home}`}>
    <div className={s.heroScene} />
    <div className={s.topBar}><span>♥ × 3</span><b>像素试玩版</b><Link href="/">手绘版 ↗</Link></div>
    <header className={s.brand}><small>香港生活体感游戏</small><h1>阿婆嘅一日</h1><p>同一场景，玩尽一件生活小事。</p></header>
    <PixelApo pose="stand" className={s.homeApo} />
    <section className={s.menuPanel}>
      <div className={s.panelLabel}>选择今日行程</div>
      <button data-testid="pixel-level-market" className={`${s.levelButton} ${s.green}`} onClick={() => choose("market")}>
        <i>鱼</i><span><small>街市 · 单一鱼菜档</small><strong>街市抢鲜</strong><em>看清清单，在丰富摊档里拣啱货</em></span><b>▶</b>
      </button>
      <button data-testid="pixel-level-twodish" className={`${s.levelButton} ${s.orange}`} onClick={() => choose("twodish")}>
        <i>餸</i><span><small>两餸饭 · 单一餐柜</small><strong>两餸饭配对</strong><em>望两秒订单，在六格餸菜中配餐</em></span><b>▶</b>
      </button>
    </section>
  </main>;
}

function Result({ level, score, note, replay, home }: { level: PixelLevel; score: number; note: string; replay: () => void; home: () => void }) {
  const title = score >= 85 ? "超级醒目！" : score >= 55 ? "顺利完成！" : "慢慢来都得";
  return <main className={`${s.phone} ${s.result}`}>
    <div className={s.resultTop}><span>任务完成</span><b>{level === "market" ? "街市抢鲜" : "两餸饭配对"}</b></div>
    <h2>{title}</h2>
    <PixelApo pose="win" className={s.resultApo} />
    <div className={s.scoreBox}><b>{score}</b><span>分</span></div>
    <section className={s.note}><small>生活观察</small><p>{note}</p></section>
    <button className={s.primary} onClick={replay}>再玩一次</button>
    <button className={s.secondary} onClick={home}>选择另一关</button>
    <Link className={s.compare} href="/">返回手绘版比较</Link>
  </main>;
}

export function PixelExperience() {
  const [screen, setScreen] = useState<Screen>("home");
  const [level, setLevel] = useState<PixelLevel>("market");
  const [score, setScore] = useState(0);
  const [note, setNote] = useState("");
  const choose = (next: PixelLevel) => { setLevel(next); setScreen(next); };
  const complete = useCallback((nextScore: number, nextNote: string) => {
    setScore(nextScore); setNote(nextNote); setScreen("result");
  }, []);
  if (screen === "home") return <Home choose={choose} />;
  if (screen === "market" || screen === "twodish") return <PixelPhaserGame level={screen} onComplete={complete} onQuit={() => setScreen("home")} />;
  return <Result level={level} score={score} note={note} replay={() => setScreen(level)} home={() => setScreen("home")} />;
}
