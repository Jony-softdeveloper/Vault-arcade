// Online leaderboard (browser side)
import { createClient } from "@/app/lib/supabase/client";
import { clearPending, type SavedScore } from "./storage";

export type UploadResult = "saved" | "offline" | "rejected";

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

export async function uploadScore(entry: SavedScore & { id: string }): Promise<UploadResult> {
  const result = await insertScore(entry);
  if (result !== "offline") clearPending(entry.id);
  return result;
}
