import { describe, expect, it } from "vitest";
import { hasBlockedNicknameTerm } from "./profanity";

describe("nickname profanity filter", () => {
  it("blocks explicit terms while allowing normal nicknames", () => {
    expect(hasBlockedNicknameTerm("Pilot_2048")).toBe(false);
    expect(hasBlockedNicknameTerm("badword" )).toBe(false);
    expect(hasBlockedNicknameTerm("f.u.c.k")).toBe(true);
  });
});
