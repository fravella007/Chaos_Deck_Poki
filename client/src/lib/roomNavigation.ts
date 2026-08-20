export type RoomNavigation = { path: string } | null;

export function getRoomNavigation(
  game: { id?: number | null; status?: string | null } | null | undefined,
  roomStatus: string | null | undefined,
  playerPresent: boolean,
  roomCode?: string | null,
): RoomNavigation {
  if (game?.status === "in_progress" && game.id && playerPresent) {
    const query = roomCode ? `?room=${encodeURIComponent(roomCode)}` : "";
    return { path: `/game/${game.id}${query}` };
  }
  return null;
}
