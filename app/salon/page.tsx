import { Suspense } from "react";
import HallOfFame from "@/app/components/HallOfFame";
import { fetchGames } from "@/app/data/catalog";

export default function HallPage() {
  return (
    <Suspense fallback={<HallSkeleton />}>
      <Hall />
    </Suspense>
  );
}

function HallSkeleton() {
  return (
    <div className="av-hall">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
      </div>
      <div className="lb-message" role="status">Cargando…</div>
    </div>
  );
}

async function Hall() {
  return <HallOfFame games={await fetchGames()} />;
}
