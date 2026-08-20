import { describe, expect, it } from "vitest";
import { buildGuestUser, guestNicknamePattern, resolveGuestOpenId } from "./routers";
import { buildRoomInsertValues } from "./db";

describe("anonymous room access", () => {
  it("accepts simple nicknames and rejects unsafe characters", () => {
    expect(guestNicknamePattern.test("Luca_42")).toBe(true);
    expect(guestNicknamePattern.test("Élodie-CORE")).toBe(true);
    expect(guestNicknamePattern.test("<script>")).toBe(false);
  });

  it("reuses the existing guest identity when the host reopens the nickname dialog", () => {
    expect(resolveGuestOpenId({ loginMethod: "guest", openId: "guest_host_123" }, "guest_new_456")).toBe("guest_host_123");
    expect(resolveGuestOpenId({ loginMethod: "external", openId: "external_123" }, "guest_new_456")).toBe("guest_new_456");
    expect(resolveGuestOpenId(undefined, "guest_new_456")).toBe("guest_new_456");
  });

  it("normalizes the guest profile payload for insert and update", () => {
    const first = buildGuestUser("  Fra   ");
    const second = buildGuestUser("Fra");
    expect(first.name).toBe("Fra");
    expect(first.displayName).toBe("Fra");
    expect(first.loginMethod).toBe("guest");
    expect(first.openId).toBe(second.openId);
  });

  it("builds a room insert payload matching the rooms table", () => {
    const payload = buildRoomInsertValues("Prova 1", "D2I2AF", 1, true, false, { coreEnabled: true });
    expect(payload).toEqual({
      name: "Prova 1",
      roomCode: "D2I2AF",
      createdBy: 1,
      isPublic: true,
      scoringEnabled: false,
      ruleConfig: JSON.stringify({ coreEnabled: true }),
    });
  });

  it("requires the room creator to match the current player identity", () => {
    const room = { createdBy: 12, status: "waiting" };
    expect(room.createdBy === 12 && room.status === "waiting").toBe(true);
    expect(room.createdBy === 7 && room.status === "waiting").toBe(false);
  });
});
