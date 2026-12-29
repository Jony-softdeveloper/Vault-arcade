"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { formatRank, formatScore } from "@/app/data/format";
import type { Game } from "@/app/data/games";
import type { ScoreRow } from "@/app/data/leaderboard";
import { useUser } from "@/app/data/storage";
import { TOP_CLASSES } from "./rankClasses";
import { OfflineNotice, RankingMessage } from "./RankingStatus";
import { useOwnBest, useRanking } from "./useRanking";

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
        {games.map((option) => (
          <button
            key={option.id}
            className={"chip" + (game?.id === option.id ? " active" : "")}
            onClick={() => setGameId(option.id)}
          >
            {option.title}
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

function HallRanking({ game, playerName }: { game: Game; playerName?: string }) {
  const playable = game.playable ?? false;
  const ranking = useRanking(game.id, playable);
  const ownBest = useOwnBest(game.id, playable, playerName);

  const rows = ranking?.rows ?? [];
  const [first, second, third] = rows;

  return (
    <>
      <OfflineNotice ranking={ranking} className="hall-offline" />

      <div className="podium">
        <PodiumSlot place={2} row={second} />
        <PodiumSlot place={1} row={first} />
        <PodiumSlot place={3} row={third} />
      </div>

      <ScoreTable rows={rows}>
        <RankingMessage ranking={ranking} />
        {ownBest && <OwnBestRow game={game} row={ownBest} delay={rows.length + 1} />}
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
        {row ? formatScore(row.score) : EMPTY_SLOT}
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
          <div className="rk">{formatRank(row.rank)}</div>
          <div className="pl">{row.name}</div>
          <div className="sc">{formatScore(row.score)}</div>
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
        <div className="rk" style={OWN_TEXT_STYLE}>{formatRank(row.rank)}</div>
        <div className="pl" style={OWN_TEXT_STYLE}>{row.name}</div>
        <div className="sc" style={OWN_SCORE_STYLE}>{formatScore(row.score)}</div>
        <div className="dt">{row.date}</div>
      </div>
    </>
  );
}
