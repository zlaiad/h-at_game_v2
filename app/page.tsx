"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Screen = "home" | "how" | "taichi" | "dimsum" | "result";
type Level = "taichi" | "dimsum";

const PATH = [
  [44, 67], [34, 58], [29, 45], [38, 34], [52, 30], [65, 37],
  [69, 50], [61, 61], [49, 66], [42, 56], [46, 43], [58, 39],
];

const DISHES = [
  { icon: "🥟", name: "蝦餃", good: true },
  { icon: "🟡", name: "燒賣", good: true },
  { icon: "☁️", name: "叉燒包", good: true },
  { icon: "🐾", name: "鳳爪", good: true },
  { icon: "🥢", name: "人哋食過", good: false },
  { icon: "💸", name: "天價點心", good: false },
];

function beep(tone = 520, length = 0.08) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.frequency.value = tone;
    oscillator.type = "square";
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.start(); oscillator.stop(ctx.currentTime + length);
  } catch { /* audio is optional */ }
}

function PixelGrandma({ action = false }: { action?: boolean }) {
  return (
    <div className={`grandma ${action ? "grandma-action" : ""}`} aria-label="陳太像素角色">
      <span className="hair" /><span className="face">⌣</span><span className="glasses">∞</span>
      <span className="body">✿</span><span className="arm arm-l" /><span className="arm arm-r" />
      <span className="leg leg-l" /><span className="leg leg-r" />
    </div>
  );
}

function Home({ onPick }: { onPick: (l: Level) => void }) {
  return (
    <main className="phone home-screen">
      <div className="sun" /><div className="estate estate-a" /><div className="estate estate-b" />
      <div className="topbar"><span>清晨 6:20</span><span className="sound">♪</span></div>
      <section className="hero-copy">
        <p className="eyebrow">香港生活體感小遊戲</p>
        <h1>阿婆嘅<br/><em>一日</em></h1>
        <p>跟陳太出門，試下佢每日嘅小挑戰。</p>
      </section>
      <div className="hero-grandma"><PixelGrandma /></div>
      <section className="level-sheet" aria-label="選擇試玩關卡">
        <div className="sheet-title"><span>今日行程</span><b>試玩版 · 2關</b></div>
        <button className="level-card active" onClick={() => onPick("taichi")} data-testid="level-taichi">
          <span className="time">06:30</span><span className="level-icon">☯</span>
          <span><strong>公園晨運</strong><small>跟住軌跡 · 慢慢嚟</small></span><i>›</i>
        </button>
        <button className="level-card active dim" onClick={() => onPick("dimsum")} data-testid="level-dimsum">
          <span className="time">08:00</span><span className="level-icon">♨</span>
          <span><strong>茶樓搶點心</strong><small>睇清楚 · 手要快</small></span><i>›</i>
        </button>
        <div className="locked"><span>10:00</span><span>🔒 截小巴</span><small>完整版本開放</small></div>
      </section>
    </main>
  );
}

function HowTo({ level, start, back }: { level: Level; start: () => void; back: () => void }) {
  const tai = level === "taichi";
  return (
    <main className={`phone how-screen ${tai ? "park" : "tea"}`}>
      <button className="back" onClick={back} aria-label="返回">‹</button>
      <div className="scene-label">第 {tai ? "一" : "二"} 關 · {tai ? "清晨 6:30" : "早上 8:00"}</div>
      <div className="how-art"><PixelGrandma action /></div>
      <section className="instruction-card">
        <span className="mini-label">點樣玩</span>
        <h2>{tai ? "跟住光點，畫出太極招式" : "點心車嚟喇，睇準先落手"}</h2>
        <div className="gesture-demo">{tai ? <><span>☝</span><div className="gesture-line">• • • •</div></> : <><span>👆</span><div className="steamer">♨</div></>}</div>
        <p>{tai ? "按住螢幕沿住金色軌跡慢慢滑。陳太動作會遲少少，唔使心急。" : "點按搶點心；睇唔清可按住放大，但阿伯唔會等你。避開食過同天價點心！"}</p>
        <button className="primary" onClick={start} data-testid="start-level">我準備好喇！</button>
      </section>
    </main>
  );
}

