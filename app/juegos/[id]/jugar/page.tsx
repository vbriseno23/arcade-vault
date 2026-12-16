import { notFound } from "next/navigation";
import GamePlayer from "@/components/GamePlayer";
import { GAMES, getGame } from "@/lib/games";

// Igual que el Detalle: toda la página depende del id y notFound() debe
// devolver un 404 real, así que se excluye de la validación de navegación instantánea.
export const instant = false;

export function generateStaticParams() {
  return GAMES.map((game) => ({ id: game.id }));
}

export default async function GamePlayerPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
