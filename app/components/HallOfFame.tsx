"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Game } from "@/app/data/games";
import { fetchOwnBest, fetchTop, type Ranking } from "@/app/data/leaderboard";
import type { ScoreRow } from "@/app/data/scores";
import { useUser } from "@/app/data/storage";
import { TOP_CLASSES } from "./rankClasses";

const ROW_DELAY_MS = 50;

const OWN_TEXT_STYLE = { color: "var(--yellow)" };
const OWN_SCORE_STYLE = { ...OWN_TEXT_STYLE, textShadow: "0 0 6px rgba(245,255,0,0.5)" };

export default function HallOfFame({ games }: { games: Game[] }) {
  const user = useUser();
  const [gameId, setGameId] = useState(games[0]?.id);
  const game = games.find((g) => g.id === gameId) ?? games[0];

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
      </div>

      <div className="hall-tabs">
        {games.map((g) => (
          <button key={g.id} className={"chip" + (game?.id === g.id ? " active" : "")} onClick={() => setGameId(g.id)}>
            {g.title}
          </button>
        ))}
      </div>

      {game && <HallRanking key={game.id} game={game} playerName={user?.name} />}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/gallery" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
      </div>
    </div>
  );
}

// The effects run again when the cached route is shown again (cacheComponents)
function HallRanking({ game, playerName }: { game: Game; playerName?: string }) {
  const [ranking, setRanking] = useState<Ranking | null>(null);
  const [own, setOwn] = useState<ScoreRow | null>(null);
  const playable = game.playable ?? false;

  useEffect(() => {
    let active = true;
    fetchTop(game.id, playable).then((result) => {
      if (active) setRanking(result);
    });
    return () => {
      active = false;
    };
  }, [game.id, playable]);

  useEffect(() => {
    if (!playerName) return;
    let active = true;
    fetchOwnBest(game.id, playable, playerName).then((result) => {
      if (active) setOwn(result);
    });
    return () => {
      active = false;
    };
  }, [game.id, playable, playerName]);

  const rows = ranking?.rows ?? [];
  const [first, second, third] = rows;

  return (
    <>
      {ranking?.offline && (
        <div className="lb-offline hall-offline" role="status">Sin conexión</div>
      )}

      <div className="podium">
        <PodiumSlot place={2} row={second} />
        <PodiumSlot place={1} row={first} />
        <PodiumSlot place={3} row={third} />
      </div>

      <ScoreTable rows={rows}>
        {!ranking && <div className="lb-message" role="status">Cargando…</div>}
        {ranking?.rows.length === 0 && <div className="lb-message">Sin puntuaciones aún</div>}
        {/* The name check hides a row left over from a previous session */}
        {own && own.name === playerName && <OwnBestRow game={game} row={own} delay={rows.length + 1} />}
      </ScoreTable>
    </>
  );
}

const PODIUM_CLASSES = { 1: "gold", 2: "silver", 3: "bronze" };
const EMPTY_SLOT = "---";

function PodiumSlot({ place, row }: { place: 1 | 2 | 3; row?: ScoreRow }) {
  const isChampion = place === 1;

  return (
    <div className={"podium-slot " + PODIUM_CLASSES[place]}>
      {isChampion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={isChampion ? { fontSize: 36, marginTop: 4 } : undefined}>
        {String(place).padStart(2, "0")}
      </div>
      <div className="name">{row?.name ?? EMPTY_SLOT}</div>
      <div className="score" style={isChampion ? { fontSize: 20 } : undefined}>
        {row?.score.toLocaleString("es-ES") ?? EMPTY_SLOT}
      </div>
      <div className="date">{row?.date ?? EMPTY_SLOT}</div>
    </div>
  );
}

function ScoreTable({ rows, children }: { rows: ScoreRow[]; children: ReactNode }) {
  return (
    <div className="hall-table">
      <div className="th">
        <div>RANGO</div>
        <div>JUGADOR</div>
        <div>PUNTUACIÓN</div>
        <div>FECHA</div>
      </div>
      {rows.map((row, i) => (
        <div
          key={row.rank}
          className={"tr" + (TOP_CLASSES[i] ?? "")}
          style={{ animationDelay: `${i * ROW_DELAY_MS}ms` }}
        >
          <div className="rk">#{String(row.rank).padStart(2, "0")}</div>
          <div className="pl">{row.name}</div>
          <div className="sc">{row.score.toLocaleString("es-ES")}</div>
          <div className="dt">{row.date}</div>
        </div>
      ))}
      {children}
    </div>
  );
}

function OwnBestRow({ game, row, delay }: { game: Game; row: ScoreRow; delay: number }) {
  return (
    <>
      <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
      <div className="tr you" style={{ animationDelay: `${delay * ROW_DELAY_MS}ms` }}>
        <div className="rk" style={OWN_TEXT_STYLE}>#{String(row.rank).padStart(2, "0")}</div>
        <div className="pl" style={OWN_TEXT_STYLE}>{row.name}</div>
        <div className="sc" style={OWN_SCORE_STYLE}>{row.score.toLocaleString("es-ES")}</div>
        <div className="dt">{row.date}</div>
      </div>
    </>
  );
}
