import Link from "next/link";
import { formatScore } from "@/app/data/format";

type PlayerHudProps = {
  gameId: string;
  name: string;
  score: number;
  lives: number;
  level: number;
  paused: boolean;
  onTogglePause: () => void;
  onEnd: () => void;
};

export default function PlayerHud({ gameId, name, score, lives, level, paused, onTogglePause, onEnd }: PlayerHudProps) {
  return (
    <div className="player-hud">
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div className="hud-stat">
          <div className="l">Jugador</div>
          <div className="v" style={{ color: "var(--ink)" }}>{name}</div>
        </div>
        <div className="hud-stat">
          <div className="l">Puntuación</div>
          <div className="v">{formatScore(score)}</div>
        </div>
        <div className="hud-stat lives">
          <div className="l">Vidas</div>
          <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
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
