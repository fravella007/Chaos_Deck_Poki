import { describe, expect, it } from "vitest";
import { isAllowedCorsOrigin, resolveServerPort } from "./_core/productionConfig";

describe("production server configuration", () => {
  it("allows HTTPS CrazyGames, Poki and configured HTTPS origins", () => {
    expect(isAllowedCorsOrigin("https://www.crazygames.com", "production")).toBe(true);
    expect(isAllowedCorsOrigin("https://game.crazygames.com", "production")).toBe(true);
    expect(isAllowedCorsOrigin("https://poki.com", "production")).toBe(true);
    expect(isAllowedCorsOrigin("https://game.poki.com", "production")).toBe(true);
    expect(isAllowedCorsOrigin("https://play.example.com", "production")).toBe(false);
    process.env.CORS_ORIGINS = "https://play.example.com, https://frontend.example.com";
    expect(isAllowedCorsOrigin("https://play.example.com", "production")).toBe(true);
    delete process.env.CORS_ORIGINS;
  });

  it("rejects insecure production origins unless explicitly configured", () => {
    expect(isAllowedCorsOrigin("http://localhost:3000", "production")).toBe(false);
    expect(isAllowedCorsOrigin("https://crazygames.com.evil.example", "production")).toBe(false);
    expect(isAllowedCorsOrigin("https://poki.com.evil.example", "production")).toBe(false);
  });

  it("requires and validates PORT in production", () => {
    const previousPort = process.env.PORT;
    delete process.env.PORT;
    expect(resolveServerPort("production", "8080")).toBe(8080);
    expect(() => resolveServerPort("production")).toThrow("PORT must be set in production");
    expect(() => resolveServerPort("production", "not-a-port")).toThrow("Invalid PORT value");
    expect(resolveServerPort("development")).toBe(3000);
    if (previousPort === undefined) delete process.env.PORT;
    else process.env.PORT = previousPort;
  });
});
