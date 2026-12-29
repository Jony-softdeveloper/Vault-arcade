"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { Game } from "@/app/data/games";
import { GUEST_NAME, useUser } from "@/app/data/storage";
import CrtScreen from "./CrtScreen";
import GameOverModal from "./GameOverModal";
import PlayerHud from "./PlayerHud";

const LIVES = 3; // no real game yet, so nothing can take them away
const POINTS_PER_LEVEL = 2500;
const TICK_MS = 220;

export default function GamePlayer({ game }: { game: Game }) {
  const user = useUser();
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);

  const name = typedName ?? user?.name ?? GUEST_NAME;
  const level = Math.floor(score / POINTS_PER_LEVEL) + 1;

  useEffect(() => {
    if (over || paused) return;
    const timer = setInterval(
      () => setScore((s) => s + Math.floor(10 + Math.random() * 90)),
      TICK_MS,
    );
    return () => clearInterval(timer);
  }, [over, paused]);

  const resetRun = useCallback(() => {
    setScore(0);
    setPaused(false);
    setOver(false);
  }, []);

  // cacheComponents keeps hidden routes alive: start over on the next visit.
  useLayoutEffect(
    () => () => {
      resetRun();
      setTypedName(null);
    },
    [resetRun],
  );

  return (
    <div className="av-player fade-in">
      <PlayerHud
        gameId={game.id}
        name={name}
        score={score}
        lives={LIVES}
        level={level}
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        onEnd={() => setOver(true)}
      />

      <CrtScreen title={game.title} paused={paused}>
        <div className="game-arena">
          <div className="grid-floor" />
          <div className="enemy e1" />
          <div className="enemy e2" />
          <div className="enemy e3" />
          <div className="player-ship" />
        </div>
      </CrtScreen>

      {over && (
        <GameOverModal
          gameId={game.id}
          playable={game.playable}
          score={score}
          name={name}
          onNameChange={setTypedName}
          onRestart={resetRun}
        />
      )}
    </div>
  );
}
