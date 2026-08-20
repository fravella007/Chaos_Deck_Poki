import type { GameStateSnapshot } from "@shared/gameTypes";

export function getVictorySummary(state: Pick<GameStateSnapshot, "winner" | "players">, viewerId?: number) {
  const winner = state.winner == null ? undefined : state.players.find(player => player.id === state.winner);
  return {
    winnerName: winner?.displayName || "Giocatore vincitore",
    isViewerWinner: winner?.id === viewerId,
  };
}

export function getRoomReturnPath(roomCode: string) {
  return roomCode ? `/room/${encodeURIComponent(roomCode)}` : "/";
}

export function getMenuPath() {
  return "/";
}
