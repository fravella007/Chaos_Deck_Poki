import { describe, expect, it } from "vitest";
import { getSeatCoordinates, getSeatIconCoordinates } from "./tableLayout";

describe("table layout", () => {
  it("anchors draw flights to the player icon below the seat label", () => {
    expect(getSeatIconCoordinates(0, 4)).toEqual({ left: "50%", top: "calc(13% + 4%)" });
  });

  it("keeps seats distributed around the table center", () => {
    const top = getSeatCoordinates(0, 4);
    const right = getSeatCoordinates(1, 4);
    expect(top).toEqual({ left: "50%", top: "13%" });
    expect(right.left).toBe("92%");
    expect(right.top).toBe("50%");
  });

  it("keeps the standard vertical radius on portrait phone layouts", () => {
    const top = getSeatCoordinates(0, 4);
    const bottom = getSeatCoordinates(2, 4);
    expect(top).toEqual({ left: "50%", top: "13%" });
    expect(bottom).toEqual({ left: "50%", top: "87%" });
  });
});
