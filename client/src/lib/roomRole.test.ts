import { describe, expect, it } from "vitest";
import { isRoomHost, playerHasHostBadge } from "./roomRole";

describe("room host role", () => {
  it("moves host ownership when createdBy changes", () => {
    const room = { createdBy: 2 };
    expect(isRoomHost(room, 1)).toBe(false);
    expect(isRoomHost(room, 2)).toBe(true);
    expect(playerHasHostBadge({ userId: 2 }, room)).toBe(true);
    expect(playerHasHostBadge({ userId: 1 }, room)).toBe(false);
  });

  it("activates the new host after leaveRoom transfers createdBy", () => {
    const leaveRoomResult = { success: true, closed: false, newHostId: 2 };
    const roomAfterHostLeave = { createdBy: leaveRoomResult.newHostId };
    expect(isRoomHost(roomAfterHostLeave, 2)).toBe(true);
    expect(playerHasHostBadge({ userId: 2 }, roomAfterHostLeave)).toBe(true);
    expect(isRoomHost(roomAfterHostLeave, 1)).toBe(false);
  });

  it("does not grant host permissions to absent or anonymous users", () => {
    expect(isRoomHost({ createdBy: 2 }, undefined)).toBe(false);
    expect(isRoomHost(undefined, 2)).toBe(false);
  });
});