function Taichi({ finish, quit }: { finish: (score: number, note: string) => void; quit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(30);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState("按住金色光點開始");
  const progressRef = useRef(0);
  const scoreRef = useRef(0);

  const draw = useCallback((finger?: [number, number]) => {
    const c = canvas.current; if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
    const x = c.getContext("2d"); if (!x) return;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    x.lineCap = "round"; x.lineJoin = "round";
    x.strokeStyle = "rgba(242,183,5,.25)"; x.lineWidth = 22;
    x.beginPath(); PATH.forEach((p, i) => i ? x.lineTo(p[0]*w/100,p[1]*h/100) : x.moveTo(p[0]*w/100,p[1]*h/100)); x.stroke();
    x.setLineDash([5,10]); x.strokeStyle="#fff3bd"; x.lineWidth=3; x.stroke(); x.setLineDash([]);
    const p = PATH[Math.min(progressRef.current, PATH.length-1)];
    x.fillStyle="#F2B705"; x.shadowColor="#fff"; x.shadowBlur=12; x.beginPath(); x.arc(p[0]*w/100,p[1]*h/100,11,0,Math.PI*2); x.fill(); x.shadowBlur=0;
    if (finger) { x.fillStyle="#E6403A"; x.beginPath(); x.arc(finger[0],finger[1],7,0,Math.PI*2); x.fill(); }
  }, []);

  useEffect(() => { draw(); const id=setInterval(()=>setTime(t=>t-1),1000); return()=>clearInterval(id); }, [draw]);
  useEffect(() => { if (time <= 0) finish(Math.round(scoreRef.current / (PATH.length-1) * 100), "動作慢半拍，係關節僵硬常見嘅感覺。"); }, [time, finish]);

  function move(e: React.PointerEvent<HTMLCanvasElement>, force = false) {
    if (!dragging && !force) return;
    const r=e.currentTarget.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top;
    const p=PATH[Math.min(progressRef.current, PATH.length-1)];
    const dist=Math.hypot(x-p[0]*r.width/100,y-p[1]*r.height/100);
    if(dist<36){ scoreRef.current += Math.max(4, 10-dist/5); progressRef.current++;
      if(progressRef.current>=PATH.length){ progressRef.current=0; setHint("好穩！再嚟一式"); beep(720); }
      setProgress(v=>v+1);
    }
    draw([x,y]);
  }
  return (
    <main className="phone game-screen park-game">
      <div className="gamehud"><button onClick={quit}>×</button><div><small>太極貼合度</small><b>{Math.min(100, Math.round(progress/(PATH.length*2)*100))}%</b></div><span>00:{String(Math.max(0,time)).padStart(2,"0")}</span></div>
      <div className="park-depth"><div className="cloud"/><div className="estate-line"/><div className="tree">♣</div><div className="birdman">♙</div></div>
      <PixelGrandma action />
      <canvas ref={canvas} className="trace-canvas" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDragging(true);move(e,true);}} onPointerMove={move} onPointerUp={()=>{setDragging(false);draw();}} />
      <div className="game-hint">{hint}</div>
    </main>
  );
}

