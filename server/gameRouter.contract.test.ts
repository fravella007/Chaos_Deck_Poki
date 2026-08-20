import { describe, expect, it } from "vitest";
import { gameRouter } from "./gameRouter";

describe("CHAOS DECK multiplayer contract", () => {
  it("exposes the server-authoritative lobby and game procedures", () => {
    const procedures = gameRouter._def.procedures as Record<string, unknown>;
    for (const procedure of [
      "createRoom",
      "joinRoom",
      "startGame",
      "getGameState",
      "getPlayerHand",
      "drawCard",
      "playCard",
      "enterLastStand",
    ]) {
      expect(procedures[procedure], procedure).toBeTruthy();
    }
  });
});
