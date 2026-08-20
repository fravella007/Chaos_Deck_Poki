import { describe, expect, it } from "vitest";
import { getRoomNavigation } from "./roomNavigation";

describe("getRoomNavigation", () => {
  it("redirects only a present player to the game when it is in progress", () => {
    expect(getRoomNavigation({ id: 99, status: "in_progress" }, "playing", true, "AB 12")).toEqual({
      path: "/game/99?room=AB%2012",
    });
  });

  it("keeps an absent player in the room route so they can rejoin", () => {
    expect(getRoomNavigation({ id: 99, status: "not_started" }, "waiting", false)).toBeNull();
    expect(getRoomNavigation({ id: 99, status: "in_progress" }, "playing", false)).toBeNull();
  });

  it("does not navigate an active player in a waiting room", () => {
    expect(getRoomNavigation({ id: 99, status: "not_started" }, "waiting", true)).toBeNull();
  });
});
