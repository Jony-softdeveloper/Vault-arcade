"use client";

import { useEffect } from "react";
import { uploadScore } from "@/app/data/leaderboard";
import { pendingScores } from "@/app/data/storage";

let running = false;

async function syncPending() {
  if (running) return;
  running = true;
  try {
    for (const entry of pendingScores()) {
      // Still offline: the rest would fail too, wait for the next retry
      if ((await uploadScore(entry)) === "offline") break;
    }
  } finally {
    running = false;
  }
}

// Uploads the pending scores on app load and when the connection comes back
export default function ScoreSync() {
  useEffect(() => {
    syncPending();
    window.addEventListener("online", syncPending);
    return () => window.removeEventListener("online", syncPending);
  }, []);

  return null;
}
