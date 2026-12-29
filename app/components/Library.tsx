"use client";

import { Suspense, use, useState } from "react";
import { CATEGORIES, type Game } from "@/app/data/games";
import GameCard from "./GameCard";
import { CardSkeletons } from "./GameSkeletons";

type Category = (typeof CATEGORIES)[number];

export default function Library({ gamesPromise }: { gamesPromise: Promise<Game[]> }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("TODOS");

  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>

      <div className="av-filters">
        <div className="av-search">
          <span className="ico">⌕</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar un juego por nombre…"
            aria-label="Buscar un juego por nombre"
          />
        </div>
        <div className="av-chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={"chip" + (category === c ? " active" : "")}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="av-grid">
        <Suspense fallback={<CardSkeletons />}>
          <GameList gamesPromise={gamesPromise} query={query} category={category} />
        </Suspense>
      </div>
    </div>
  );
}

function GameList({ gamesPromise, query, category }: { gamesPromise: Promise<Game[]>; query: string; category: Category }) {
  const filtered = use(gamesPromise).filter(
    (game) =>
      (category === "TODOS" || game.cat === category) &&
      game.title.toLowerCase().includes(query.toLowerCase()),
  );

  if (filtered.length === 0) {
    return (
      <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: 80, color: "var(--ink-faint)" }}>
        <div className="pixel" style={{ fontSize: 14, color: "var(--magenta)", marginBottom: 12 }}>
          NO HAY RESULTADOS
        </div>
        <div>Intenta otra búsqueda o categoría.</div>
      </div>
    );
  }

  return filtered.map((game) => <GameCard key={game.id} game={game} />);
}
