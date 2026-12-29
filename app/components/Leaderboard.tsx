"use client";

import { useEffect, useState } from "react";
import { fetchTop, type Ranking } from "@/app/data/leaderboard";
import { TOP_CLASSES } from "./rankClasses";

// The effect runs again when a cached route is shown again (cacheComponents),
// so the ranking never stays stale.
export default function Leaderboard({ gameId, playable }: { gameId: string; playable: boolean }) {
  const [ranking, setRanking] = useState<Ranking | null>(null);

  useEffect(() => {
    let active = true;
    fetchTop(gameId, playable).then((result) => {
      if (active) setRanking(result);
    });
    return () => {
      active = false;
    };
  }, [gameId, playable]);

  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {ranking?.offline && (
        <div className="lb-offline" role="status">Sin conexión</div>
      )}
      {!ranking && <div className="lb-message" role="status">Cargando…</div>}
      {ranking?.rows.length === 0 && <div className="lb-message">Sin puntuaciones aún</div>}
      {ranking?.rows.map((row, i) => (
        <div key={row.rank} className={"lb-row" + (TOP_CLASSES[i] ?? "")}>
          <div className="rk">#{String(row.rank).padStart(2, "0")}</div>
          <div className="pl">
            {row.name}
            <div style={{ fontSize: 10, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>{row.date}</div>
          </div>
          <div className="sc">{row.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </div>
  );
}
