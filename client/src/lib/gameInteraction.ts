import type { GameDirection } from "@shared/gameTypes";

export function getDirectionLabel(direction: GameDirection) {
  return direction === "clockwise" ? "↻ ORARIO" : "↺ ANTIORARIO";
}

export function isFastActionKey(key: string) {
  return key === "Enter" || key === " ";
}

export function nextDrawReveal(revealed: number, total: number) {
  return Math.min(total, revealed + 1);
}

export const DRAW_STEP_DELAY_MS = 800;
