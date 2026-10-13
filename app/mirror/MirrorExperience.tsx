"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import s from "./mirror.module.css";
import { ClinicGame, MarketGame, MinibusGame, NightGame, PillGame, StairsGame } from "./HongKongGames";
import { PROGRESS_KEY, readProgress, recordResult, totalScore, nextEyeStamina, balanceVelocity, registerWalkingTap, walkingSpeed, type Progress, type WalkingRhythm } from "./gameLogic";
import { startBalanceTilt, type TiltStatus } from "./balanceTilt";
import { probeSensorAccess, hasSensorAccess, type SensorAccess } from "./sensorAccess";

type LevelId = "balance" | "medicine" | "minibus" | "crossing" | "market" | "clinic" | "stairs" | "scam" | "pills" | "night";
type Screen = "home" | LevelId | "result" | "final";

type Debrief = {
  score: number;
  title: string;
  observation: string;
  voice: string;
  action: string;
  outcome?: "success" | "failure";
};

const LEVELS: Array<{ id: LevelId; time: string; icon: string; title: string }> = [
  { id: "balance", time: "清晨", icon: "起", title: "起身企穩" },
  { id: "medicine", time: "晨早", icon: "藥", title: "睇清醫院藥袋" },
  { id: "minibus", time: "上午", icon: "巴", title: "截綠色小巴" },
  { id: "crossing", time: "上午", icon: "行", title: "安全島分段過路" },
  { id: "market", time: "上午", icon: "餸", title: "街市買餸找續" },
  { id: "clinic", time: "下晝", icon: "院", title: "公立醫院覆診" },
  { id: "stairs", time: "下晝", icon: "樓", title: "舊樓行樓梯" },
  { id: "scam", time: "晚上", icon: "電", title: "猜猜我是誰" },
  { id: "pills", time: "晚上", icon: "丸", title: "按時食降壓藥" },
  { id: "night", time: "深夜", icon: "夜", title: "摸黑去洗手間" },
];
const LEVEL_IDS = LEVELS.map((level) => level.id);
const MAX_TOTAL_SCORE = LEVELS.length * 100;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function DirectionGlyph({ direction }: { direction: "up" | "right" | "down" | "left" }) {
  const className = direction === "up" ? s.controlGlyphUp : direction === "right" ? s.controlGlyphRight : direction === "down" ? s.controlGlyphDown : s.controlGlyphLeft;
  return <i className={`${s.controlGlyph} ${className}`} aria-hidden="true" />;
}

function Character({ pose = "stand", className = "" }: { pose?: "stand" | "walk" | "phone" | "win" | "lose"; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`${s.character} ${className}`} src={`/pixel/apo-coarse-${pose}.png`} alt="陳太" />;
}

function Home({ progress, ready, storageAvailable, choose, restart, summary }: { progress: Progress; ready: boolean; storageAvailable: boolean; choose: (level: LevelId) => void; restart: () => void; summary: () => void }) {
  const experienced = Object.keys(progress).length;
  const passed = Object.values(progress).filter((item) => item.passed).length;
  return <main className={`${s.phone} ${s.home}`}>
    <div className={s.homeFrame}>
      <div className={s.homeBackdrop} />
      <div className={s.topBar}><span className={s.lifeCount}><i aria-hidden="true" /><strong>× 1</strong></span><b>香港生活體感</b><em>已體驗 {experienced} / 10</em></div>
      <header className={s.brand}>
        <small>香港長者生活體驗</small>
        <h1>阿婆嘅一日</h1>
        <p>唔係做唔到，只係每一步都更費力。</p>
      </header>
      <Character className={s.homeCharacter} />
      <section className={s.menu}>
        <div className={s.menuLabel}>十段香港生活時光</div>
        <button className={s.totalScoreEntry} disabled={!ready} onClick={summary}><span>總積分 <strong>{totalScore(progress, LEVEL_IDS)}</strong><small> / {MAX_TOTAL_SCORE}</small></span><b>查看積分 <DirectionGlyph direction="right" /></b></button>
        {LEVELS.map((level, index) => <button
          key={level.id}
          data-testid={`mirror-level-${level.id}`}
          className={`${s.levelCard} ${s[`tone${index % 5 + 1}`]} ${progress[level.id]?.passed ? s.cleared : ""}`}
          disabled={!ready}
          onClick={() => choose(level.id)}
        >
          <i>{level.icon}</i><span><small>{level.time}{progress[level.id] ? ` · ${progress[level.id].passed ? "已過關" : "已體驗 · 可再試"}` : ""}</small><strong>{level.title}</strong></span><b className={s.cardState}>{progress[level.id]?.passed ? <i className={s.cardCheck} aria-label="已過關" /> : <DirectionGlyph direction="right" />}</b>
        </button>)}
        <div className={s.progressSummary} aria-live="polite">已過關 {passed} / 10 · {storageAvailable ? "進度儲存喺呢部裝置" : "未能儲存，關閉頁面後進度會重設"}</div>
        <button className={s.restartButton} disabled={!ready || experienced === 0} onClick={restart}>重新體驗</button>
      </section>
    </div>
  </main>;
}

