import { describe, expect, it } from "vitest";

describe("external multiplayer URL contract", () => {
  it("documents the backend base URL mapping", () => {
    const base = "https://chaos-deck-api.onrender.com";
    const endpoint = base.endsWith("/api/trpc") ? base : `${base}/api/trpc`;
    expect(endpoint).toBe("https://chaos-deck-api.onrender.com/api/trpc");
  });

  it("does not duplicate an already complete tRPC endpoint", () => {
    const endpoint = "https://chaos-deck-api.onrender.com/api/trpc";
    expect(endpoint.endsWith("/api/trpc") ? endpoint : `${endpoint}/api/trpc`).toBe(endpoint);
  });
});
