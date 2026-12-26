"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { Game } from "@/app/data/games";
import { useUser } from "@/app/data/storage";
import GameOverModal from "./GameOverModal";

const LIVES = 3; // no real game yet, so nothing can take them away
const POINTS_PER_LEVEL = 2500;
const TICK_MS = 220;

export default function GamePlayer({ game }: { game: Game }) {
  const user = useUser();
  const [score, setScore] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);

  const name = typedName ?? user?.name ?? "INVITADO";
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
        level={level}
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        onEnd={() => setOver(true)}
      />

      <CrtScreen title={game.title} paused={paused} />

      {over && (
        <GameOverModal
          gameId={game.id}
          score={score}
          name={name}
          onNameChange={setTypedName}
          onRestart={resetRun}
        />
      )}
    </div>
  );
}

type PlayerHudProps = {
  gameId: string;
  name: string;
  score: number;
  level: number;
  paused: boolean;
  onTogglePause: () => void;
  onEnd: () => void;
};

function PlayerHud({ gameId, name, score, level, paused, onTogglePause, onEnd }: PlayerHudProps) {
  return (
    <div className="player-hud">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div className="hud-stat">
          <div className="l">Jugador</div>
          <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
        </div>
        <div className="hud-stat">
          <div className="l">Puntuación</div>
          <div className="v">{score.toLocaleString("es-ES")}</div>
        </div>
        <div className="hud-stat lives">
          <div className="l">Vidas</div>
          <div className="v">{"♥ ".repeat(LIVES).trim()}</div>
        </div>
        <div className="hud-stat level">
          <div className="l">Nivel</div>
          <div className="v">{String(level).padStart(2, "0")}</div>
        </div>
      </div>
      <div className="hud-actions">
        <button className="btn yellow" onClick={onTogglePause}>
          {paused ? "REANUDAR" : "PAUSA"}
        </button>
        <button className="btn magenta" onClick={onEnd}>FIN</button>
        <Link href={`/juego/${gameId}`} className="btn ghost">SALIR</Link>
      </div>
    </div>
  );
}

function CrtScreen({ title, paused }: { title: string; paused: boolean }) {
  return (
    <div className="crt">
      <div className="crt-screen">
        <div className="game-arena">
          <div className="grid-floor" />
          <div className="enemy e1" />
          <div className="enemy e2" />
          <div className="enemy e3" />
          <div className="player-ship" />
        </div>
        {paused && (
          <div className="crt-content" style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}>
            <div>
              <div className="pixel neon-yellow" style={{ fontSize: 22 }}>EN PAUSA</div>
              <div className="mono" style={{ fontSize: 11, color: "var(--ink-dim)", marginTop: 10, letterSpacing: "0.16em" }}>
                PULSA REANUDAR PARA CONTINUAR
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="crt-bottom">
        <span className="led">SEÑAL OK</span>
        <span>{title} · CRT-83 · 60 HZ</span>
        <span>CARGA · 1MB</span>
      </div>
    </div>
  );
}