function GameShell({ title, time, scene, onExit, children }: { title: string; time: string; scene: string; onExit: () => void; children: React.ReactNode }) {
  return <main className={`${s.phone} ${s.game} ${s[scene]}`}>
    <div className={s.sceneWash} />
    <div className={s.gameTop}>
      <button onClick={onExit} aria-label="返回主頁">×</button>
      <b>{title}</b><span>{time}</span>
    </div>
    <div className={s.gameBody}>{children}</div>
  </main>;
}

function BalanceGame({ finish, exit }: { finish: (result: Debrief) => void; exit: () => void }) {
  const [started, setStarted] = useState(false);
  const [checkingSensor, setCheckingSensor] = useState(true);
  const [tiltStatus, setTiltStatus] = useState<TiltStatus>("idle");
  const tilt = useRef(0);
  const filteredTilt = useRef(0);
  const sensorSession = useRef(0);
  const stopSensor = useRef<(() => void) | null>(null);
  const [balance, setBalance] = useState(0);
  const [remaining, setRemaining] = useState(15);
  const [blackouts, setBlackouts] = useState(0);
  const control = useRef(0);
  const balanceRef = useRef(0);
  const blackoutsRef = useRef(0);
  const done = useRef(false);

  const start = useCallback(async (withTilt: boolean, access?: SensorAccess) => {
    const session = ++sensorSession.current;
    if (withTilt) {
      const stop = await startBalanceTilt(
        (value) => { if (session === sensorSession.current) tilt.current = value; },
        (status) => { if (session === sensorSession.current) setTiltStatus(status); },
        access,
      );
      if (session !== sensorSession.current) { stop(); return; }
      stopSensor.current = stop;
    }
    setStarted(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void probeSensorAccess(controller.signal).then((access) => {
      if (controller.signal.aborted) return;
      setCheckingSensor(false);
      if (hasSensorAccess(access)) void start(true, access);
      else if (access.reason !== "prompt") void start(false);
    });
    return () => { controller.abort(); sensorSession.current += 1; stopSensor.current?.(); };
  }, [start]);

  useEffect(() => {
    if (!started) return;
    let frame = 0; let previous = performance.now(); let elapsed = 0;
    const loop = (now: number) => {
      if (document.hidden) { control.current = 0; previous = now; frame = requestAnimationFrame(loop); return; }
      const delta = Math.min((now - previous) / 1000, 0.08); previous = now; elapsed += delta;
      filteredTilt.current += (tilt.current - filteredTilt.current) * (1 - Math.exp(-delta * 9));
      balanceRef.current += balanceVelocity(elapsed, filteredTilt.current, control.current) * delta;
      if (Math.abs(balanceRef.current) > 1.02) {
        blackoutsRef.current += 1; setBlackouts(blackoutsRef.current); balanceRef.current *= -0.38;
      }
      setBalance(balanceRef.current);
      const left = Math.max(0, 15 - elapsed); setRemaining(left);
      if (left <= 0 && !done.current) {
        done.current = true;
        const score = clamp(100 - blackoutsRef.current * 18 - Math.round(Math.abs(balanceRef.current) * 12), 30, 100);
        finish({ score, title: blackoutsRef.current ? "終於企穩咗" : "慢慢起身，企得好穩", observation: "長者突然由瞓低變成站立，血壓調節未必跟得切，短短幾秒已經可能頭暈同失平衡。", voice: "「唔好催，等我坐一陣先起身。」", action: "提醒屋企人分三步起身：先轉側、再坐起、最後先企；床邊保持無雜物。" });
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [finish, started]);

  return <GameShell title="起身企穩" time="清晨 06:10" scene="bedroom" onExit={exit}>
    <p className={s.brief}>傾斜手機抵消身體搖晃，亦可按左右穩住；盡量將光標留喺綠色區。</p>
    <section className={s.balanceScene}>
      <div className={s.balanceBackdrop} />
      {!started && <div className={s.sensorPermission}><div>{checkingSensor ? <b>準備感應中…</b> : <><b>慢慢起身，企穩先</b><span>手機傾斜同身體抖動會一齊影響光標。</span><button disabled={tiltStatus === "requesting"} onClick={() => { void start(true); }}>{tiltStatus === "requesting" ? "等候授權…" : "允許感應並開始"}</button><button onClick={() => { void start(false); }}>用按鈕開始</button></>}</div></div>}
      <div className={s.blackout} style={{ opacity: clamp((Math.abs(balance) - 0.55) * 1.8, 0, 0.82) }} />
      <div className={s.balanceInfo}><b>{Math.ceil(remaining)}</b><small>秒</small><span>眼前發黑 {blackouts} 次</span></div>
    </section>
    <div className={s.balanceSensorState} role="status">{!started ? "準備好先開始" : tiltStatus === "active" ? "傾斜感應已開 · 左右按鈕亦可用" : tiltStatus === "waiting" ? "等候感應訊號 · 可先用左右按鈕" : "按左右按鈕穩住身體"}</div>
    <div className={s.balanceTrack}><i /><b style={{ left: `${50 + balance * 45}%` }} /></div>
    <div className={s.dualButtons}>
      <button
        disabled={!started}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); control.current = -1; }}
        onPointerUp={() => { control.current = 0; }}
        onPointerCancel={() => { control.current = 0; }}
        onLostPointerCapture={() => { control.current = 0; }}
        onPointerLeave={() => { control.current = 0; }}
      ><DirectionGlyph direction="left" /><span>向左穩住</span></button>
      <button
        disabled={!started}
        onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); control.current = 1; }}
        onPointerUp={() => { control.current = 0; }}
        onPointerCancel={() => { control.current = 0; }}
        onLostPointerCapture={() => { control.current = 0; }}
        onPointerLeave={() => { control.current = 0; }}
      ><span>向右穩住</span><DirectionGlyph direction="right" /></button>
    </div>
  </GameShell>;
}

