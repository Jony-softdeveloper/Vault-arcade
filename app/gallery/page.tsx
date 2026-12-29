import Library from "@/app/components/Library";
import { fetchGames } from "@/app/data/catalog";

export default function GalleryPage() {
  // Not awaited: Library resolves it inside <Suspense>, so filters render at once
  return <Library gamesPromise={fetchGames()} />;
}
