// Online leaderboard (browser side)
import { createClient } from "@/app/lib/supabase/client";
import { QUERY_TIMEOUT_MS } from "@/app/lib/supabase/timeout";
import {
  clearPending,
  discardScore,
  localScores,
  saveScore,
  type NewScore,
  type UploadableScore,
} from "./storage";

export type UploadResult = "saved" | "offline" | "rejected";
export type SubmitResult = UploadResult | "failed";

export type ScoreRow = {
  rank: number;
  name: string;
  score: number;
  date: string; // dd/mm/yyyy
};

export type Ranking = { rows: ScoreRow[]; offline: boolean };

const TOP_SIZE = 12;
const DUPLICATE_ID = "23505";

// Constraint violations (22xxx, 23xxx) and RLS or grant errors will never succeed
function isRejection(code: string): boolean {
  return code.startsWith("22") || code.startsWith("23") || code === "42501";
}

async function insertScore(entry: UploadableScore): Promise<UploadResult> {
  try {
    const { error } = await createClient()
      .from("scores")
      .insert({ id: entry.id, game_id: entry.game, name: entry.name, score: entry.score })
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS));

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
      .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS));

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

// Throws when the query fails
async function queryBest(gameId: string, name: string, signal: AbortSignal) {
  const { data } = await createClient()
    .from("scores")
    .select("name, score, created_at")
    .eq("game_id", gameId)
    .eq("name", name)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .abortSignal(signal)
    .throwOnError();
  return data?.[0];
}

// Entries ranked before one: higher score, or same score but older. Throws on failure.
async function countAhead(gameId: string, entry: { score: number; created_at: string }, signal: AbortSignal) {
  const { count } = await createClient()
    .from("scores")
    .select("*", { count: "exact", head: true })
    .eq("game_id", gameId)
    .or(`score.gt.${entry.score},and(score.eq.${entry.score},created_at.lt."${entry.created_at}")`)
    .abortSignal(signal)
    .throwOnError();
  return count ?? 0;
}

// Best score of a name and its position, which may be below the top
export async function fetchOwnBest(gameId: string, playable: boolean, name: string): Promise<ScoreRow | null> {
  try {
    const signal = AbortSignal.timeout(QUERY_TIMEOUT_MS);
    const best = await queryBest(gameId, name, signal);
    if (!best) return null;
    return toRow(best, best.created_at, await countAhead(gameId, best, signal));
  } catch {
    return localOwnBest(gameId, playable, name);
  }
}

export async function uploadScore(entry: UploadableScore): Promise<UploadResult> {
  const result = await insertScore(entry);
  if (result === "saved") clearPending(entry.id);
  if (result === "rejected") discardScore(entry.id);
  return result;
}

// Saves a finished run. Games without a real implementation stay in this browser.
export async function submitScore(score: NewScore, playable: boolean): Promise<SubmitResult> {
  if (!playable) return saveScore(score) ? "saved" : "failed";

  const entry = { ...score, id: crypto.randomUUID() };
  const stored = saveScore({ ...entry, pending: true });
  const result = await uploadScore(entry);
  return result === "offline" && !stored ? "failed" : result;
}
