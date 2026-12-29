"use client";

import { formatRank, formatScore } from "@/app/data/format";
import { TOP_CLASSES } from "./rankClasses";
import { OfflineNotice, RankingMessage } from "./RankingStatus";
import { useRanking } from "./useRanking";

export default function Leaderboard({ gameId, playable }: { gameId: string; playable: boolean }) {
  const ranking = useRanking(gameId, playable);

  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      <OfflineNotice ranking={ranking} />
      <RankingMessage ranking={ranking} />
      {ranking?.rows.map((row, i) => (
        <div key={row.rank} className={"lb-row" + (TOP_CLASSES[i] ?? "")}>
          <div className="rk">{formatRank(row.rank)}</div>
          <div className="pl">
            {row.name}
            <div style={{ fontSize: 10, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>{row.date}</div>
          </div>
          <div className="sc">{formatScore(row.score)}</div>
        </div>
      ))}
    </div>
  );
}
