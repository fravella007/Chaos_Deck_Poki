import { describe, expect, it } from "vitest";
import { generateRecoveryToken, hashPassword, hashRecoveryToken, verifyPassword } from "./password";
import { nextPlayerStats } from "./playerStats";

describe("account authentication", () => {
  it("hashes passwords with a unique salt and verifies only the original password", async () => {
    const first = await hashPassword("Password!123");
    const second = await hashPassword("Password!123");
    expect(first).not.toBe(second);
    expect(await verifyPassword("Password!123", first)).toBe(true);
    expect(await verifyPassword("wrong-password", first)).toBe(false);
  });

  it("rejects malformed password encodings", async () => {
    expect(await verifyPassword("Password!123", "not-a-password-hash")).toBe(false);
  });

  it("generates recoverable one-time tokens without storing them in plaintext", () => {
    const token = generateRecoveryToken();
    expect(token.length).toBeGreaterThanOrEqual(20);
    expect(hashRecoveryToken(token)).not.toBe(token);
    expect(hashRecoveryToken(token)).toBe(hashRecoveryToken(token));
  });
});

describe("player statistics", () => {
  it("increments games and wins for a winner", () => {
    expect(nextPlayerStats({ gamesPlayed: 2, wins: 1, losses: 1 }, true)).toEqual({ gamesPlayed: 3, wins: 2, losses: 1 });
  });

  it("increments games and losses for a non-winner", () => {
    expect(nextPlayerStats({ gamesPlayed: 2, wins: 1, losses: 1 }, false)).toEqual({ gamesPlayed: 3, wins: 1, losses: 2 });
  });
});
