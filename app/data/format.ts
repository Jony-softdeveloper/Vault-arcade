export function formatScore(score: number): string {
  return score.toLocaleString("es-ES");
}

export function formatRank(rank: number): string {
  return `#${String(rank).padStart(2, "0")}`;
}
