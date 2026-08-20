import { describe, expect, it } from "vitest";
import { getPublicRoomJoinMode, getPublicRoomPath } from "./publicRoomEntry";

describe("public room entry", () => {
  it("normalizes the selected room into a direct lobby path", () => {
    expect(getPublicRoomPath(" ab12cd ")).toBe("/room/AB12CD");
  });

  it("joins directly when the user already has a session", () => {
    expect(getPublicRoomJoinMode(true, false)).toBe("authenticated");
    expect(getPublicRoomJoinMode(true, true)).toBe("authenticated");
  });

  it("uses first-party guest login for CrazyGames users without a session", () => {
    expect(getPublicRoomJoinMode(false, true)).toBe("guest-login");
  });

  it("opens account login outside CrazyGames when needed", () => {
    expect(getPublicRoomJoinMode(false, false)).toBe("account-login");
  });
});
