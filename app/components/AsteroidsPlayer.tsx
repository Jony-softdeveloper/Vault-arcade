"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Game } from "@/app/data/games";
import { GUEST_NAME, useUser } from "@/app/data/storage";
import { createAsteroidsGame, STARTING_LIVES, type GameHandle, type GameStats } from "@/app/games/asteroids/game";
import CrtScreen from "./CrtScreen";
import GameOverModal from "./GameOverModal";
import PlayerHud from "./PlayerHud";

const INITIAL_STATS: GameStats = { score: 0, lives: STARTING_LIVES, level: 1 };

export default function AsteroidsPlayer({ game }: { game: Game }) {
  const user = useUser();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<GameHandle | null>(null);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [paused, setPaused] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null); // set once the run is over
  const [typedName, setTypedName] = useState<string | null>(null);

  const name = typedName ?? user?.name ?? GUEST_NAME;

  // Also runs again each time cacheComponents shows the route: a new run every visit.
  useEffect(() => {
    if (!canvasRef.current) return;
    const handle = createAsteroidsGame(canvasRef.current, {
      onStats: setStats,
      onGameOver: setFinalScore,
    });
    handleRef.current = handle;
    return () => {
      handle.destroy();
      handleRef.current = null;
    };
  }, []);

  // The route stays alive while hidden: drop the UI state of the previous run.
  useLayoutEffect(
    () => () => {
      setStats(INITIAL_STATS);
      setPaused(false);
      setFinalScore(null);
      setTypedName(null);
    },
    [],
  );

  const togglePause = () => {
    // Otherwise Space would click the still focused button.
    (document.activeElement as HTMLElement | null)?.blur();
    if (paused) handleRef.current?.resume();
    else handleRef.current?.pause();
    setPaused(!paused);
  };

  const end = () => {
    handleRef.current?.resume();
    setPaused(false);
    handleRef.current?.end();
  };

  const restart = () => {
    setPaused(false);
    setFinalScore(null);
    handleRef.current?.restart();
  };

  return (
    <div className="av-player fade-in">
      <PlayerHud
        gameId={game.id}
        name={name}
        score={stats.score}
        lives={stats.lives}
        level={stats.level}
        paused={paused}
        onTogglePause={togglePause}
        onEnd={end}
      />

      {game.keyboardOnly && <p className="keyboard-notice">REQUIERE TECLADO</p>}

      <CrtScreen title={game.title} paused={paused}>
        <canvas
          ref={canvasRef}
          className="game-canvas"
          width={800}
          height={600}
          aria-label={`Partida de ${game.title}`}
        />
      </CrtScreen>

      {finalScore !== null && (
        <GameOverModal
          gameId={game.id}
          playable={game.playable}
          score={finalScore}
          name={name}
          onNameChange={setTypedName}
          onRestart={restart}
        />
      )}
    </div>
  );
}
