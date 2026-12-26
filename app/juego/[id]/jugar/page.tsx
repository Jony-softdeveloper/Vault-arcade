import { notFound } from "next/navigation";
import { Suspense } from "react";
import GamePlayer from "@/app/components/GamePlayer";
import { GAMES, getGame } from "@/app/data/games";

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
  const game = getGame(id);
  if (!game) notFound();

  return <GamePlayer key={game.id} game={game} />;
}
