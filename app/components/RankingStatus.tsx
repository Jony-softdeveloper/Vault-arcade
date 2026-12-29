import type { Ranking } from "@/app/data/leaderboard";

export function OfflineNotice({ ranking, className = "" }: { ranking: Ranking | null; className?: string }) {
  if (!ranking?.offline) return null;
  return (
    <div className={`lb-offline ${className}`} role="status">Sin conexión</div>
  );
}

// Loading and empty states; renders nothing when there are rows
export function RankingMessage({ ranking }: { ranking: Ranking | null }) {
  if (!ranking) return <div className="lb-message" role="status">Cargando…</div>;
  if (ranking.rows.length === 0) return <div className="lb-message">Sin puntuaciones aún</div>;
  return null;
}
