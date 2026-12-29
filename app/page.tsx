import { fetchGames } from "@/app/data/catalog";
import Home from "./components/Home";

export default function HomePage() {
  // Not awaited: Home resolves it inside <Suspense>, so the rest renders at once
  return <Home gamesPromise={fetchGames()} />;
}
