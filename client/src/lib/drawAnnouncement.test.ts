import { describe, expect, it } from "vitest";
import { getDrawAnnouncement } from "./drawAnnouncement";

const players = [
  { id: 7, userId: 1, position: 0, handCount: 3, isKnockedOut: false, core: 3, lastStand: false, connected: true, score: 0 },
  { id: 8, userId: 2, position: 1, handCount: 4, isKnockedOut: false, core: 3, lastStand: false, connected: true, score: 0 },
];

describe("getDrawAnnouncement", () => {
  it("announces the draw count without exposing any card value", () => {
    const result = getDrawAnnouncement({ playerId: 8, count: 4, at: 123 }, 7, players);
    expect(result).toEqual({ playerLabel: "P2 pesca", countLabel: "4 carte", hidden: true });
    expect(JSON.stringify(result)).not.toContain("secret-card");
  });
});
