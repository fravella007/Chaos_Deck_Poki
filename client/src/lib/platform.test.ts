import { describe, expect, it } from "vitest";
import { safeStorage } from "./safeStorage";

describe("Poki platform safety", () => {
  it("exposes an incognito-safe storage wrapper", () => {
    expect(() => safeStorage.getItem("local", "missing")).not.toThrow();
    expect(() => safeStorage.setItem("local", "test", "value")).not.toThrow();
    expect(() => safeStorage.removeItem("local", "test")).not.toThrow();
  });
});
