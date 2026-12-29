// Online leaderboard (browser side)
import { createClient } from "@/app/lib/supabase/client";
import type { ScoreRow } from "./scores";
import { clearPending, localScores, type SavedScore } from "./storage";

export type UploadResult = "saved" | "offline" | "rejected";

export type Ranking = { rows: ScoreRow[]; offline: boolean };

export const TOP_SIZE = 12;
const TIMEOUT_MS = 5000;
const DUPLICATE_ID = "23505";

// Constraint violations (22xxx, 23xxx) and RLS or grant errors will never succeed
function isRejection(code: string): boolean {
  return code.startsWith("22") || code.startsWith("23") || code === "42501";
}

async function insertScore(entry: SavedScore & { id: string }): Promise<UploadResult> {
  try {
    const { error } = await createClient()
      .from("scores")
      .insert({ id: entry.id, game_id: entry.game, name: entry.name, score: entry.score })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

    // A duplicated id means a previous attempt already got through
    if (!error || error.code === DUPLICATE_ID) return "saved";
    return isRejection(error.code) ? "rejected" : "offline";
  } catch {
    return "offline";
  }
}

function toRow(entry: { name: string; score: number }, date: string | number, index: number): ScoreRow {
  return {
    rank: index + 1,
    name: entry.name,
    score: entry.score,
    date: new Date(date).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }),
  };
}

// Without connection, only playable games show the scores saved in this browser
function localRanking(gameId: string, playable: boolean): Ranking {
  const entries = playable ? localScores(gameId).slice(0, TOP_SIZE) : [];
  return { rows: entries.map((entry, i) => toRow(entry, entry.at, i)), offline: true };
}

export async function fetchTop(gameId: string, playable: boolean): Promise<Ranking> {
  try {
    const { data, error } = await createClient()
      .from("scores")
      .select("name, score, created_at")
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(TOP_SIZE)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS));

    if (error) return localRanking(gameId, playable);
    return { rows: data.map((row, i) => toRow(row, row.created_at, i)), offline: false };
  } catch {
    return localRanking(gameId, playable);
  }
}

function localOwnBest(gameId: string, playable: boolean, name: string): ScoreRow | null {
  const entries = playable ? localScores(gameId) : [];
  const index = entries.findIndex((entry) => entry.name === name);
  return index < 0 ? null : toRow(entries[index], entries[index].at, index);
}

// Best score of a name and its position, which may be below the top
export async function fetchOwnBest(gameId: string, playable: boolean, name: string): Promise<ScoreRow | null> {
  try {
    const supabase = createClient();
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    const best = await supabase
      .from("scores")
      .select("name, score, created_at")
      .eq("game_id", gameId)
      .eq("name", name)
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1)
      .abortSignal(signal);
    if (best.error) return localOwnBest(gameId, playable, name);

    const [row] = best.data;
    if (!row) return null;

    // Entries ranked before this one: higher score, or same score but older
    const ahead = await supabase
      .from("scores")
      .select("*", { count: "exact", head: true })
      .eq("game_id", gameId)
      .or(`score.gt.${row.score},and(score.eq.${row.score},created_at.lt."${row.created_at}")`)
      .abortSignal(signal);
    if (ahead.error) return localOwnBest(gameId, playable, name);

    return toRow(row, row.created_at, ahead.count ?? 0);
  } catch {
    return localOwnBest(gameId, playable, name);
  }
}

export async function uploadScore(entry: SavedScore & { id: string }): Promise<UploadResult> {
  const result = await insertScore(entry);
  if (result !== "offline") clearPending(entry.id);
  return result;
}
