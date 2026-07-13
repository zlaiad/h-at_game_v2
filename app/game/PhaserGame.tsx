"use client";

import { useEffect, useRef } from "react";
import { mountPhaserGame, type GameLevel } from "./createGame";

export function PhaserGame({ level, onComplete, onQuit }: { level: GameLevel; onComplete: (score: number, note: string) => void; onQuit: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let disposed = false;
    let game: Awaited<ReturnType<typeof mountPhaserGame>> | undefined;
    if (host.current) {
      mountPhaserGame({ parent: host.current, level, onComplete: (score, note) => completeRef.current(score, note) }).then(instance => {
        if (disposed) instance.destroy(true); else game = instance;
      });
    }
    return () => { disposed = true; game?.destroy(true); };
  }, [level]);

  return <main className="phone phaser-shell" data-testid={`phaser-${level}`}>
    <div ref={host} className="phaser-host" />
    <button className="phaser-exit" onClick={onQuit} aria-label="退出遊戲">×</button>
    <span className="engine-badge">PHASER 3</span>
  </main>;
}
