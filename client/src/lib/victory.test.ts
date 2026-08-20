import { describe, expect, it } from "vitest";
import { getMenuPath, getRoomReturnPath, getVictorySummary } from "./victory";

describe("victory flow", () => {
  it("uses the winner nickname in the victory screen", () => {
    const result = getVictorySummary({ winner: 8, players: [{ id: 8, displayName: "Francesco" }] }, 7);
    expect(result).toEqual({ winnerName: "Francesco", isViewerWinner: false });
  });

  it("returns to the same room when a room code is available", () => {
    expect(getRoomReturnPath("ABC123")).toBe("/room/ABC123");
    expect(getRoomReturnPath("")).toBe("/");
  });

  it("provides a separate central menu path", () => {
    expect(getMenuPath()).toBe("/");
  });
});
