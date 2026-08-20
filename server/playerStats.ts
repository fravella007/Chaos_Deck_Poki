export type PlayerStatsSnapshot = {
  gamesPlayed: number;
  wins: number;
  losses: number;
};

export function nextPlayerStats(current: PlayerStatsSnapshot, won: boolean): PlayerStatsSnapshot {
  return {
    gamesPlayed: current.gamesPlayed + 1,
    wins: current.wins + (won ? 1 : 0),
    losses: current.losses + (won ? 0 : 1),
  };
}
