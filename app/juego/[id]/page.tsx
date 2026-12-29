import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Leaderboard from "@/app/components/Leaderboard";
import { fetchGame } from "@/app/data/catalog";
import { formatScore } from "@/app/data/format";
import { GAMES } from "@/app/data/games";

export function generateStaticParams() {
  return GAMES.map((game) => ({ id: game.id }));
}

// With partialPrefetching, params must be read inside Suspense so every
// game link can share the same prefetched shell.
export default function GamePage({ params }: PageProps<"/juego/[id]">) {
  return (
    <Suspense fallback={<GameDetailSkeleton />}>
      <GameDetail params={params} />
    </Suspense>
  );
}

function GameDetailSkeleton() {
  return (
    <div className="av-detail">
      <div>
        <div className="detail-cover" />
      </div>
      <aside>
        <div className="leaderboard">
          <h3>MEJORES PUNTUACIONES</h3>
        </div>
      </aside>
    </div>
  );
}

async function GameDetail({ params }: Pick<PageProps<"/juego/[id]">, "params">) {
  const { id } = await params;
  const game = await fetchGame(id);
  if (!game) notFound();

  return (
    <div className="av-detail fade-in">
      <div>
        <div className="detail-cover">
          <div className={"cover-bg " + game.cover} />
        </div>
        <div style={{ marginTop: 20 }} className="detail-info">
          <div className="detail-tags">
            <span>{game.cat}</span>
            <span>1 JUGADOR</span>
            <span>{game.keyboardOnly ? "TECLADO" : "TECLADO / TÁCTIL"}</span>
            <span>RETRO 1985</span>
          </div>
          <h2 className="neon-cyan">{game.title}</h2>
          <p>{game.long}</p>
          <div className="stat-strip">
            <div>
              <div className="l">Partidas</div>
              <div className="v">{game.plays}</div>
            </div>
            <div>
              <div className="l">Mejor global</div>
              <div className="v" style={{ color: "var(--magenta)", textShadow: "0 0 6px rgba(255,0,110,0.5)" }}>
                {formatScore(game.best)}
              </div>
            </div>
            <div>
              <div className="l">Dificultad</div>
              <div className="v" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                ★ ★ ★ ☆ ☆
              </div>
            </div>
          </div>
          <div className="detail-actions">
            <Link href={`/juego/${game.id}/jugar`} className="btn xl pulse">▶  JUGAR AHORA</Link>
            <Link href="/gallery" className="btn ghost lg">VOLVER AL VAULT</Link>
          </div>
        </div>
      </div>

      <aside>
        <Leaderboard key={game.id} gameId={game.id} playable={game.playable ?? false} />
      </aside>
    </div>
  );
}
