"use client";

import { useEffect, useState } from "react";
import { fetchOwnBest, fetchTop, type Ranking, type ScoreRow } from "@/app/data/leaderboard";

// The effects run again when a cached route is shown again (cacheComponents),
// so the results never stay stale.

// Null while loading
export function useRanking(gameId: string, playable: boolean): Ranking | null {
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

  return ranking;
}

export function useOwnBest(gameId: string, playable: boolean, name?: string): ScoreRow | null {
  const [ownBest, setOwnBest] = useState<ScoreRow | null>(null);

  useEffect(() => {
    if (!name) return;
    let active = true;
    fetchOwnBest(gameId, playable, name).then((result) => {
      if (active) setOwnBest(result);
    });
    return () => {
      active = false;
    };
  }, [gameId, playable, name]);

  // The name check hides a row left over from a previous session
  return ownBest?.name === name ? ownBest : null;
}
