"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import s from "./mirror.module.css";
import { crossesCupRim } from "./gameLogic";

export type HongKongDebrief = {
  score: number;
  title: string;
  observation: string;
  voice: string;
  action: string;
  outcome?: "success" | "failure";
};

type Props = { finish: (result: HongKongDebrief) => void; exit: () => void };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function Character({ pose = "stand", className = "" }: { pose?: "stand" | "walk" | "minibus" | "sleep"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${s.character} ${className}`} src={`/pixel/apo-coarse-${pose}.png`} alt="陳太" />;
}

function Shell({ title, time, scene, exit, children }: { title: string; time: string; scene: string; exit: () => void; children: React.ReactNode }) {
  return <main className={`${s.phone} ${s.game} ${s[scene]}`}>
    <div className={s.sceneWash} />
    <div className={s.gameTop}><button onClick={exit} aria-label="返回主頁">×</button><b>{title}</b><span>{time}</span></div>
    <div className={s.gameBody}>{children}</div>
  </main>;
}

const MONEY = [
  { value: 50, kind: "note", label: "$50" },
  { value: 20, kind: "note", label: "$20" },
  { value: 10, kind: "note", label: "$10" },
  { value: 10, kind: "coin", label: "$10" },
  { value: 5, kind: "coin", label: "$5" },
  { value: 2, kind: "coin", label: "$2" },
  { value: 1, kind: "coin", label: "$1" },
  { value: 0.5, kind: "coin", label: "50¢" },
] as const;

const formatMoney = (value: number) => Number.isInteger(value) ? `$${value}` : `$${value.toFixed(1)}`;

export function MarketGame({ finish, exit }: Props) {
  const [repeat, setRepeat] = useState(0);
  const [focused, setFocused] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const priceLines = [<>菜心十六，豆腐七蚊，一共<span className={s.missedWord}>○ ○</span>蚊！</>, <>一共二十<span className={s.missedWord}>○</span>蚊呀，靚姐！</>, <>一共二十三蚊。</>];
  const total = picked.reduce((sum, index) => sum + MONEY[index].value, 0);
  const pay = () => {
    if (!picked.length) return;
    const correct = total === 23;
    finish(correct ? {
      score: clamp(100 - repeat * 7 - Math.max(0, picked.length - 2) * 2, 65, 100), title: "啱啱好，二十三蚊", observation: "濕街市嘈、報價聽唔全，加上銀紙同硬幣難辨認，買餸同時考驗聽力、視力同心算。", voice: "「畀張大紙你找啦，我驚自己數錯。」", action: "畀長者慢慢數，收款時逐項講清銀碼；銀包可以按面額分格擺放。"
    } : {
      score: 40, title: total > 23 ? "畀多咗錢" : "銀碼唔夠", observation: `你拎咗 ${formatMoney(total)}。後面有人催促時，當眾數錯錢嘅尷尬會令人慢慢避開獨自購物。`, voice: "「後面有人等，我求其畀算啦。」", action: "唔好催促；可以先用手機計好總額，再陪佢逐張核對找續。", outcome: "failure"
    });
  };
  return <Shell title="街市買餸找續" time="上午 10:30" scene="marketRoom" exit={exit}>
    <p className={s.brief}>街市又嘈又迫，你聽漏咗價錢，銀包入面嘅面額亦睇得唔清。問清楚，再揀啱港幣付款。</p>
    <section className={s.marketStage}>
      <div className={s.vendor}>菜檔</div><div className={s.speechBubble}>{priceLines[repeat]}</div>
      <button className={s.smallAction} disabled={repeat >= 2} onClick={() => setRepeat((value) => Math.min(2, value + 1))}>唔該再講一次</button>
      <div className={`${s.wallet} ${focused ? s.walletFocused : ""}`}>{MONEY.map((money, index) => <button key={`${money.kind}-${money.value}-${index}`} aria-label={`${money.kind === "note" ? "港幣紙幣" : "港幣硬幣"}${money.label}`} className={`${s.moneyPiece} ${money.kind === "note" ? s.moneyNote : s.moneyCoin} ${picked.includes(index) ? s.moneyPicked : ""}`} onClick={() => setPicked((items) => items.includes(index) ? items.filter((item) => item !== index) : [...items, index])}>{money.label}</button>)}</div>
    </section>
    <button className={s.holdAction} onPointerDown={() => setFocused(true)} onPointerUp={() => setFocused(false)} onPointerCancel={() => setFocused(false)} onPointerLeave={() => setFocused(false)}>按住 · 瞇眼睇錢</button>
    <button className={s.confirmAction} onClick={pay}>付款 · 已揀 {formatMoney(total)}</button>
  </Shell>;
}

const MINIBUS_STOPS = ["沙田圍", "博康邨", "車公廟", "港鐵站"] as const;

export function MinibusGame({ finish, exit }: Props) {
  const [stage, setStage] = useState(0);
  const [marker, setMarker] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [message, setMessage] = useState("搵去港鐵站嘅綠色小巴");
  const [nextStop, setNextStop] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [standHint, setStandHint] = useState("等紅色車速條清空");
  const markerRef = useRef(0);
  const mistakesRef = useRef(0);
  const speedRef = useRef(0);
  const done = useRef(false);

  const addMistake = () => {
    mistakesRef.current += 1;
    setMistakes(mistakesRef.current);
  };

  useEffect(() => {
    if (stage !== 1) return;
    let frame = 0; const started = performance.now();
    const loop = (now: number) => { const value = 50 + Math.sin((now - started) / 460) * 47; markerRef.current = value; setMarker(value); frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop); return () => cancelAnimationFrame(frame);
  }, [stage]);

  useEffect(() => {
    if (stage !== 2) return;
    let stop = 0;
    let timer = 0;
    const advance = () => {
      stop += 1;
      if (stop >= MINIBUS_STOPS.length) {
        if (!done.current) {
          done.current = true;
          finish({ score: 35, title: "坐過咗站", observation: "車廂聲音嘈、落車鐘又細，等到睇清楚站名先反應，往往已經太遲。", voice: "「司機，唔該前面有落……啊，過咗喇。」", action: "同行時提早一個站提醒；司機應耐心等長者坐穩才開車、停定才讓乘客離座。", outcome: "failure" });
        }
        return;
      }
      setNextStop(stop);
      setMessage(stop === MINIBUS_STOPS.length - 1 ? "下一站就係港鐵站，依家要按鐘" : `下一站：${MINIBUS_STOPS[stop]}`);
      timer = window.setTimeout(advance, stop === MINIBUS_STOPS.length - 1 ? 4000 : 2200);
    };
    timer = window.setTimeout(advance, 2200);
    return () => window.clearTimeout(timer);
  }, [stage, finish]);

  useEffect(() => {
    if (stage !== 3) return;
    let frame = 0;
    let stopped = false;
    const started = performance.now();
    const loop = (now: number) => {
      const elapsed = (now - started) / 1000;
      const braking = Math.max(0, 100 - elapsed * 36);
      const jolt = braking > 0 ? Math.max(0, Math.sin(elapsed * 8.5)) * 8 : 0;
      const nextSpeed = Math.round(clamp(braking + jolt, 0, 100));
      speedRef.current = nextSpeed;
      setSpeed(nextSpeed);
      if (nextSpeed <= 0) {
        if (!stopped) {
          stopped = true;
          setMessage("架車停定喇，依家先慢慢起身");
          setStandHint("已停定，按下面按鈕起身落車");
        }
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage]);

  const chooseRoute = (correct: boolean) => {
    if (correct) { setStage(1); setMessage("架車到喇，等佢駛近先揚手"); }
    else { addMistake(); setMessage("呢架唔去港鐵站，再睇清楚路線牌"); }
  };
  const wave = () => {
    if (markerRef.current >= 37 && markerRef.current <= 63) { setNextStop(0); setStage(2); setMessage("目的地係港鐵站；見到「下一站：港鐵站」就按鐘"); }
    else { addMistake(); setMessage("太早／太遲揚手，架車未有停低"); }
  };
  const ring = () => {
    if (done.current || stage !== 2) return;
    if (nextStop !== MINIBUS_STOPS.length - 1) {
      addMistake();
      setMessage(`下一站係${MINIBUS_STOPS[nextStop]}，未到港鐵站`);
      return;
    }
    speedRef.current = 100;
    setSpeed(100);
    setStage(3);
    setMessage("鐘按咗，但架車仲行緊，等停定先起身");
    setStandHint("等紅色車速條完全清空，唔使搶快");
  };
  const standUp = () => {
    if (done.current || stage !== 3) return;
    if (speedRef.current > 0) {
      addMistake();
      setMessage("架車仲行緊，依家起身會失平衡");
      setStandHint("仲行緊，等紅色車速條清空先按");
      return;
    }
    done.current = true;
    finish({ score: Math.round(clamp(100 - mistakesRef.current * 10, 55, 100)), title: "提早按鐘，安全落車", observation: "要睇路線牌、及時揚手、沿途認站名、提早按鐘，仲要等車停定先起身；每一步都要求視力、反應同平衡。", voice: "「等架車停定先起身，唔好再催我。」", action: "搭小巴要提早按鐘，車未停定唔好離座；同行者可以先幫手確認路線同落車站。" });
  };

  return <Shell title="截綠色小巴" time="上午 09:00" scene="minibusRoom" exit={exit}>
    <p className={s.brief}>睇清路線再揚手；當「下一站」顯示港鐵站就按鐘，車停定先起身。</p>
    <section className={s.minibusStage}>
      <div className={s.minibusBackdrop} /><Character pose="minibus" className={s.minibusCharacter} />
      <div className={s.minibusMessage}>{message}</div>
      {stage === 0 && <div className={s.routeGrid}><button onClick={() => chooseRoute(false)}>往沙田圍</button><button onClick={() => chooseRoute(true)}>港鐵站<br />循環線</button><button onClick={() => chooseRoute(false)}>往火炭</button></div>}
      {stage === 1 && <><div className={s.waveMeter}><i /><b style={{ left: `${marker}%` }} /></div><button className={s.busAction} onClick={wave}>揚手截車</button></>}
      {stage === 2 && <div className={s.journeyPanel}>
        <div className={s.destinationPanel}><small>你要去</small><b>港鐵站</b><span>下一站顯示港鐵站時按鐘</span></div>
        <div className={s.routeStops}>{MINIBUS_STOPS.map((stop, index) => <span key={stop} className={`${index < nextStop ? s.stopPassed : index === nextStop ? s.stopCurrent : ""} ${index === MINIBUS_STOPS.length - 1 ? s.targetStop : ""}`}>{stop}</span>)}</div>
        <div className={s.nextStop} data-ready={nextStop === MINIBUS_STOPS.length - 1}><small>下一站</small><b>{MINIBUS_STOPS[nextStop]}</b><em>{nextStop === MINIBUS_STOPS.length - 1 ? "到喇，依家按鐘" : "未到目的地"}</em></div>
        <button className={`${s.bellButton} ${nextStop === MINIBUS_STOPS.length - 1 ? s.bellReady : ""}`} onClick={ring}>{nextStop === MINIBUS_STOPS.length - 1 ? "依家按鐘 · 港鐵站有落" : "按鐘 · 港鐵站有落"}</button>
      </div>}
      {stage === 3 && <div className={s.stopPanel}>
        <div className={s.stopGuide} data-ready={speed <= 0}><b>{speed > 0 ? "先等架車停定" : "可以起身落車"}</b><span>{speed > 0 ? "車速條清空後再按" : "依家按下面按鈕"}</span></div>
        <div className={s.speedHeader}><span>車速</span><b>{speed > 0 ? `減速中 ${speed}%` : "已停定"}</b></div>
        <div className={s.speedMeter}><i style={{ transform: `scaleX(${speed / 100})` }} /></div>
        <button className={s.standButton} data-ready={speed <= 0} onClick={standUp}>{speed > 0 ? "等架車停定" : "架車已停 · 起身落車"}</button>
        <small className={s.standFeedback} aria-live="polite">{standHint}</small>
      </div>}
    </section>
    <div className={s.timeoutNote}>失誤：{mistakes} 次</div>
  </Shell>;
}

export function ClinicGame({ finish, exit }: Props) {
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState(0);
  const [shaded, setShaded] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [measure, setMeasure] = useState(0);
  const measureRef = useRef(0);

  useEffect(() => {
    if (!measuring) return;
    const timer = window.setInterval(() => {
      measureRef.current = Math.min(100, measureRef.current + 2);
      setMeasure(measureRef.current);
      if (measureRef.current >= 100) { window.clearInterval(timer); setMeasuring(false); setStep(3); }
    }, 70);
    return () => window.clearInterval(timer);
  }, [measuring]);

  const wrong = (message: string) => { setErrors((value) => value + 1); return message; };
  const [hint, setHint] = useState("掃描覆診紙上嘅條碼");
  const complete = () => finish({ score: clamp(100 - errors * 12, 50, 100), title: "完成登記，等候覆診", observation: "掃條碼、繳費、量血壓，再睇電子輪候號碼；醫院流程愈電子化，資訊理解同操作壓力就愈集中。", voice: "「我唔係唔識用，只係每一版畫面都唔同。」", action: "保留人工櫃位和病人服務大使；陪同時讓長者自己操作，需要時先逐步提示。" });

  return <Shell title="公立醫院覆診" time="下晝 14:30" scene="kioskRoom" exit={exit}>
    <p className={s.brief}>跟覆診紙完成登記及繳費，再到電子健康站量血壓，最後按「排隊易」號碼等候。</p>
    <section className={`${s.kiosk} ${shaded ? s.kioskShaded : ""}`}>
      <div className={s.clinicHeader}><b>專科門診電子服務站</b><span>步驟 {step + 1} / 4</span></div>
      <div className={s.kioskScreen}>
        {step === 0 && <><h3>請選擇服務</h3><button onClick={() => { setStep(1); setHint("條碼讀取成功，下一步登記及繳費"); }}>掃描覆診紙條碼</button><button onClick={() => setHint(wrong("今次係覆診，唔需要重新申請新症"))}>申請新症專科</button></>}
        {step === 1 && <><h3>陳太 · 內科專科</h3><p>今日下晝 2:30<br />尚未登記及繳費</p><button onClick={() => { setStep(2); setHint("去電子健康站量血壓"); }}>登記及繳費</button><button onClick={() => setHint(wrong("唔好取消今次覆診"))}>取消預約</button></>}
        {step === 2 && <><h3>自助量血壓</h3><p>手臂放入血壓計，保持放鬆，量度期間唔好郁。</p><div className={s.clinicMeasure}><i style={{ width: `${measure}%` }} /></div><button disabled={measuring} onClick={() => { measureRef.current = 0; setMeasure(0); setMeasuring(true); setHint("保持手臂唔好郁……"); }}>{measuring ? "量度中……" : "開始量度"}</button></>}
        {step === 3 && <><h3>排隊易</h3><p>你嘅號碼：A185<br />現時叫號：A182</p><button onClick={complete}>坐低等候叫號</button><button onClick={() => setHint(wrong("仲未到 A185，唔使企喺診症室門口"))}>立即去敲門</button></>}
      </div>
      <div className={s.kioskGlare} /><div className={s.clinicHint}>{hint}</div>
    </section>
    <button className={s.holdAction} onPointerDown={() => setShaded(true)} onPointerUp={() => setShaded(false)} onPointerCancel={() => setShaded(false)} onPointerLeave={() => setShaded(false)}>按住 · 用手遮反光</button>
    <div className={s.timeoutNote}>誤按：{errors} 次</div>
  </Shell>;
}

const STAIR_ROUTE = [
  { left: 40, bottom: 26, scale: 1 },
  { left: 48, bottom: 66, scale: 0.98 },
  { left: 50.5, bottom: 90, scale: 0.96 },
  { left: 53, bottom: 113, scale: 0.94 },
  { left: 55.2, bottom: 136, scale: 0.92 },
  { left: 57.2, bottom: 158, scale: 0.9 },
  { left: 59, bottom: 179, scale: 0.88 },
  { left: 60.6, bottom: 199, scale: 0.86 },
  { left: 62, bottom: 218, scale: 0.84 },
  { left: 63.2, bottom: 236, scale: 0.82 },
  { left: 64.4, bottom: 252, scale: 0.8 },
  { left: 65.5, bottom: 266, scale: 0.78 },
  { left: 66.4, bottom: 278, scale: 0.76 },
] as const;

export function StairsGame({ finish, exit }: Props) {
  const [floor, setFloor] = useState(1); const [step, setStep] = useState(0); const [bpm, setBpm] = useState(70); const [lastFoot, setLastFoot] = useState<"L" | "R" | null>(null); const [resting, setResting] = useState(false); const [changingFloor, setChangingFloor] = useState(false); const [message, setMessage] = useState("升降機維修，拎住餸慢慢上。");
  const bpmRef = useRef(70); const displayedBpmRef = useRef(70); const lastBpmPaintRef = useRef(0); const floorRef = useRef(1); const stepRef = useRef(0); const totalSteps = useRef(0); const lastRef = useRef<"L" | "R" | null>(null); const rests = useRef(0); const started = useRef(0); const done = useRef(false); const floorChangingRef = useRef(false); const floorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let frame = 0; let previous = performance.now();
    const loop = (now: number) => { const delta = Math.min((now - previous) / 1000, 0.1); previous = now; bpmRef.current = Math.max(70, bpmRef.current - 11 * delta); if (now - lastBpmPaintRef.current >= 100) { lastBpmPaintRef.current = now; const nextBpm = Math.round(bpmRef.current); if (nextBpm !== displayedBpmRef.current) { displayedBpmRef.current = nextBpm; setBpm(nextBpm); } } if (!resting && bpmRef.current > 142) { rests.current += 1; setResting(true); setMessage("心口跳得好快，停低抖一陣……"); } else if (resting && bpmRef.current < 105) { setResting(false); setMessage("順返條氣，繼續慢慢行。"); } frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop); return () => cancelAnimationFrame(frame);
  }, [resting]);
  useEffect(() => () => { if (floorTimerRef.current) clearTimeout(floorTimerRef.current); }, []);
  const tap = (foot: "L" | "R") => {
    if (resting || done.current || floorChangingRef.current) return;
    if (!started.current) started.current = performance.now();
    if (lastRef.current === foot) { stepRef.current = Math.max(0, stepRef.current - 1); setStep(stepRef.current); setMessage("同一隻腳連行兩步，踉蹌咗一下。"); return; }
    lastRef.current = foot; setLastFoot(foot); stepRef.current += 1; totalSteps.current += 1; bpmRef.current += 7; displayedBpmRef.current = Math.round(bpmRef.current); setBpm(displayedBpmRef.current); setStep(stepRef.current);
    setMessage(totalSteps.current % 13 === 0 ? "膝頭突然一軟，捉實扶手先。" : foot === "L" ? "左腳，企穩。" : "右腳，再上一級。");
    if (stepRef.current >= 12) {
      floorChangingRef.current = true; setChangingFloor(true); setMessage("踏上平台，企穩再上下一層。");
      const nextFloor = floorRef.current + 1;
      floorTimerRef.current = setTimeout(() => {
        floorRef.current = nextFloor; setFloor(nextFloor);
        if (nextFloor >= 5) {
          done.current = true;
          const seconds = Math.round((performance.now() - started.current) / 1000);
          finish({ score: clamp(105 - rests.current * 8 - Math.round(seconds / 8), 45, 100), title: "終於返到五樓屋企", observation: "升降機維修時，四十八級樓梯要同時控制心跳、膝頭、兩袋餸同左右腳；一次出門，已經用盡全日體力。", voice: "「買少啲餸，留返啲力上樓。」", action: "舊樓維修要照顧長者出入需要；探訪時主動協助搬重物，亦要容許佢途中休息。" });
          return;
        }
        stepRef.current = 0; lastRef.current = null; setStep(0); setLastFoot(null); floorChangingRef.current = false; setChangingFloor(false); setMessage(`到咗 ${nextFloor} 樓，繼續慢慢行。`);
      }, 280);
    }
  };
  const stairPosition = STAIR_ROUTE[Math.min(step, STAIR_ROUTE.length - 1)];
  return <Shell title="舊樓行樓梯" time="下晝 16:30" scene="stairsRoom" exit={exit}>
    <p className={s.brief}>升降機維修，要拎住兩袋餸行上五樓。左右腳交替；心跳太快就要停低抖氣。</p>
    <section className={s.stairsStage}>
      <div className={s.stairsBackdrop} />
      <div className={s.floorNumber}><b>{floor}</b><span>/ 5 樓</span></div>
      <div className={s.stairMover} style={{ "--stair-x": `${stairPosition.left}cqw`, "--stair-y": `${-stairPosition.bottom}px`, "--stair-scale": stairPosition.scale } as CSSProperties}><Character pose="walk" /></div>
      <p>{message}</p><div className={s.heartMeter}><span>心跳 {Math.round(bpm)}</span><i style={{ width: `${clamp((bpm - 60) / 100 * 100, 5, 100)}%` }} /></div><div className={s.stepMeter}><i style={{ width: `${step / 12 * 100}%` }} /></div>
    </section>
    <div className={s.dualButtons}><button disabled={resting || changingFloor} className={lastFoot === "L" ? s.footUsed : ""} onClick={() => tap("L")}>左腳</button><button disabled={resting || changingFloor} className={lastFoot === "R" ? s.footUsed : ""} onClick={() => tap("R")}>右腳</button></div>
  </Shell>;
}

type OrientationStatus = "idle" | "requesting" | "starting" | "active" | "denied" | "insecure" | "unsupported";
type OrientationEventConstructor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> };
type MotionEventConstructor = typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };
type SensorSource = "orientation" | "motion";

const BLISTER_ROUNDS = 5;

function makeBlisterSequence() {
  const cells = Array.from({ length: 9 }, (_, index) => index);
  for (let index = cells.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [cells[index], cells[swap]] = [cells[swap], cells[index]];
  }
  return cells.slice(0, BLISTER_ROUNDS);
}

export function PillGame({ finish, exit }: Props) {
  const [sequence] = useState(() => makeBlisterSequence());
  const [sweetSpots] = useState(() => Array.from({ length: BLISTER_ROUNDS }, (_, index) => {
    const start = 40 + Math.floor(Math.random() * 15);
    return { start, end: start + 23 - index };
  }));
  const [round, setRound] = useState(0);
  const [stage, setStage] = useState<"press" | "catch">("press");
  const [force, setForce] = useState(0);
  const [charging, setCharging] = useState(false);
  const [usedCells, setUsedCells] = useState<number[]>([]);
  const [flight, setFlight] = useState<{ x: number; y: number; angle: number } | null>(null);
  const [cupX, setCupX] = useState(50);
  const [caught, setCaught] = useState(0);
  const [missed, setMissed] = useState(0);
  const [weakPresses, setWeakPresses] = useState(0);
  const [wrongCell, setWrongCell] = useState<number | null>(null);
  const [orientationStatus, setOrientationStatus] = useState<OrientationStatus>("idle");
  const [sensorPromptOpen, setSensorPromptOpen] = useState(true);
  const [message, setMessage] = useState("按住亮起嘅泡罩");
  const stageRef = useRef<HTMLElement>(null);
  const blisterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cupRef = useRef<HTMLDivElement>(null);
  const chargingRef = useRef(false);
  const chargeStartedRef = useRef(0);
  const forceRef = useRef(0);
  const cupXRef = useRef(50);
  const cupVelocityRef = useRef(0);
  const cupDraggingRef = useRef(false);
  const filteredTiltRef = useRef(0);
  const tiltRef = useRef(0);
  const orientationListenerRef = useRef<((event: DeviceOrientationEvent) => void) | null>(null);
  const motionListenerRef = useRef<((event: DeviceMotionEvent) => void) | null>(null);
  const activeSensorRef = useRef<SensorSource | null>(null);
  const sensorAttachedAtRef = useRef(0);
  const orientationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orientationPermissionAttemptedRef = useRef(false);
  const releasePendingRef = useRef(false);
  const roundRef = useRef(0);
  const caughtRef = useRef(0);
  const missedRef = useRef(0);
  const weakPressesRef = useRef(0);
  const flightFrameRef = useRef(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);
  const sweetSpot = sweetSpots[round];
  const activeCell = sequence[round];

  useEffect(() => {
    if (!charging) return;
    let frame = 0;
    const oneWay = 1250 - round * 85;
    const loop = (now: number) => {
      const phase = ((now - chargeStartedRef.current) / oneWay) % 2;
      const next = Math.round(phase <= 1 ? phase * 100 : (2 - phase) * 100);
      forceRef.current = next;
      setForce(next);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [charging, round]);

  useEffect(() => () => {
    cancelAnimationFrame(flightFrameRef.current);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (orientationTimeoutRef.current) {
      clearTimeout(orientationTimeoutRef.current);
      orientationTimeoutRef.current = null;
    }
    if (orientationListenerRef.current) {
      window.removeEventListener("deviceorientation", orientationListenerRef.current);
      orientationListenerRef.current = null;
    }
    if (motionListenerRef.current) {
      window.removeEventListener("devicemotion", motionListenerRef.current);
      motionListenerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (orientationStatus !== "active") return;
    let frame = 0;
    let previous = 0;
    const loop = (now: number) => {
      if (!previous) previous = now;
      const delta = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      const targetSpeed = clamp(tiltRef.current / 15, -1, 1) * 58;
      cupVelocityRef.current += (targetSpeed - cupVelocityRef.current) * Math.min(1, delta * 7.5);
      if (!cupDraggingRef.current) {
        const next = clamp(cupXRef.current + cupVelocityRef.current * delta, 12, 88);
        if (next === 12 || next === 88) cupVelocityRef.current *= 0.35;
        cupXRef.current = next;
        setCupX(next);
      } else {
        cupVelocityRef.current = 0;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [orientationStatus]);

  const finishGame = (finalCaught: number, finalMissed: number) => {
    if (done.current) return;
    done.current = true;
    const success = finalCaught >= 3;
    const score = Math.round(clamp(finalCaught * 20 - weakPressesRef.current * 3 + (finalMissed === 0 ? 10 : 0), 25, 100));
    finish(success ? {
      score,
      title: `穩穩接住 ${finalCaught} 粒`,
      observation: "泡罩包裝要同時用指尖力量和準確角度壓開；藥片彈出後又細又易跌，對關節無力、手震或視力下降的長者並不輕鬆。",
      voice: "「有時撳極都出唔到，一用力粒藥又彈咗落地。」",
      action: "可向藥劑師查詢較易開啟的包裝或合適輔助工具；跌落不潔地面的藥物不要自行服用，有疑問應向藥劑師查詢。",
    } : {
      score,
      title: "細藥片接唔穩",
      observation: `五粒藥只接住 ${finalCaught} 粒。手指力量、反應和視力任何一項下降，都會令拆藥和接藥變得困難。`,
      voice: "「又跌咗去邊？我彎低搵都睇唔清。」",
      action: "不要催促長者；可在光線充足、乾淨清爽的桌面拆藥，並向藥劑師查詢合適包裝或輔助工具。",
      outcome: "failure",
    });
  };

  const completeRound = (didCatch: boolean) => {
    cancelAnimationFrame(flightFrameRef.current);
    setFlight(null);
    const nextCaught = caughtRef.current + (didCatch ? 1 : 0);
    const nextMissed = missedRef.current + (didCatch ? 0 : 1);
    caughtRef.current = nextCaught;
    missedRef.current = nextMissed;
    setCaught(nextCaught);
    setMissed(nextMissed);
    setMessage(didCatch ? "接住咗！" : "跌咗，下一粒再試");
    if (roundRef.current >= BLISTER_ROUNDS - 1) {
      feedbackTimerRef.current = setTimeout(() => finishGame(nextCaught, nextMissed), 650);
      return;
    }
    feedbackTimerRef.current = setTimeout(() => {
      roundRef.current += 1;
      setRound(roundRef.current);
      setForce(0);
      forceRef.current = 0;
      setStage("press");
      setMessage("下一粒");
    }, 650);
  };

  const launchPill = (power: number) => {
    const board = stageRef.current;
    const blister = blisterRefs.current[activeCell];
    if (!board || !blister) return;
    const boardRect = board.getBoundingClientRect();
    const blisterRect = blister.getBoundingClientRect();
    let x = blisterRect.left - boardRect.left + blisterRect.width / 2;
    let y = blisterRect.top - boardRect.top + blisterRect.height / 2;
    let velocityY = -300 - power * 0.75;
    const tooStrong = Math.max(0, power - sweetSpot.end);
    const direction = Math.random() < 0.5 ? -1 : 1;
    let velocityX = (Math.random() - 0.5) * 105 + direction * tooStrong * 6;
    let angle = 0;
    let previous = performance.now();
    const loop = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.035);
      previous = now;
      const previousPosition = { x, y };
      velocityY += 720 * delta;
      x += velocityX * delta;
      y += velocityY * delta;
      angle += (velocityX >= 0 ? 1 : -1) * delta * 540;
      if (x < 12 || x > boardRect.width - 12) {
        x = clamp(x, 12, boardRect.width - 12);
        velocityX *= -0.72;
      }
      setFlight({ x, y, angle });
      const cupRect = cupRef.current?.getBoundingClientRect();
      if (cupRect && crossesCupRim(previousPosition, { x, y }, {
        x: cupRect.left - boardRect.left + cupRect.width / 2,
        y: cupRect.top - boardRect.top,
        halfWidth: cupRect.width / 2 - 6,
      })) { completeRound(true); return; }
      if (y > boardRect.height - 10) { completeRound(false); return; }
      flightFrameRef.current = requestAnimationFrame(loop);
    };
    setStage("catch");
    setMessage(power > sweetSpot.end ? "飛得快，移杯接住" : "傾斜或拖動藥杯");
    flightFrameRef.current = requestAnimationFrame(loop);
  };

  const pressBlister = (event: React.PointerEvent<HTMLButtonElement>, index: number) => {
    if (stage !== "press" || chargingRef.current) return;
    if (index !== activeCell) {
      setWrongCell(index);
      setMessage("按亮起嘅泡罩");
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => setWrongCell(null), 320);
      return;
    }
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    chargeStartedRef.current = event.timeStamp;
    forceRef.current = 0;
    setForce(0);
    chargingRef.current = true;
    setCharging(true);
    setMessage("到綠色就放手");
  };
  const releaseBlister = async () => {
    if (!chargingRef.current || stage !== "press" || releasePendingRef.current) return;
    chargingRef.current = false;
    setCharging(false);
    const power = forceRef.current;
    if (power < sweetSpot.start) {
      weakPressesRef.current += 1;
      setWeakPresses(weakPressesRef.current);
      setMessage("力度太細，再試");
      return;
    }
    releasePendingRef.current = true;
    await ensureOrientationPermission();
    releasePendingRef.current = false;
    setUsedCells((cells) => [...cells, activeCell]);
    launchPill(power);
  };
  const cancelPress = () => {
    chargingRef.current = false;
    setCharging(false);
    setForce(0);
    forceRef.current = 0;
  };

  const stopSensors = useCallback(() => {
    if (orientationListenerRef.current) {
      window.removeEventListener("deviceorientation", orientationListenerRef.current);
      orientationListenerRef.current = null;
    }
    if (motionListenerRef.current) {
      window.removeEventListener("devicemotion", motionListenerRef.current);
      motionListenerRef.current = null;
    }
    if (orientationTimeoutRef.current) {
      clearTimeout(orientationTimeoutRef.current);
      orientationTimeoutRef.current = null;
    }
    activeSensorRef.current = null;
    filteredTiltRef.current = 0;
    tiltRef.current = 0;
    cupVelocityRef.current = 0;
  }, []);
  const attachSensorListeners = useCallback((allowOrientation: boolean, allowMotion: boolean) => {
    if (orientationListenerRef.current || motionListenerRef.current) return;
    stopSensors();
    orientationPermissionAttemptedRef.current = true;
    sensorAttachedAtRef.current = performance.now();
    setOrientationStatus("starting");

    const applyReading = (source: SensorSource, rawValue: number, gain: number) => {
      if (source === "motion" && activeSensorRef.current === "orientation") return;
      const firstReading = activeSensorRef.current === null;
      if (source === "orientation" && activeSensorRef.current !== "orientation") {
        activeSensorRef.current = "orientation";
        filteredTiltRef.current = 0;
        tiltRef.current = 0;
      }
      if (activeSensorRef.current === null) activeSensorRef.current = source;
      if (orientationTimeoutRef.current) {
        clearTimeout(orientationTimeoutRef.current);
        orientationTimeoutRef.current = null;
      }
      if (firstReading) setOrientationStatus("active");
      const offset = clamp(rawValue * gain, -20, 20);
      filteredTiltRef.current = filteredTiltRef.current * 0.82 + offset * 0.18;
      tiltRef.current = Math.abs(filteredTiltRef.current) < 2.4 ? 0 : filteredTiltRef.current;
    };

    if (allowOrientation) {
      const orientationListener = (event: DeviceOrientationEvent) => {
        if (typeof event.gamma !== "number") return;
        applyReading("orientation", event.gamma, 1);
      };
      orientationListenerRef.current = orientationListener;
      window.addEventListener("deviceorientation", orientationListener);
    }
    if (allowMotion) {
      const motionListener = (event: DeviceMotionEvent) => {
        const gravityX = event.accelerationIncludingGravity?.x;
        if (typeof gravityX !== "number") return;
        if (activeSensorRef.current === null && performance.now() - sensorAttachedAtRef.current < 250) return;
        applyReading("motion", -gravityX, 3.2);
      };
      motionListenerRef.current = motionListener;
      window.addEventListener("devicemotion", motionListener);
    }

    orientationTimeoutRef.current = setTimeout(() => {
      if (activeSensorRef.current !== null) return;
      setOrientationStatus("unsupported");
    }, 2500);
  }, [stopSensors]);
  const ensureOrientationPermission = async () => {
    if (orientationListenerRef.current || motionListenerRef.current || orientationPermissionAttemptedRef.current) return;
    if (!window.isSecureContext) {
      orientationPermissionAttemptedRef.current = true;
      setOrientationStatus("insecure");
      return;
    }
    const hasOrientation = "DeviceOrientationEvent" in window;
    const hasMotion = "DeviceMotionEvent" in window;
    if (!hasOrientation && !hasMotion) {
      orientationPermissionAttemptedRef.current = true;
      setOrientationStatus("unsupported");
      return;
    }

    const OrientationEventApi = hasOrientation ? window.DeviceOrientationEvent as OrientationEventConstructor : null;
    const MotionEventApi = hasMotion ? window.DeviceMotionEvent as MotionEventConstructor : null;
    const orientationNeedsPermission = typeof OrientationEventApi?.requestPermission === "function";
    const motionNeedsPermission = typeof MotionEventApi?.requestPermission === "function";
    if (!orientationNeedsPermission && !motionNeedsPermission) {
      attachSensorListeners(hasOrientation, hasMotion);
      return;
    }

    orientationPermissionAttemptedRef.current = true;
    setOrientationStatus("requesting");
    let allowOrientation = hasOrientation && !orientationNeedsPermission;
    let allowMotion = hasMotion && !motionNeedsPermission;
    const permissionRequests: Promise<{ source: SensorSource; permission: PermissionState }>[] = [];

    if (orientationNeedsPermission && OrientationEventApi?.requestPermission) {
      try {
        permissionRequests.push(OrientationEventApi.requestPermission().then((permission) => ({ source: "orientation", permission })));
      } catch {
        // Keep requesting the motion sensor; Safari can expose the two APIs separately.
      }
    }
    if (motionNeedsPermission && MotionEventApi?.requestPermission) {
      try {
        permissionRequests.push(MotionEventApi.requestPermission().then((permission) => ({ source: "motion", permission })));
      } catch {
        // Touch dragging remains available if the motion permission request fails.
      }
    }

    const results = await Promise.allSettled(permissionRequests);
    results.forEach((result) => {
      if (result.status !== "fulfilled" || result.value.permission !== "granted") return;
      if (result.value.source === "orientation") allowOrientation = true;
      if (result.value.source === "motion") allowMotion = true;
    });
    if (!allowOrientation && !allowMotion) {
      setOrientationStatus("denied");
      return;
    }
    attachSensorListeners(allowOrientation, allowMotion);
  };

  useEffect(() => {
    if (!window.isSecureContext) return;
    const hasOrientation = "DeviceOrientationEvent" in window;
    const hasMotion = "DeviceMotionEvent" in window;
    if (!hasOrientation && !hasMotion) return;
    const OrientationEventApi = hasOrientation ? window.DeviceOrientationEvent as OrientationEventConstructor : null;
    const MotionEventApi = hasMotion ? window.DeviceMotionEvent as MotionEventConstructor : null;
    const requiresPermission =
      typeof OrientationEventApi?.requestPermission === "function" ||
      typeof MotionEventApi?.requestPermission === "function";
    if (!requiresPermission) attachSensorListeners(hasOrientation, hasMotion);
  }, [attachSensorListeners]);

  const requestSensorFromPrompt = async () => {
    await ensureOrientationPermission();
    setSensorPromptOpen(false);
  };

  const updateCup = (event: React.PointerEvent<HTMLElement>) => {
    if (!cupDraggingRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const next = clamp((event.clientX - rect.left) / rect.width * 100, 12, 88);
    cupXRef.current = next;
    setCupX(next);
  };
  const startCup = (event: React.PointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    cupDraggingRef.current = true;
    cupVelocityRef.current = 0;
    updateCup(event);
  };
  const stopCup = () => { cupDraggingRef.current = false; };
  const orientationHint =
    orientationStatus === "active" ? "重力：開" :
    orientationStatus === "requesting" || orientationStatus === "starting" ? "重力：連接中" :
    orientationStatus === "denied" ? "重力：未授權" :
    orientationStatus === "insecure" ? "重力：需 HTTPS" :
    orientationStatus === "unsupported" ? "重力：不可用" :
    "重力：待啟用";

  return <Shell title="按時食降壓藥" time="晚上 21:00" scene="pillRoom" exit={exit}>
    <p className={s.brief}>到綠色放手，接到三粒過關。</p>
    <section ref={stageRef} className={s.blisterStage} onPointerDown={startCup} onPointerMove={updateCup} onPointerUp={stopCup} onPointerCancel={stopCup}>
      {sensorPromptOpen && <div className={s.sensorPermission} onPointerDown={(event) => event.stopPropagation()}>
        <div><b>開啟重力感應</b><span>傾斜手機移動藥杯；亦可用手指拖動。</span><button type="button" disabled={orientationStatus === "requesting"} onClick={() => { void requestSensorFromPrompt(); }}>{orientationStatus === "requesting" ? "等候授權…" : "允許並開始"}</button><button type="button" onClick={() => { orientationPermissionAttemptedRef.current = true; setSensorPromptOpen(false); }}>直接開始</button></div>
      </div>}
      <div className={s.blisterHud}><span>第 {round + 1} / {BLISTER_ROUNDS} 粒{weakPresses > 0 && <small> · 未壓出 {weakPresses}</small>}</span><b>接住 {caught}</b><i>跌咗 {missed}</i></div>
      <div className={s.forcePanel}>
        <div><span>指尖力度</span><small>{charging ? `${force}%` : stage === "catch" ? "接藥中" : "按住泡罩"}</small></div>
        <div className={s.forceMeter}>
          <i className={s.forceSweetSpot} style={{ left: `${sweetSpot.start}%`, width: `${sweetSpot.end - sweetSpot.start}%` }} />
          <b style={{ left: `${force}%` }} />
        </div>
      </div>
      <div className={`${s.blisterPack} ${stage === "catch" ? s.blisterPackLaunched : ""}`}>
        {Array.from({ length: 9 }, (_, index) => {
          const used = usedCells.includes(index);
          const active = stage === "press" && index === activeCell;
          return <button
            type="button"
            key={index}
            ref={(node) => { blisterRefs.current[index] = node; }}
            className={`${s.blisterCell} ${used ? s.blisterCellEmpty : ""} ${active ? s.blisterCellActive : ""} ${active && charging ? s.blisterCellPressed : ""} ${wrongCell === index ? s.blisterCellWrong : ""}`}
            aria-label={used ? "空泡罩" : active ? "按住這格泡罩" : "未使用泡罩"}
            disabled={used || stage === "catch"}
            onPointerDown={(event) => pressBlister(event, index)}
            onPointerUp={() => { void releaseBlister(); }}
            onPointerCancel={cancelPress}
          ><i />{active && <span>按</span>}</button>;
        })}
      </div>
      <div className={s.blisterMessage} aria-live="polite">{message}</div>
      {flight && <i className={s.flyingPill} style={{ left: flight.x, top: flight.y, transform: `translate(-50%,-50%) rotate(${flight.angle}deg)` }} />}
      <div ref={cupRef} className={`${s.movingMedicineCup} ${stage === "catch" ? s.cupReady : ""}`} style={{ left: `${cupX}%` }}><span>藥杯</span></div>
      <div className={s.cupTrack}><i /></div>
      <span className={s.sensorBadge} data-status={orientationStatus} aria-live="polite">{orientationHint}</span>
      <small className={s.blisterFootnote}>實際服藥請依照藥物標籤及醫護指示</small>
    </section>
  </Shell>;
}

const NIGHT_OBSTACLES = [
  { x: 33, y: 74, image: "/pixel/night-slippers.png", label: "拖鞋", kind: "nightSlippers", radius: 5 },
  { x: 55, y: 54, image: "/pixel/night-cable.png", label: "充電線", kind: "nightCable", radius: 6 },
  { x: 31, y: 35, image: "/pixel/night-rug.png", label: "捲起嘅地毯邊", kind: "nightRug", radius: 6 },
  { x: 72, y: 62, image: "/pixel/night-puddle.png", label: "水漬", kind: "nightPuddle", radius: 6 },
  { x: 65, y: 28, image: "/pixel/night-stool.png", label: "矮櫈", kind: "nightStool", radius: 5.5 },
] as const;

export function NightGame({ finish, exit }: Props) {
  const [pos, setPos] = useState({ x: 13, y: 82 }); const [lit, setLit] = useState(false); const [stumbles, setStumbles] = useState(0); const [facing, setFacing] = useState<"left" | "right">("right");
  const direction = useRef({ x: 0, y: 0 }); const position = useRef(pos); const hitCooldown = useRef<Record<number, number>>({}); const done = useRef(false); const stumbleRef = useRef(0); const litRef = useRef(false);
  useEffect(() => {
    let frame = 0; let previous = performance.now();
    const loop = (now: number) => {
      const delta = Math.min((now - previous) / 1000, 0.08); previous = now;
      if (!done.current) {
        const next = { x: clamp(position.current.x + direction.current.x * 17 * delta, 4, 96), y: clamp(position.current.y + direction.current.y * 17 * delta, 6, 94) };
        if (!litRef.current && Math.hypot(next.x - 9, next.y - 15) < 6) { litRef.current = true; setLit(true); }
        NIGHT_OBSTACLES.forEach((item, index) => {
          hitCooldown.current[index] = Math.max(0, (hitCooldown.current[index] || 0) - delta);
          if (!hitCooldown.current[index] && Math.hypot(next.x - item.x, next.y - item.y) < item.radius) {
            hitCooldown.current[index] = 1.2; stumbleRef.current += 1; setStumbles(stumbleRef.current); next.x = clamp(next.x - direction.current.x * 5, 4, 96); next.y = clamp(next.y - direction.current.y * 5, 6, 94);
            if (stumbleRef.current >= 3) { done.current = true; finish({ score: 20, title: "摸黑跌低咗", observation: "夜晚視野窄，充電線、捲起嘅地毯邊同一對拖鞋，都可能令長者嚴重跌倒；獨居時更可能無法即時求助。", voice: "「唔好郁住，等陣先試吓扶住床邊起身。」", action: "裝感應夜燈、收好充電線、固定地毯邊、移走通道矮櫈，洗手間加防滑墊和扶手。", outcome: "failure" }); }
          }
        });
        position.current = next; setPos(next);
        if (!done.current && Math.hypot(next.x - 90, next.y - 14) < 6) { done.current = true; finish({ score: clamp(100 - stumbleRef.current * 20 + (litRef.current ? 5 : 0), 45, 100), title: litRef.current ? "開咗夜燈，安全行到" : "終於摸到洗手間", observation: litRef.current ? "燈一亮，先發現狹窄通道上到處都係障礙物。改善環境比叫長者『小心啲』更有效。" : `黑暗中踉蹌咗 ${stumbleRef.current} 次，每一步都在冒險。`, voice: "「唔開大燈，怕嘈醒人，又怕浪費電。」", action: "走廊與洗手間使用柔和感應燈，保持地面乾爽，拖鞋要合腳防滑。" }); }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop); return () => cancelAnimationFrame(frame);
  }, [finish]);
  const stop = () => { direction.current = { x: 0, y: 0 }; };
  const move = (x: number, y: number) => {
    direction.current = { x, y };
    if (x < 0) setFacing("left");
    if (x > 0) setFacing("right");
  };
  return <Shell title="摸黑去洗手間" time="深夜 02:00" scene="nightGame" exit={exit}>
    <p className={s.brief}>由左下角床邊行去右上角洗手間。左上角有夜燈；撞到拖鞋、充電線、捲起嘅地毯邊、水漬或矮櫈三次就會跌倒。</p>
    <section className={`${s.nightStage} ${lit ? s.nightLit : ""}`}>
      <span className={s.bedMark}>床</span><span className={s.toiletMark}>洗手間</span><span className={s.lightMark}>夜燈</span>
      {NIGHT_OBSTACLES.map((item) => <i
        key={item.label}
        className={`${s.nightObstacle} ${s[item.kind]}`}
        role="img"
        aria-label={item.label}
        style={{ left: `${item.x}%`, top: `${item.y}%`, backgroundImage: `url("${item.image}")` }}
      />)}
      <div className={`${s.nightWalker} ${facing === "right" ? s.nightFacingRight : s.nightFacingLeft}`} style={{ left: `${pos.x}%`, top: `${pos.y}%` }}><Character pose="sleep" /></div><div className={s.nightMask} style={{ "--light-x": `${pos.x}%`, "--light-y": `${pos.y}%` } as React.CSSProperties} />
    </section>
    <div className={s.timeoutNote}>踉蹌：{stumbles} / 3</div>
    <div className={s.dpad}><button type="button" aria-label="向上行" onPointerDown={() => move(0, -1)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}><i className={`${s.controlGlyph} ${s.controlGlyphUp}`} aria-hidden="true" /></button><div><button type="button" aria-label="向左行" onPointerDown={() => move(-1, 0)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}><i className={`${s.controlGlyph} ${s.controlGlyphLeft}`} aria-hidden="true" /></button><button type="button" aria-label="向右行" onPointerDown={() => move(1, 0)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}><i className={`${s.controlGlyph} ${s.controlGlyphRight}`} aria-hidden="true" /></button></div><button type="button" aria-label="向下行" onPointerDown={() => move(0, 1)} onPointerUp={stop} onPointerCancel={stop} onPointerLeave={stop}><i className={`${s.controlGlyph} ${s.controlGlyphDown}`} aria-hidden="true" /></button></div>
  </Shell>;
}
