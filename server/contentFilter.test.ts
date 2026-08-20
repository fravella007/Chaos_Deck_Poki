import { describe, expect, it } from "vitest";
import { censorProfanity, containsProfanity, sanitizeLobbyMessage } from "./contentFilter";

describe("multilingual lobby content filter", () => {
  it("censors common profanity across supported languages", () => {
    for (const value of ["cazzo", "fuck", "mierda", "merde", "scheiße", "caralho"]) {
      expect(containsProfanity(value)).toBe(true);
      expect(censorProfanity(value)).not.toBe(value);
    }
  });

  it("handles accents, case and basic obfuscation", () => {
    expect(containsProfanity("SCHEISSЕ")).toBe(true);
    expect(containsProfanity("f.u.c.k")).toBe(true);
    expect(containsProfanity("c4zzo")).toBe(true);
    expect(sanitizeLobbyMessage("Ciao 😀 tutto bene")).toBe("Ciao 😀 tutto bene");
  });

  it("censors the complete message when a composed blasphemy is detected", () => {
    const result = sanitizeLobbyMessage("Ciao dio cane, ci sei? 🎉");
    expect(result).not.toContain("Ciao");
    expect(result).not.toContain("dio");
    expect(result).not.toContain("cane");
    expect(result).not.toContain("🎉");
    expect(result.replace(/█|\s/g, "")).toBe("");
  });

  it("censors safe text and emoji together with the offensive word", () => {
    const result = sanitizeLobbyMessage("Ciao 😀 cazzo, ci sei? 🎉");
    expect(result).not.toContain("Ciao");
    expect(result).not.toContain("😀");
    expect(result).not.toContain("cazzo");
    expect(result).not.toContain("🎉");
  });
});
