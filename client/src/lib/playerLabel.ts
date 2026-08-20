import type { PlayerState } from "@shared/gameTypes";

export function getPlayerLabel(player: Pick<PlayerState, "displayName" | "id">, fallbackIndex: number): string {
  return player.displayName || `P${fallbackIndex + 1}`;
}
