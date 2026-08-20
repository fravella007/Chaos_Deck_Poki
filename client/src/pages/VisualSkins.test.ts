import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const project = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("Home e Lobby visual skins", () => {
  it("usa la prima grafica per Home e conserva i flussi principali", () => {
    const home = project("client/src/pages/Home.tsx");
    expect(home).toContain("home-skin");
    expect(home).toContain("home-skin-header");
    expect(home).toContain("home-skin-card");
    expect(home).not.toContain("home-reference-art-image");
    expect(home).not.toContain("chaos-deck-home-latest_38c4a941.png");
    expect(home).toContain('t("createRoom")');
    expect(home).toContain('t("joinRoom")');
    expect(home).toContain("RulesInfoDialog");
    expect(home).toContain('t("online")');
    expect(home).not.toContain("Sviluppato con React, Tailwind e tRPC");
    expect(home).toContain('size="icon"');
    expect(home).toContain('aria-label={t("logout")}');
    expect(home).toContain('title={t("logout")}');
  });

  it("usa la seconda grafica per Lobby e conserva Audio, Invita e Abbandona", () => {
    const room = project("client/src/pages/Room.tsx");
    expect(room).toContain("room-skin");
    expect(room).toContain("room-skin-header");
    expect(room).toContain("room-skin-card");
    expect(room).toContain("room-skin-actions");
    expect(room).toContain("AudioToggle");
    expect(room).toContain('t("invite")');
    expect(room).toContain('t("leave")');
  });

  it("collega Home all’asset locale e mantiene responsive senza storage proprietario", () => {
    const css = project("client/src/index.css");
    expect(css).toContain("/assets/chaos-deck-home.png");
    expect(css).not.toContain("home-reference-art-image");
    expect(css).not.toContain("/storage-proxy/");
    expect(css).toContain(".room-skin::before { background-image: none;");
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("home-skin-card");
    expect(css).toContain("room-skin-card");
  });
});

export {};

