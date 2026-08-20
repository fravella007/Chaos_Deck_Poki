import { describe, expect, it } from "vitest";
import { getPlayerLabel } from "./playerLabel";

describe("getPlayerLabel", () => {
  it("prefers the real nickname shown during the game", () => {
    expect(getPlayerLabel({ id: 8, displayName: "Francesco" }, 1)).toBe("Francesco");
    expect(getPlayerLabel({ id: 8, displayName: null }, 1)).toBe("P2");
  });
});
