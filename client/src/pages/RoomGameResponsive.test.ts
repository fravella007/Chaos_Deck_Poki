import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const gameSource = readFileSync(new URL("./Game.tsx", import.meta.url), "utf8");
const roomSource = readFileSync(new URL("./Room.tsx", import.meta.url), "utf8");
const cssSource = readFileSync(new URL("../index.css", import.meta.url), "utf8");

describe("Game and lobby responsive safeguards", () => {
  it("keeps the mobile hand in one contained horizontal strip", () => {
    expect(cssSource).toContain(".game-table .chaos-hand");
    expect(cssSource).toContain("flex-wrap: nowrap;");
    expect(cssSource).toContain("overflow-x: auto;");
    expect(cssSource).toContain("flex: 0 0 58px;");
  });

  it("keeps the hamburger menu readable above the arena", () => {
    expect(cssSource).toContain(".game-header-menu");
    expect(cssSource).toContain("position: fixed !important;");
    expect(cssSource).toContain("max-height: calc(100svh - 6rem);");
    expect(cssSource).toContain(".modal-backdrop { z-index: 1000 !important; }");
    expect(gameSource).toContain('id="game-header-menu"');
  });

  it("uses share first and copy/link fallback for lobby invites", () => {
    expect(roomSource).toContain("navigator.share");
    expect(roomSource).toContain("navigator.clipboard?.writeText(link)");
    expect(roomSource).toContain('t("inviteCopied")');
    expect(roomSource).toContain('t("shareCode")');
  });
});

