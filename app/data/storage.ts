import { useSyncExternalStore } from "react";

const USER_KEY = "av_user";
const SCORES_KEY = "av_scores";

export const GUEST_NAME = "INVITADO";

export type User = { name: string }; // uppercase, max 10 characters

export type SavedScore = {
  game: string;
  score: number;
  name: string;
  at: number;
  id?: string; // only for scores that are uploaded
  pending?: boolean; // waiting to be uploaded
};

// localStorage may be unavailable (server, blocked storage) or hold bad JSON.
function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// The "storage" event only fires in other tabs, so keep our own listeners too.
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// useSyncExternalStore needs the same reference while the name is unchanged.
let cachedUser: User | null = null;

function readUser(): User | null {
  const value = readJson(USER_KEY) as Partial<User> | null;
  const name = typeof value?.name === "string" ? value.name : "";
  if (!name) cachedUser = null;
  else if (cachedUser?.name !== name) cachedUser = { name };
  return cachedUser;
}

export function signIn(name: string) {
  const user: User = { name: (name || "PLAYER1").toUpperCase().slice(0, 10) };
  writeJson(USER_KEY, user);
  emitChange();
}

export function signOut() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // Storage is blocked: there is no session to remove.
  }
  emitChange();
}

function readScores(): SavedScore[] {
  const value = readJson(SCORES_KEY);
  return Array.isArray(value) ? (value as SavedScore[]) : [];
}

export function saveScore(entry: Omit<SavedScore, "at">): boolean {
  return writeJson(SCORES_KEY, [...readScores(), { ...entry, at: Date.now() }]);
}

// Best first; ties go to the oldest one, like the online ranking
export function localScores(gameId: string): SavedScore[] {
  return readScores()
    .filter((entry) => entry.game === gameId)
    .sort((a, b) => b.score - a.score || a.at - b.at);
}

export function pendingScores(): (SavedScore & { id: string })[] {
  return readScores().filter(
    (entry): entry is SavedScore & { id: string } => Boolean(entry.pending && entry.id),
  );
}

// Marks an entry as no longer waiting: it was uploaded or rejected for good.
export function clearPending(id: string) {
  writeJson(
    SCORES_KEY,
    readScores().map((entry) => {
      if (entry.id !== id) return entry;
      const settled = { ...entry };
      delete settled.pending;
      return settled;
    }),
  );
}

const getServerUser = () => null;

// Renders as guest on the server and during hydration, then reads the session.
export function useUser(): User | null {
  return useSyncExternalStore(subscribe, readUser, getServerUser);
}
