import { describe, expect, it } from "vitest";
import { getCardSoundProfile } from "./audio";

describe("card effect sounds", () => {
  it("uses a distinct rising profile for Ability activation", () => {
    const ability = getCardSoundProfile("ability");
    const discard = getCardSoundProfile("discard");
    expect(ability.type).toBe("square");
    expect(ability.end).toBeGreaterThan(ability.start);
    expect(ability.release).toBeGreaterThan(discard.release);
  });

  it("keeps normal card and discard profiles separate", () => {
    expect(getCardSoundProfile("select").type).toBe("sine");
    expect(getCardSoundProfile("discard").type).toBe("triangle");
  });
});
