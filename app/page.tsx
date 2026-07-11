"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Level = "minibus" | "dimsum";
type Screen = "home" | "how" | Level | "result";
type Pose = "stand" | "hail" | "grab" | "win";

const ROUTES = ["旺角", "觀塘", "佐敦"];
const FOODS = [
  { id: "hargow", icon: "🥟", name: "蝦餃" },
  { id: "siumai", icon: "🟡", name: "燒賣" },
  { id: "bun", icon: "☁️", name: "叉燒包" },
  { id: "feet", icon: "🐾", name: "鳳爪" },
];

function tone(freq = 600, duration = .08) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = "square"; osc.frequency.value = freq; gain.gain.value = .045;
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + duration);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + duration);
  } catch { /* sound is optional */ }
}

function Sprite({ pose = "stand", className = "" }: { pose?: Pose; className?: string }) {
  return <div className={`sprite sprite-${pose} ${className}`} role="img" aria-label={`陳太：${pose}`} />;
}

function Home({ choose }: { choose: (level: Level) => void }) {
  return <main className="phone home-v2">
    <div className="home-scene" />
    <header className="brand">
      <p>香港生活體感遊戲</p>
      <h1>阿婆嘅一日</h1>
      <span>今日陪陳太出門，你頂唔頂得順？</span>
    </header>
    <Sprite pose="stand" className="home-chan" />
    <section className="mission-panel">
      <div className="mission-head"><b>揀一程出發</b><small>重新製作 · 2 關</small></div>
      <button data-testid="level-minibus" className="mission red" onClick={() => choose("minibus")}>
        <span className="mission-time">10:00</span><i>🚐</i><span><strong>截小巴三連擊</strong><small>睇車牌 · 拍卡 · 有落！</small></span><b>›</b>
      </button>
      <button data-testid="level-dimsum" className="mission gold" onClick={() => choose("dimsum")}>
        <span className="mission-time">08:00</span><i>♨</i><span><strong>茶樓點心爭奪戰</strong><small>跟單連擊 · 快過阿伯</small></span><b>›</b>
      </button>
    </section>
  </main>;
}

const HOW = {
  minibus: { time: "上午 10:00", title: "一程車，三個考驗", body: "先認清目的地截車，再拍準八達通節拍，最後向上滑大聲嗌「有落！」。反應慢少少，就可能錯過。", pose: "hail" as Pose },
  dimsum: { time: "早上 8:00", title: "照住點心紙，連續落手", body: "依次序搶齊三籠先算一張單。按住「眯眼」先看得清，但阿伯個筷子已經伸緊過嚟。", pose: "grab" as Pose },
};

function How({ level, start, back }: { level: Level; start: () => void; back: () => void }) {
  const copy = HOW[level];
  return <main className={`phone how-v2 ${level}`}>
    <button className="round-back" onClick={back} aria-label="返回">‹</button>
    <div className="how-scene" />
    <Sprite pose={copy.pose} className="how-chan" />
    <section className="how-card">
      <p>第 {level === "minibus" ? "一" : "二"} 關 · {copy.time}</p>
      <h2>{copy.title}</h2>
      <div className="how-icons">{level === "minibus" ? <><span>👀</span><i>→</i><span>💳</span><i>→</i><span>☝️</span></> : <><span>📋</span><i>→</i><span>🥟</span><i>→</i><span>🔥</span></>}</div>
      <p className="how-body">{copy.body}</p>
      <button data-testid="start-level" className="big-cta" onClick={start}>開波！</button>
    </section>
  </main>;
}