function MedicineGame({ finish, exit }: { finish: (result: Debrief) => void; exit: () => void }) {
  const [focusing, setFocusing] = useState(false);
  const [stamina, setStamina] = useState(100);
  const staminaRef = useRef(100);
  const focusingRef = useRef(false);
  const answered = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      staminaRef.current = nextEyeStamina(staminaRef.current, focusingRef.current);
      setStamina(staminaRef.current);
      if (staminaRef.current === 0) { focusingRef.current = false; setFocusing(false); }
    }, 80);
    return () => window.clearInterval(timer);
  }, []);

  const answer = (correct: boolean) => {
    if (answered.current) return; answered.current = true;
    finish(correct ? {
      score: Math.round(65 + stamina * 0.35), title: "睇清楚醫院藥袋喇", observation: "公立醫院藥袋要同時睇清每次粒數、每日次數同飯前飯後；視力下降時，一行細字已經足以造成重複服藥。", voice: "「我唔係唔識字，係藥袋啲字真係太密。」", action: "用大字藥盒按早、午、晚分類，保留原本藥袋核對；有疑問就問藥劑師，唔好靠估。"
    } : {
      score: 35, title: "今次睇錯咗份量", observation: "睇唔清藥袋指示可能造成漏服或者重複服藥，唔應該只怪長者大意。", voice: "「大概係一日一次掛……唔想又打電話煩你。」", action: "定期核對藥袋標籤、覆診日期同剩餘藥量，避免只靠記憶。", outcome: "failure"
    });
  };

  const focusHandlers = {
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => { event.currentTarget.setPointerCapture(event.pointerId); if (staminaRef.current > 2) { focusingRef.current = true; setFocusing(true); } },
    onPointerUp: () => { focusingRef.current = false; setFocusing(false); },
    onPointerCancel: () => { focusingRef.current = false; setFocusing(false); },
    onLostPointerCapture: () => { focusingRef.current = false; setFocusing(false); },
  };

  return <GameShell title="睇清醫院藥袋" time="晨早 07:00" scene="medicineRoom" onExit={exit}>
    <p className={s.brief}>公立醫院派咗幾包藥。按住「瞇眼睇清」可以短暫看清標籤，但眼力會快速消耗。</p>
    <section className={s.medicinePanel}>
      <div className={`${s.leaflet} ${focusing && stamina > 0 ? s.focused : ""}`}>
        <h3>醫院管理局 · 藥物標籤</h3>
        <p><b>降血壓藥</b>　每次一粒，每日兩次。</p>
        <p>早餐及晚餐後服用；漏服後切勿自行加倍。</p>
      </div>
      <div className={s.glare} />
    </section>
    <div className={s.meterLabel}><span>眼力</span><b>{Math.round(stamina)}</b></div>
    <div className={s.meter}><i style={{ width: `${stamina}%` }} /></div>
    <button className={s.holdAction} {...focusHandlers}><i className={s.eyeGlyph} aria-hidden="true" /><span>{stamina <= 2 ? "抖一抖，眼力恢復中" : "按住 · 瞇眼睇清"}</span></button>
    <div className={s.question}><b>應該點樣食？</b><button onClick={() => answer(false)}>每日一次，每次兩粒</button><button onClick={() => answer(true)}>每日兩次，每次一粒</button><button onClick={() => answer(false)}>每日三次，每次半粒</button></div>
  </GameShell>;
}

