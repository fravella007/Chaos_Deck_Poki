import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sources = {
  home: readFileSync(new URL("../pages/Home.tsx", import.meta.url), "utf8"),
  room: readFileSync(new URL("../pages/Room.tsx", import.meta.url), "utf8"),
  game: readFileSync(new URL("../pages/Game.tsx", import.meta.url), "utf8"),
  info: readFileSync(new URL("../components/RulesInfoDialog.tsx", import.meta.url), "utf8"),
};

describe("complete language coverage", () => {
  it("uses the shared translator in every primary screen", () => {
    for (const source of Object.values(sources)) {
      expect(source).toContain("useLanguage");
      expect(source).toContain("t(");
    }
  });

  it("provides English and Italian content for the rules and card examples", () => {
    expect(sources.info).toContain("CHAOS_DECK_RULES_EN");
    expect(sources.info).toContain("CHAOS_DECK_CARD_EXAMPLES_EN");
    expect(sources.info).toContain("language === \"en\"");
  });

  it("keeps language selection available in Home, Lobby and Game", () => {
    expect(sources.home).toContain("<LanguageSelector />");
    expect(sources.room).toContain("<LanguageSelector />");
    expect(sources.game).toContain("<LanguageSelector />");
  });

  it("does not leave the identified visible labels hardcoded in Game or INFO", () => {
    expect(sources.game).not.toContain('(TU)');
    expect(sources.game).not.toContain('>LAST STAND<');
    expect(sources.game).not.toContain('>CORE {');
    expect(sources.game).toContain('t("youLabel")');
    expect(sources.game).toContain('t("lastStandLabel")');
    expect(sources.game).toContain('t("chaosBreakTitle")');
    expect(sources.info).not.toContain('mr-1" />INFO');
    expect(sources.info).toContain('t("info")');
  });
});