type Bus = { id: number; route: string; lane: number };
function Minibus({ finish, quit }: { finish: (score: number, note: string) => void; quit: () => void }) {
  const [stage, setStage] = useState<0 | 1 | 2>(0), [target, setTarget] = useState("旺角"), [buses, setBuses] = useState<Bus[]>([]);
  const [score, setScore] = useState(0), [combo, setCombo] = useState(0), [hits, setHits] = useState(0), [message, setMessage] = useState("睇實車頭牌，截啱先好揚手！");
  const [pulse, setPulse] = useState(""), [swipeStart, setSwipeStart] = useState<number | null>(null);
  const busId = useRef(0), scoreRef = useRef(0), rhythmStart = useRef(Date.now());

  useEffect(() => {
    if (stage !== 0) return;
    const spawn = () => {
      const forced = busId.current % 3 === 1;
      const route = forced ? target : ROUTES[Math.floor(Math.random() * ROUTES.length)];
      const id = busId.current++;
      setBuses(old => [...old.slice(-3), { id, route, lane: id % 2 }]);
      window.setTimeout(() => setBuses(old => old.filter(bus => bus.id !== id)), 4300);
    };
    spawn(); const timer = window.setInterval(spawn, 1250); return () => clearInterval(timer);
  }, [stage, target]);

  function add(points: number) { scoreRef.current += points; setScore(scoreRef.current); }
  function flash(text: string, kind: string) { setMessage(text); setPulse(kind); window.setTimeout(() => setPulse(""), 380); }
  function tapBus(bus: Bus) {
    setBuses(old => old.filter(b => b.id !== bus.id));
    if (bus.route === target) {
      const next = combo + 1; setCombo(next); add(120 + next * 20); tone(760); flash(`截到 ${target}！COMBO ×${next}`, "good");
      const nextHits = hits + 1; setHits(nextHits); setTarget(ROUTES[(ROUTES.indexOf(target) + 1) % ROUTES.length]);
      if (nextHits >= 3) { window.setTimeout(() => { setStage(1); setHits(0); setCombo(0); rhythmStart.current = Date.now(); setMessage("拍準金色區域：嘟！"); }, 500); }
    } else { setCombo(0); add(-50); tone(160, .16); flash(`唔係去 ${target}！`, "bad"); }
  }
  function tapCard() {
    const phase = ((Date.now() - rhythmStart.current) % 1800) / 1800;
    const distance = Math.abs(phase - .5);
    if (distance < .12) {
      add(distance < .055 ? 180 : 120); const next = hits + 1; setHits(next); tone(920); flash(distance < .055 ? "PERFECT！嘟～" : "GOOD！", "good");
      if (next >= 3) window.setTimeout(() => { setStage(2); setHits(0); setMessage("到站喇！向上大力滑——有落！"); }, 450);
    } else { add(-30); tone(170); flash("嘟唔準，再嚟！", "bad"); }
  }
  function endSwipe(y: number) {
    if (swipeStart === null) return;
    if (swipeStart - y > 75) {
      const next = hits + 1; setHits(next); add(150); tone(820); flash("有落——！", "good");
      if (next >= 3) window.setTimeout(() => finish(Math.max(0, Math.min(100, Math.round(scoreRef.current / 12))), "車牌細、反應時間又短；對視力和反應退化的長者，一程普通小巴也有三重壓力。"), 450);
    } else { flash("要向上滑得再大力啲！", "bad"); }
    setSwipeStart(null);
  }
  return <main className={`phone minibus-game ${pulse}`}>
    <GameHud quit={quit} title={stage === 0 ? `目的地：${target}` : stage === 1 ? "八達通節拍" : "落車前嗌聲"} score={score} step={`${stage + 1}/3`} />
    <div className="street-bg"><div className="signs"><span>茶餐廳</span><span>押</span><span>士多</span></div><div className="road" /></div>
    {stage === 0 && <div className="bus-zone" aria-label="駛過的小巴">
      {buses.map(bus => <button key={bus.id} className={`minibus lane${bus.lane}`} onClick={() => tapBus(bus)} aria-label={`前往${bus.route}的小巴`}><b>{bus.route}</b><span>紅VAN</span><i>●　●</i></button>)}
      <Sprite pose="hail" className="game-chan bus-chan" />
    </div>}
    {stage === 1 && <div className="octopus-stage"><div className="reader"><span>八達通</span><b>)))</b></div><div className="rhythm"><div className="sweet"/><i /></div><button data-testid="tap-card" onClick={tapCard}>拍卡　💳</button><Sprite pose="stand" className="game-chan card-chan" /></div>}
    {stage === 2 && <div className="shout-stage" onPointerDown={e => setSwipeStart(e.clientY)} onPointerUp={e => endSwipe(e.clientY)}><div className="swipe-arrow">↑<small>向上滑</small></div><div className="stop-button">落車鐘</div><Sprite pose="hail" className="game-chan shout-chan" /></div>}
    <div className="stage-dots"><i className="done"/><i className={stage >= 1 ? "done" : ""}/><i className={stage >= 2 ? "done" : ""}/></div>
    <div className="game-toast">{message}</div>
  </main>;
}