function CrossingGame({ finish, exit }: { finish: (result: Debrief) => void; exit: () => void }) {
  const [progress, setProgress] = useState(0);
  const [stamina, setStamina] = useState(100);
  const [green, setGreen] = useState(true);
  const [seconds, setSeconds] = useState(8);
  const rhythm = useRef<WalkingRhythm>({ lastTap: -Infinity, interval: 500 });
  const [walking, setWalking] = useState(false);
  const greenRef = useRef(true);
  const progressRef = useRef(0);
  const staminaRef = useRef(100);
  const done = useRef(false);

  useEffect(() => {
    let frame = 0; let previous = performance.now(); let cycleElapsed = 0;
    const loop = (now: number) => {
      if (document.hidden) { rhythm.current.lastTap = -Infinity; previous = now; frame = requestAnimationFrame(loop); return; }
      const delta = Math.min((now - previous) / 1000, 0.08); previous = now; cycleElapsed += delta;
      const greenTime = 8;
      const cycle = cycleElapsed % (greenTime + 5); const isGreen = cycle < greenTime; setGreen(isGreen); setSeconds(Math.ceil(isGreen ? greenTime - cycle : greenTime + 5 - cycle));
      greenRef.current = isGreen;
      const safe = progressRef.current <= 2 || (progressRef.current >= 46 && progressRef.current <= 54) || progressRef.current >= 98;
      if (!isGreen && !safe && !done.current) {
        done.current = true;
        finish({ score: 35, title: "紅燈喇，仲喺車路中間", observation: "長者步速較慢，出發時機同途中要唔要喺安全島停低，都需要同時判斷；就算已經盡力，亦可能趕唔切燈號。", voice: "「我真係已經行得好快……」", action: "綠燈亮起先出發；到安全島要再睇清剩餘時間，唔夠時間就停低等下一輪。", outcome: "failure" });
        return;
      }
      const speed = isGreen ? walkingSpeed(rhythm.current, now, staminaRef.current) : 0;
      setWalking(speed > 0);
      if (speed > 0) {
        progressRef.current = Math.min(100, progressRef.current + speed * delta);
        staminaRef.current = Math.max(0, staminaRef.current - 6 * (speed / 6.3) * delta);
      } else staminaRef.current = Math.min(100, staminaRef.current + 5 * delta);
      if (!isGreen) rhythm.current.lastTap = -Infinity;
      setProgress(progressRef.current); setStamina(staminaRef.current);
      if (progressRef.current >= 100 && !done.current) {
        done.current = true;
        finish({ score: clamp(Math.round(66 + staminaRef.current * 0.3), 70, 100), title: "安全過到對面", observation: "安全島只係中途避險位置。你可以按剩餘綠燈時間決定繼續，亦可以主動停低，等下一輪先完成另一半。", voice: "「唔使催，我睇清燈號先決定行唔行。」", action: "畀長者自己判斷出發時機；到安全島時再睇燈號，唔好由同行者催住繼續行。" });
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [finish]);

  const tapWalk = () => {
    if (done.current || !greenRef.current) return;
    rhythm.current = registerWalkingTap(rhythm.current, performance.now());
  };
  const atIsland = progress >= 46 && progress <= 54;
  const phaseMessage = progress < 46
    ? "第一段：自己睇燈號，行去安全島"
    : atIsland
      ? green ? "安全島：仲係綠燈，可繼續或停低" : "安全島：紅燈，原地等候較安全"
      : "第二段：繼續行到對面";
  const phaseName = atIsland ? "island" : progress < 46 ? "first" : "second";

  return <GameShell title="安全島分段過路" time="上午 09:30" scene="roadRoom" onExit={exit}>
    <p className={s.brief}>連續撳掣行路，撳快少少會行快少少，唔撳就停低。留意燈號，必要時喺安全島抖一抖。</p>
    <section className={s.roadStage}>
      <div className={s.signal} data-green={green}><b>{seconds}</b><small>{green ? "綠燈" : "紅燈"}</small></div>
      <div className={s.safeIsland}><span>安全島</span></div>
      <div className={s.walkerOnRoad} style={{ left: `${8 + progress * 0.84}%` }}><Character pose="walk" /></div>
    </section>
    <div className={s.crossingPhase} data-phase={phaseName}>{phaseMessage}</div>
    <div className={s.meterLabel}><span>腿力</span><b>{Math.round(stamina)}</b></div>
    <div className={`${s.meter} ${s.staminaMeter}`}><i style={{ transform: `scaleX(${clamp(stamina / 100, 0, 1)})` }} /></div>
    <button className={s.holdAction} disabled={!green} onClick={tapWalk} onKeyDown={(event) => { if (event.repeat) event.preventDefault(); }}><span>{!green ? "紅燈 · 等一等" : walking ? "繼續撳 · 穩住步速" : "連續撳 · 向前行"}</span><DirectionGlyph direction="right" /></button>
  </GameShell>;
}

function ScamGame({ finish, exit }: { finish: (result: Debrief) => void; exit: () => void }) {
  const [step, setStep] = useState(0);
  const [wrongs, setWrongs] = useState(0);
  const [gaveName, setGaveName] = useState(false);
  const [verified, setVerified] = useState(false);
  const [pressedChoice, setPressedChoice] = useState<number | null>(null);
  const choiceTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (choiceTimer.current !== null) window.clearTimeout(choiceTimer.current);
  }, []);
  const chooseAnswer = (index: number, action: () => void) => {
    if (pressedChoice !== null) return;
    setPressedChoice(index);
    choiceTimer.current = window.setTimeout(() => {
      action();
      setPressedChoice(null);
      choiceTimer.current = null;
    }, 180);
  };
  const lines = [
    "嫲嫲，我換咗電話呀！估下我係邊個？",
    gaveName ? "係呀，我係阿明。我畀人拉咗，要即刻交八萬蚊保釋金，千祈唔好話畀其他人知！" : "電話壞咗把聲唔同啫。總之我畀人拉咗，要即刻交八萬蚊保釋金！",
    verified ? "你用原本電話打畀阿明——佢正喺屋企食飯，根本冇被捕。" : "對方不停催你：『而家即刻去銀行，唔係我會坐監！』",
  ];
  const safe = () => finish({ score: clamp(100 - wrongs * 15, 55, 100), title: "停一停，成功識破騙案", observation: "『猜猜我是誰』會利用長者自己講出嘅名字，再用親友情急同時間壓力阻止核實。最有效一步係收線，用原本電話直接聯絡家人。", voice: "「把聲唔似，但佢話自己係阿明，我一下就慌咗。」", action: "不透露姓名、不按對方指示交錢；先收線，用原有聯絡方式核實，懷疑受騙可致電防騙易 18222。" });
  const lose = () => finish({ score: 20, title: "差啲交出八萬蚊", observation: "騙徒先取得親人名字，再製造被捕、受傷等緊急情況，令人冇時間冷靜核實。", voice: "「佢話阿明會坐監，我邊仲諗到咁多？」", action: "家人預先約定核實方法；任何陌生號碼要求現金或轉帳，都先收線再致電 18222 查詢。", outcome: "failure" });

  return <GameShell title="猜猜我是誰" time="晚上 19:30" scene="phoneRoom" onExit={exit}>
    <p className={s.brief}>陌生號碼自稱係屋企人，仲話有急事要錢。唔好跟住對方節奏，先核實身份。</p>
    <section className={s.scamStage}>
      <div className={s.unknownCaller}><span>？</span><b>不明來電</b><small>+852 6••• ••91</small></div>
      <div key={step} className={s.callTranscript}>{lines[step]}</div>
      {step === 0 && <div className={s.scamChoices}><button className={pressedChoice === 0 ? s.choicePressed : ""} onClick={() => chooseAnswer(0, () => { setGaveName(true); setWrongs(1); setStep(1); })}>「係阿明呀？」</button><button className={pressedChoice === 1 ? s.choicePressed : ""} onClick={() => chooseAnswer(1, () => setStep(1))}>「你先講自己叫咩名」</button></div>}
      {step === 1 && <div className={s.scamChoices}><button className={pressedChoice === 0 ? s.choicePressed : ""} onClick={() => chooseAnswer(0, () => { setWrongs((value) => value + 1); setStep(2); })}>「要幾多錢？我去拎」</button><button className={pressedChoice === 1 ? s.choicePressed : ""} onClick={() => chooseAnswer(1, () => { setVerified(true); setStep(2); })}>收線，用原本電話打畀阿明</button></div>}
      {step === 2 && <div className={s.scamChoices}>{verified ? <><button className={pressedChoice === 0 ? s.choicePressed : ""} onClick={() => chooseAnswer(0, safe)}>保留資料，致電 18222 查詢</button><button className={pressedChoice === 1 ? s.choicePressed : ""} onClick={() => chooseAnswer(1, safe)}>提醒屋企人有人冒認</button></> : <><button className={pressedChoice === 0 ? s.choicePressed : ""} onClick={() => chooseAnswer(0, lose)}>搭的士去交現金</button><button className={pressedChoice === 1 ? s.choicePressed : ""} onClick={() => chooseAnswer(1, safe)}>停低，先打畀屋企人核實</button></>}</div>}
      <Character pose="phone" className={s.scamCharacter} />
    </section>
    <div className={s.phoneStats}><span>核實身份先</span><b>危險選擇 {wrongs} 次</b></div>
  </GameShell>;
}

function Result({ level, result, completed, home, replay, next }: { level: LevelId; result: Debrief; completed: number; home: () => void; replay: () => void; next: () => void }) {
  const isLast = completed >= LEVELS.length;
  return <main className={`${s.phone} ${s.result}`}>
    <div className={s.resultTop}><span>{result.outcome === "failure" ? "已體驗 · 未過關" : "順利過關"}</span><b>{LEVELS.find((item) => item.id === level)?.title}</b></div>
    <h2>{result.title}</h2>
    <div className={s.resultScore}><b>{result.score}</b><span>分</span></div>
    <Character pose={result.outcome === "failure" ? "lose" : "win"} className={s.resultCharacter} />
    <section className={s.debrief}>
      <small>生活觀察</small><p>{result.observation}</p>
      <blockquote>{result.voice}</blockquote>
      <div><b>今日可以做：</b>{result.action}</div>
    </section>
    <div className={s.resultActions}><button onClick={replay}>再玩一次</button><button onClick={home}>返回主頁</button><button className={s.nextButton} onClick={next}>{isLast ? "查看總積分" : "下一段時光"}</button></div>
  </main>;
}

function Final({ home, restart, progress }: { home: () => void; restart: () => void; progress: Progress }) {
  const experienced = LEVEL_IDS.filter((id) => progress[id]?.experienced).length;
  const passed = LEVEL_IDS.filter((id) => progress[id]?.passed).length;
  const complete = experienced === LEVELS.length;
  return <main className={`${s.phone} ${s.final} ${s.finalSummary}`}>
    <header><small>阿婆嘅一日</small><h1>{complete ? "一日體驗總結" : "我的積分"}</h1><Character pose={complete ? "win" : "stand"} className={s.scoreCharacter} /></header>
    <div className={s.totalScorePanel} aria-label={`總積分 ${totalScore(progress, LEVEL_IDS)}，滿分 ${MAX_TOTAL_SCORE}`}>
      <span>總積分</span><strong data-testid="total-score">{totalScore(progress, LEVEL_IDS)}</strong><small>滿分 {MAX_TOTAL_SCORE} 分</small>
    </div>
    <p>已體驗 {experienced} / {LEVELS.length} · 已過關 {passed} / {LEVELS.length}</p>
    <div className={s.scoreRules}>每關取最高分，重玩唔會重複累加。<br />{complete ? "可向活動工作人員出示此頁核對積分。" : "仲有關卡未體驗，可以繼續挑戰。"}</div>
    <details className={s.scoreDetails}><summary>各關積分</summary><ol>{LEVELS.map((item) => <li key={item.id}><span>{item.title}</span><b>{progress[item.id]?.experienced ? `${progress[item.id].bestScore} 分` : "未體驗"}</b></li>)}</ol></details>
    <section><b>由今日開始：</b><span>畀多幾秒，字放大一點，指示清楚一點；先問佢需要乜，而唔係催佢快啲。</span></section>
    <div className={s.finalActions}><button onClick={home}>返回主頁</button><button onClick={restart}>重新體驗</button></div>
  </main>;
}

export function MirrorExperience() {
  const [screen, setScreen] = useState<Screen>("home");
  const [level, setLevel] = useState<LevelId>("balance");
  const [progress, setProgress] = useState<Progress>({});
  const progressRef = useRef<Progress>({});
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const completed = LEVELS.filter((item) => progress[item.id]?.experienced).map((item) => item.id);
  const [result, setResult] = useState<Debrief | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = readProgress(localStorage.getItem(PROGRESS_KEY), LEVELS.map((item) => item.id));
        progressRef.current = saved;
        setProgress(saved);
      } catch { setStorageAvailable(false); }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const saveProgress = useCallback((value: Progress) => {
    progressRef.current = value;
    setProgress(value);
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, levels: value })); setStorageAvailable(true); }
    catch { setStorageAvailable(false); }
  }, []);
  const restart = () => {
    if (!window.confirm("重新體驗會清除呢部裝置嘅遊戲進度同總積分。如需向工作人員出示積分，請先完成核對。確定重新開始？")) return;
    saveProgress({}); setResult(null); setLevel("balance"); setScreen("home");
  };

  const choose = (next: LevelId) => { setLevel(next); setScreen(next); };
  const finish = useCallback((debrief: Debrief) => {
    setResult({ ...debrief, score: Math.round(debrief.score) });
    saveProgress(recordResult(progressRef.current, level, debrief.score, debrief.outcome === "failure"));
    setScreen("result");
  }, [level, saveProgress]);
  const home = () => setScreen("home");
  const next = () => {
    if (completed.length >= LEVELS.length) { setScreen("final"); return; }
    const current = LEVELS.findIndex((item) => item.id === level);
    const candidate = [...LEVELS.slice(current + 1), ...LEVELS.slice(0, current + 1)].find((item) => !completed.includes(item.id));
    if (candidate) choose(candidate.id); else setScreen("final");
  };

  if (screen === "home") return <Home progress={progress} ready={ready} storageAvailable={storageAvailable} choose={choose} restart={restart} summary={() => setScreen("final")} />;
  if (screen === "balance") return <BalanceGame finish={finish} exit={home} />;
  if (screen === "medicine") return <MedicineGame finish={finish} exit={home} />;
  if (screen === "minibus") return <MinibusGame finish={finish} exit={home} />;
  if (screen === "crossing") return <CrossingGame finish={finish} exit={home} />;
  if (screen === "market") return <MarketGame finish={finish} exit={home} />;
  if (screen === "clinic") return <ClinicGame finish={finish} exit={home} />;
  if (screen === "stairs") return <StairsGame finish={finish} exit={home} />;
  if (screen === "scam") return <ScamGame finish={finish} exit={home} />;
  if (screen === "pills") return <PillGame finish={finish} exit={home} />;
  if (screen === "night") return <NightGame finish={finish} exit={home} />;
  if (screen === "final") return <Final home={home} restart={restart} progress={progress} />;
  return result ? <Result level={level} result={result} completed={completed.length} home={home} replay={() => choose(level)} next={next} /> : null;
}
