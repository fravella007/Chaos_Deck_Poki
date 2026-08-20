export function isRoomHost(room: { createdBy: number } | null | undefined, userId: number | null | undefined) {
  return Boolean(room && userId != null && room.createdBy === userId);
}

export function playerHasHostBadge(player: { userId: number }, room: { createdBy: number }) {
  return player.userId === room.createdBy;
}