function randomOrder() { return Array.from({ length: 3 }, () => FOODS[Math.floor(Math.random() * FOODS.length)]); }
function DimSum({ finish, quit }: { finish: (score: number, note: string) => void; quit: () => void }) {
  const [order, setOrder] = useState(randomOrder), [index, setIndex] = useState(0), [focus, setFocus] = useState(false), [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0), [orders, setOrders] = useState(0), [rival, setRival] = useState(100), [message, setMessage] = useState("照住張單，順序搶齊三籠！"), [pulse, setPulse] = useState("");
  const scoreRef = useRef(0), ordersRef = useRef(0);
  const resetOrder = useCallback(() => { setOrder(randomOrder()); setIndex(0); setRival(100); }, []);
  useEffect(() => {
    const timer = window.setInterval(() => setRival(v => {
      if (v <= 2) { setCombo(0); setMessage("阿伯快一步搶走咗！"); tone(150, .18); window.setTimeout(resetOrder, 0); return 100; }
      return v - (focus ? 1.35 : .82);
    }), 100); return () => clearInterval(timer);
  }, [focus, resetOrder]);
  useEffect(() => { if (orders >= 4) finish(Math.max(0, Math.min(100, Math.round(scoreRef.current / 10))), "等近一點或眯眼才能看清，但等待又會被人搶先——視力退化會把普通選擇變成壓力。") }, [orders, finish]);
  function grab(food: typeof FOODS[number]) {
    const expected = order[index];
    if (food.id === expected.id) {
      const nextCombo = combo + 1; setCombo(nextCombo); scoreRef.current += 70 + nextCombo * 15; setScore(scoreRef.current); tone(720 + index * 90); setPulse("good");
      if (index === 2) { const count = ordersRef.current + 1; ordersRef.current = count; setOrders(count); setMessage(`出單！連擊 ×${nextCombo}`); resetOrder(); }
      else { setIndex(index + 1); setRival(Math.min(100, rival + 20)); setMessage(`啱！下一籠 ${order[index + 1].name}`); }
    } else { scoreRef.current = Math.max(0, scoreRef.current - 45); setScore(scoreRef.current); setCombo(0); setRival(Math.max(0, rival - 18)); setMessage(`落錯手！要 ${expected.name}`); setPulse("bad"); tone(150, .15); }
    window.setTimeout(() => setPulse(""), 330);
  }
  return <main className={`phone dimsum-game ${pulse}`}>
    <GameHud quit={quit} title={`完成 ${orders}/4 張單`} score={score} step={`×${Math.max(1, combo)}`} />
    <div className="teahouse-bg" />
    <section className="order-slip"><span>點心紙</span><div>{order.map((food, i) => <b key={i} className={i < index ? "checked" : i === index ? "current" : ""}><i>{food.icon}</i><small>{food.name}</small></b>)}</div></section>
    <div className="rival-meter"><span>阿伯隻筷子</span><div><i style={{ width: `${rival}%` }} /></div><b>🥢</b></div>
    <div className={`dim-cart ${focus ? "focused" : ""}`}>
      {FOODS.map((food, i) => <button key={food.id} onClick={() => grab(food)} style={{ "--i": i } as React.CSSProperties} aria-label={food.name}><span>{food.icon}</span><b>{food.name}</b></button>)}
    </div>
    <button className="squint" onPointerDown={() => setFocus(true)} onPointerUp={() => setFocus(false)} onPointerCancel={() => setFocus(false)}>按住眯眼睇清楚　👓</button>
    <Sprite pose="grab" className="game-chan dimsum-chan" />
    <div className="game-toast">{message}</div>
  </main>;
}

function GameHud({ quit, title, score, step }: { quit: () => void; title: string; score: number; step: string }) {
  return <header className="game-hud"><button onClick={quit} aria-label="退出">×</button><div><small>{title}</small><b>{score} 分</b></div><span>{step}</span></header>;
}

function Result({ level, score, note, replay, home }: { level: Level; score: number; note: string; replay: () => void; home: () => void }) {
  const grade = score >= 90 ? "勁" : score >= 60 ? "靚" : "穩";
  return <main className="phone result-v2"><div className="result-rays"/><Sprite pose="win" className="result-chan"/><p>{level === "minibus" ? "成功落車" : "飲茶完成"}</p><h2>{grade}！</h2><div className="result-score"><b>{score}</b><span>分</span></div><section><strong>原來每日都要咁趕</strong><p>{note}</p></section><button className="big-cta" onClick={replay}>再玩一次</button><button className="plain" onClick={home}>揀另一關</button></main>;
}

export default function HomePage() {
  const [screen, setScreen] = useState<Screen>("home"), [level, setLevel] = useState<Level>("minibus"), [score, setScore] = useState(0), [note, setNote] = useState("");
  const choose = (next: Level) => { setLevel(next); setScreen("how"); };
  const finish = useCallback((nextScore: number, nextNote: string) => { setScore(nextScore); setNote(nextNote); setScreen("result"); }, []);
  if (screen === "home") return <Home choose={choose}/>;
  if (screen === "how") return <How level={level} start={() => setScreen(level)} back={() => setScreen("home")}/>;
  if (screen === "minibus") return <Minibus finish={finish} quit={() => setScreen("home")}/>;
  if (screen === "dimsum") return <DimSum finish={finish} quit={() => setScreen("home")}/>;
  return <Result level={level} score={score} note={note} replay={() => setScreen("how")} home={() => setScreen("home")}/>;
}
