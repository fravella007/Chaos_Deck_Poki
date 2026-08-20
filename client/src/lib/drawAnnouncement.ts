import type { GameStateSnapshot } from "@shared/gameTypes";

export function getDrawAnnouncement(
  event: NonNullable<GameStateSnapshot["lastDrawEvent"]>,
  viewerId: number,
  players: GameStateSnapshot["players"],
) {
  const playerIndex = players.findIndex((player) => player.id === event.playerId);
  const playerLabel = event.playerId === viewerId ? "Hai pescato" : `P${playerIndex + 1} pesca`;
  return {
    playerLabel,
    countLabel: event.count > 1 ? `${event.count} carte` : "una carta",
    hidden: true,
  };
}
