export type ReadyPlayer = { userId?: number; isReady?: boolean | null };

function isHost(player: ReadyPlayer, hostUserId?: number): boolean {
  return hostUserId !== undefined && player.userId === hostUserId;
}

export function countReadyPlayers(players: ReadyPlayer[], hostUserId?: number): number {
  return players.filter(player => !isHost(player, hostUserId) && player.isReady === true).length;
}

export function areAllPlayersReady(players: ReadyPlayer[], hostUserId?: number, minimumPlayers = 2): boolean {
  const nonHostPlayers = players.filter(player => !isHost(player, hostUserId));
  return players.length >= minimumPlayers && nonHostPlayers.length > 0 && countReadyPlayers(players, hostUserId) === nonHostPlayers.length;
}
