import { notFound } from "next/navigation";
import { Suspense } from "react";
import AsteroidsPlayer from "@/app/components/AsteroidsPlayer";
import GamePlayer from "@/app/components/GamePlayer";
import { fetchGame } from "@/app/data/catalog";
import { GAMES } from "@/app/data/games";

export function generateStaticParams() {
  return GAMES.map((game) => ({ id: game.id }));
}

// params is read inside Suspense (partialPrefetching), see the detail page.
export default function PlayPage({ params }: PageProps<"/juego/[id]/jugar">) {
  return (
    <Suspense fallback={<div className="av-player" />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: Pick<PageProps<"/juego/[id]/jugar">, "params">) {
  const { id } = await params;
  const game = await fetchGame(id);
  if (!game) notFound();

  if (game.id === "asteroides") return <AsteroidsPlayer key={game.id} game={game} />;

  return <GamePlayer key={game.id} game={game} />;
}
