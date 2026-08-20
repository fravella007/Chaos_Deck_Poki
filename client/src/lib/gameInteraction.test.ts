import { describe, expect, it } from "vitest";
import { DRAW_STEP_DELAY_MS, getDirectionLabel, isFastActionKey, nextDrawReveal } from "./gameInteraction";

describe("game interaction feedback", () => {
  it("keeps a visible label for both directions", () => {
    expect(getDirectionLabel("clockwise")).toBe("↻ ORARIO");
    expect(getDirectionLabel("counterclockwise")).toBe("↺ ANTIORARIO");
  });

  it("accepts pointerdown-compatible keyboard activation keys", () => {
    expect(isFastActionKey("Enter")).toBe(true);
    expect(isFastActionKey(" ")).toBe(true);
    expect(isFastActionKey("Tab")).toBe(false);
  });

  it("reveals exactly one hidden card per 0.8 second step", () => {
    expect(DRAW_STEP_DELAY_MS).toBe(800);
    expect(nextDrawReveal(0, 4)).toBe(1);
    expect(nextDrawReveal(1, 4)).toBe(2);
    expect(nextDrawReveal(4, 4)).toBe(4);
  });
});
