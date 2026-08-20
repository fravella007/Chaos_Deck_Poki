import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("language selection", () => {
  it("defines English as the default and Italian as an available option", () => {
    const context = source("client/src/contexts/LanguageContext.tsx");
    expect(context).toContain('defaultLanguage = "en"');
    expect(context).toContain('english: "English"');
    expect(context).toContain('italian: "Italiano"');
    expect(context).toContain('const STORAGE_KEY = "chaosdeck-language"');
  });

  it("mounts the language provider globally and exposes the selector in Home, Room and Game", () => {
    expect(source("client/src/App.tsx")).toContain("<LanguageProvider defaultLanguage=\"en\">");
    expect(source("client/src/pages/Home.tsx")).toContain("<LanguageSelector />");
    expect(source("client/src/pages/Room.tsx")).toContain("<LanguageSelector />");
    expect(source("client/src/pages/Game.tsx")).toContain("<LanguageSelector />");
    expect(source("client/src/components/RulesInfoDialog.tsx")).toContain('t("howToPlay")');
  });
});

export {};
