// Single access point to the game catalog (server only)
import { cookies } from "next/headers";
import type { Database } from "@/app/lib/supabase/database.types";
import { createClient } from "@/app/lib/supabase/server";
import { QUERY_TIMEOUT_MS } from "@/app/lib/supabase/timeout";
import { GAMES, getGame, type Game } from "./games";

type Tables = Database["public"]["Tables"];
type StatsRow = Database["public"]["Views"]["game_stats"]["Row"];

function formatPlays(plays: number): string {
  return plays < 1000 ? String(plays) : `${(plays / 1000).toFixed(1)}K`;
}

function toGame(row: Tables["games"]["Row"], stats?: StatsRow): Game {
  return {
    id: row.id,
    title: row.title,
    short: row.short,
    long: row.long,
    // Values are enforced by check constraints in the database
    cat: row.cat as Game["cat"],
    color: row.color as Game["color"],
    cover: row.cover,
    keyboardOnly: row.keyboard_only,
    playable: row.playable,
    best: stats?.best ?? 0,
    plays: formatPlays(stats?.plays ?? 0),
  };
}

// Returns null when Supabase can't be reached (an empty result is not a failure)
async function queryGames(id?: string): Promise<Game[] | null> {
  // Outside the try block: Next.js must handle its own prerender interruption
  await cookies();

  try {
    const supabase = await createClient();
    const signal = AbortSignal.timeout(QUERY_TIMEOUT_MS);

    let games = supabase.from("games").select("*").order("sort_order");
    let stats = supabase.from("game_stats").select("*");
    if (id) {
      games = games.eq("id", id);
      stats = stats.eq("game_id", id);
    }

    const [gamesResult, statsResult] = await Promise.all([
      games.abortSignal(signal),
      stats.abortSignal(signal),
    ]);
    if (gamesResult.error || statsResult.error) return null;

    const statsById = new Map(
      statsResult.data.map((row) => [row.game_id, row]),
    );
    return gamesResult.data.map((row) => toGame(row, statsById.get(row.id)));
  } catch {
    return null;
  }
}

export async function fetchGames(): Promise<Game[]> {
  return (await queryGames()) ?? GAMES;
}

export async function fetchGame(id: string): Promise<Game | undefined> {
  const games = await queryGames(id);
  return games ? games[0] : getGame(id);
}