type DimItem = typeof DISHES[number] & { id: number; lane: number; top: number; focused?: boolean; status?: string };
function DimSum({ finish, quit }: { finish: (score: number, note: string) => void; quit: () => void }) {
  const [time,setTime]=useState(32), [items,setItems]=useState<DimItem[]>([]), [score,setScore]=useState(0), [caught,setCaught]=useState(0), [message,setMessage]=useState("遠處睇唔清，按住可以聚焦");
  const idRef=useRef(0), scoreRef=useRef(0);
  useEffect(()=>{ const timer=setInterval(()=>setTime(t=>t-1),1000); const spawn=setInterval(()=>{const d=DISHES[Math.floor(Math.random()*DISHES.length)]; setItems(v=>[...v.slice(-5),{...d,id:idRef.current++,lane:Math.floor(Math.random()*3),top:-6}]);},1450); return()=>{clearInterval(timer);clearInterval(spawn)}},[]);
  useEffect(()=>{const mover=setInterval(()=>setItems(v=>v.map(i=>({...i,top:i.top+1.45})).filter(i=>i.top<78)),90);return()=>clearInterval(mover)},[]);
  useEffect(()=>{if(time<=0)finish(Math.max(0,Math.min(100,scoreRef.current)),"等推近先睇清，會錯過機會——視力退化每日都帶來呢種取捨。")},[time,finish]);
  function grab(item:DimItem){ if(item.status)return; const delta=item.good?18:-14; scoreRef.current+=delta;setScore(scoreRef.current); if(item.good){setCaught(c=>c+1);setMessage(`搶到${item.name}！`);beep(680)}else{setMessage(`${item.name}，中伏！`);beep(180,.15)} setItems(v=>v.map(i=>i.id===item.id?{...i,status:item.good?"got":"bad"}:i)); }
  return <main className="phone game-screen tea-game">
    <div className="gamehud"><button onClick={quit}>×</button><div><small>搶到 {caught} 籠</small><b>{Math.max(0,score)} 分</b></div><span>00:{String(Math.max(0,time)).padStart(2,"0")}</span></div>
    <div className="tea-bg"><span className="lamp">●</span><span className="window">米</span><div className="tea-tables"/></div>
    <div className="uncle"><span>阿伯</span>♟</div>
    <div className="cart-track" aria-label="點心車">
      {items.map(i=><button key={i.id} className={`dish lane-${i.lane} ${i.focused?"focused":""} ${i.status||""}`} style={{top:`${i.top}%`}} onPointerDown={()=>setItems(v=>v.map(x=>x.id===i.id?{...x,focused:true}:x))} onPointerUp={()=>grab(i)} onPointerCancel={()=>grab(i)} aria-label={`${i.name}${i.good?"":"，陷阱"}`}><span>{i.icon}</span><small>{i.focused||i.top>38?i.name:"？？"}</small></button>)}
    </div>
    <div className="table-front"><span>報紙</span><div className="teapot">♨</div></div>
    <div className="game-hint">{message}</div>
  </main>
}

function Result({ level, score, note, replay, home }: { level:Level; score:number; note:string; replay:()=>void; home:()=>void }) {
  const grade=score>=90?"勁":score>=60?"靚":"穩";
  return <main className="phone result-screen"><div className="confetti">✦　·　✦　·　✦</div><PixelGrandma action/><p className="eyebrow">{level==="taichi"?"晨運完成":"飲茶完成"}</p><h2>{grade}！</h2><div className="score-ring"><b>{Math.max(0,score)}</b><small>分</small></div><p className="result-quip">{grade==="勁"?"叻到出汁！":grade==="靚"?"陳太話：有兩手喎！":"完成就已經好叻。"}</p><aside><b>原來係咁</b><p>{note}</p></aside><button className="primary" onClick={replay}>再玩一次</button><button className="text-btn" onClick={home}>返今日行程</button></main>
}

export default function HomePage() {
  const [screen,setScreen]=useState<Screen>("home"), [level,setLevel]=useState<Level>("taichi"), [score,setScore]=useState(0), [note,setNote]=useState("");
  const pick=(l:Level)=>{setLevel(l);setScreen("how")};
  const finish=useCallback((s:number,n:string)=>{setScore(s);setNote(n);setScreen("result")},[]);
  if(screen==="home")return <Home onPick={pick}/>;
  if(screen==="how")return <HowTo level={level} start={()=>setScreen(level)} back={()=>setScreen("home")}/>;
  if(screen==="taichi")return <Taichi finish={finish} quit={()=>setScreen("home")}/>;
  if(screen==="dimsum")return <DimSum finish={finish} quit={()=>setScreen("home")}/>;
  return <Result level={level} score={score} note={note} replay={()=>setScreen("how")} home={()=>setScreen("home")}/>;
}
