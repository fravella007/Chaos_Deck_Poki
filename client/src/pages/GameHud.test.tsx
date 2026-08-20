import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const gameSource = readFileSync(new URL("./Game.tsx", import.meta.url), "utf8");
const cssSource = readFileSync(new URL("../index.css", import.meta.url), "utf8");

describe("Game header onboarding tooltips", () => {
  it("exposes explanatory tooltip targets for Chaos Meter and turn indicator", () => {
    expect(gameSource).toContain('aria-describedby="chaos-meter-tooltip"');
    expect(gameSource).toContain('aria-describedby="turn-indicator-tooltip"');
    expect(gameSource).toContain('id="chaos-meter-tooltip" role="tooltip"');
    expect(gameSource).toContain('id="turn-indicator-tooltip" role="tooltip"');
    expect(gameSource).toContain('t("chaosMeterTooltip")');
    expect(gameSource).toContain('t("turnTooltip")');
  });

  it("uses intrinsic HUD grid areas instead of compressed absolute positioning", () => {
    expect(cssSource).toContain(".game-hud-main.game-hud-main-v3");
    expect(cssSource).toContain('grid-template-areas: "menu meter status"');
    expect(cssSource).toContain('grid-template-areas:\n      "menu status"\n      "meter meter"');
    expect(cssSource).toContain("height: auto;");
    expect(cssSource).toContain("width: 100%;");
  });

  it("gives mobile table and hand separate vertical flow space", () => {
    expect(cssSource).toContain("height: clamp(380px, 62svh, 500px);");
    expect(cssSource).toContain("min-height: 380px;");
    expect(cssSource).toContain(".game-table > main > section:last-child");
    expect(cssSource).toContain("padding-top: .85rem;");
  });

  it("renders menu and INFO as global overlays above the match", () => {
    expect(gameSource).toContain("createPortal");
    expect(gameSource).toContain("game-header-menu-global");
    expect(cssSource).toContain("z-index: 2147483000 !important;");
    expect(cssSource).toContain("body > .modal-backdrop");
    expect(cssSource).toContain("z-index: 2147483600 !important;");
  });

  it("uses the circular arena, adjacent special discard, and hand-to-pile motion", () => {
    expect(gameSource).toContain('className="ring-felt ring-felt-artwork"');
    expect(gameSource).toContain('aria-label={t("specialDiscard")}');
    expect(cssSource).toContain("radial-gradient(circle at 50% 46%");
    expect(cssSource).toContain(".special-discard-pile");
    expect(cssSource).toContain("@keyframes card-hand-to-discard");
    expect(gameSource).not.toContain("RILEVA");
    expect(gameSource).not.toContain("challengeLastStand");
    expect(cssSource).toContain(".audio-settings-root .audio-settings-panel");
  });
});

