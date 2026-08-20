import { describe, expect, it } from "vitest";
import { areAllPlayersReady, countReadyPlayers } from "./roomReady";

describe("lobby ready state", () => {
  it("counts only explicitly ready players", () => {
    expect(countReadyPlayers([{ isReady: true }, { isReady: false }, {}, { isReady: true }])).toBe(2);
  });

  it("requires at least two players and every player ready", () => {
    expect(areAllPlayersReady([{ isReady: true }])).toBe(false);
    expect(areAllPlayersReady([{ isReady: true }, { isReady: false }])).toBe(false);
    expect(areAllPlayersReady([{ isReady: true }, { isReady: true }])).toBe(true);
  });
});
