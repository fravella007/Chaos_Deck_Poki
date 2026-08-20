import { afterEach, describe, expect, it, vi } from "vitest";
import { gameplayStart, gameplayStop, getInviteLink, showInvite } from "./crazygames";

type FakeWindow = { location: { hostname: string; search: string }; CrazyGames?: { SDK?: any } };

const originalWindow = (globalThis as any).window;

function setSdk(environment: "disabled" | "local" | "crazygames" | undefined) {
  const sdk: any = environment === undefined ? undefined : {
    environment,
    game: {
      gameplayStart: vi.fn(),
      gameplayStop: vi.fn(),
      inviteLink: { show: vi.fn(), get: vi.fn((callback: (_error: unknown, link?: string) => void) => callback(null, "https://crazygames.com/invite/TEST")) },
    },
  };
  (globalThis as any).window = { location: { hostname: "preview.localhost", search: "" }, CrazyGames: { SDK: sdk } } satisfies FakeWindow;
  return sdk;
}

afterEach(() => {
  (globalThis as any).window = originalWindow;
  vi.restoreAllMocks();
});

describe("CrazyGames SDK environment guard", () => {
  it("does not call game APIs when the SDK is disabled", async () => {
    const sdk = setSdk("disabled");
    gameplayStart();
    gameplayStop();
    showInvite();
    await expect(getInviteLink()).resolves.toBeNull();
    expect(sdk.game.gameplayStart).not.toHaveBeenCalled();
    expect(sdk.game.gameplayStop).not.toHaveBeenCalled();
    expect(sdk.game.inviteLink.show).not.toHaveBeenCalled();
  });

  it("does not throw when CrazyGames is absent", async () => {
    (globalThis as any).window = { location: { hostname: "preview.localhost", search: "" } } satisfies FakeWindow;
    expect(() => gameplayStart()).not.toThrow();
    expect(() => gameplayStop()).not.toThrow();
    expect(() => showInvite()).not.toThrow();
    await expect(getInviteLink()).resolves.toBeNull();
  });

  it("calls gameplay APIs in the CrazyGames environment", async () => {
    const sdk = setSdk("crazygames");
    gameplayStart();
    gameplayStop();
    showInvite();
    await expect(getInviteLink()).resolves.toBe("https://crazygames.com/invite/TEST");
    expect(sdk.game.gameplayStart).toHaveBeenCalledOnce();
    expect(sdk.game.gameplayStop).toHaveBeenCalledOnce();
    expect(sdk.game.inviteLink.show).toHaveBeenCalledOnce();
  });
});
