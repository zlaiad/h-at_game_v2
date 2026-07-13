"use client";

import { useEffect, useRef } from "react";
import { mountPixelGame, type PixelLevel } from "./createPixelGame";
import s from "../pixel.module.css";

export function PixelPhaserGame({ level, onComplete, onQuit }: { level: PixelLevel; onComplete: (score: number, note: string) => void; onQuit: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const completeRef = useRef(onComplete);
  useEffect(() => { completeRef.current = onComplete; }, [onComplete]);
  useEffect(() => {
    let disposed = false;
    let game: Awaited<ReturnType<typeof mountPixelGame>> | undefined;
    if (host.current) mountPixelGame({ parent: host.current, level, onComplete: (score, note) => completeRef.current(score, note) }).then((instance) => {
      if (disposed) instance.destroy(true); else game = instance;
    });
    return () => { disposed = true; game?.destroy(true); };
  }, [level]);
  return <main className={`${s.phone} ${s.game}`} data-testid={`pixel-game-${level}`}>
    <div ref={host} className={s.gameHost} />
    <button className={s.exit} onClick={onQuit} aria-label="退出像素游戏">×</button>
  </main>;
}
