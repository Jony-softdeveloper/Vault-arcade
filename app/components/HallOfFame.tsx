"use client";

import Link from "next/link";
import { useState } from "react";
import { GAMES, type Game } from "@/app/data/games";
import { hallScores, type ScoreRow } from "@/app/data/scores";
import { useUser } from "@/app/data/storage";
import { TOP_CLASSES } from "./rankClasses";

// Simulated "your best" values from the prototype, not connected to av_scores yet.
const OWN_BASE_RANK = 8;
const OWN_RANK_SPREAD = 4;
const OWN_REFERENCE_ROW = 5;
const OWN_SCORE_GAP = 2400;
const OWN_DATE = "11/05/2026";

const ROW_DELAY_MS = 50;

const OWN_TEXT_STYLE = { color: "var(--yellow)" };
const OWN_SCORE_STYLE = { ...OWN_TEXT_STYLE, textShadow: "0 0 6px rgba(245,255,0,0.5)" };

export default function HallOfFame() {
  const user = useUser();
  const [game, setGame] = useState(GAMES[0]);

  const rows = hallScores(game.id);
  const [first, second, third] = rows;

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA</p>
      </div>

      <div className="hall-tabs">
        {GAMES.map((g) => (
          <button key={g.id} className={"chip" + (game.id === g.id ? " active" : "")} onClick={() => setGame(g)}>
            {g.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <PodiumSlot place={2} row={second} />
        <PodiumSlot place={1} row={first} />
        <PodiumSlot place={3} row={third} />
      </div>

      <ScoreTable rows={rows}>
        {user && <OwnBestRow game={game} playerName={user.name} rows={rows} />}
      </ScoreTable>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/gallery" className="btn lg">VOLVER A LA BIBLIOTECA</Link>
      </div>
    </div>
  );
}

const PODIUM_CLASSES = { 1: "gold", 2: "silver", 3: "bronze" };

function PodiumSlot({ place, row }: { place: 1 | 2 | 3; row: ScoreRow }) {
  const isChampion = place === 1;

  return (
    <div className={"podium-slot " + PODIUM_CLASSES[place]}>
      {isChampion && (
        <div className="pixel" style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}>CAMPEÓN</div>
      )}
      <div className="rank-num" style={isChampion ? { fontSize: 36, marginTop: 4 } : undefined}>
        {String(place).padStart(2, "0")}
      </div>
      <div className="name">{row.name}</div>
      <div className="score" style={isChampion ? { fontSize: 20 } : undefined}>
        {row.score.toLocaleString("es-ES")}
      </div>
      <div className="date">{row.date}</div>
    </div>
  );
}

function ScoreTable({ rows, children }: { rows: ScoreRow[]; children: React.ReactNode }) {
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
          key={row.name + i}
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

type OwnBestRowProps = { game: Game; playerName: string; rows: ScoreRow[] };

function OwnBestRow({ game, playerName, rows }: OwnBestRowProps) {
  const rank = OWN_BASE_RANK + (game.id.length % OWN_RANK_SPREAD);
  const score = rows[OWN_REFERENCE_ROW].score - OWN_SCORE_GAP;

  return (
    <>
      <div className="tr you-label">▸ TU MEJOR MARCA EN {game.title}</div>
      <div className="tr you" style={{ animationDelay: `${(rows.length + 1) * ROW_DELAY_MS}ms` }}>
        <div className="rk" style={OWN_TEXT_STYLE}>#{String(rank).padStart(2, "0")}</div>
        <div className="pl" style={OWN_TEXT_STYLE}>{playerName}</div>
        <div className="sc" style={OWN_SCORE_STYLE}>{score.toLocaleString("es-ES")}</div>
        <div className="dt">{OWN_DATE}</div>
      </div>
    </>
  );
}
