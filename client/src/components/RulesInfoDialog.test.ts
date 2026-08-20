import { describe, expect, it } from "vitest";
import { CHAOS_DECK_CARD_EXAMPLES, CHAOS_DECK_RULES } from "./RulesInfoDialog";

describe("CHAOS DECK rules content", () => {
  it("contains the complete original rule sections used by INFO", () => {
    expect(CHAOS_DECK_RULES).toHaveLength(7);
    expect(CHAOS_DECK_RULES.map(rule => rule.title)).toEqual([
      "Obiettivo",
      "Il deck",
      "Il turno e il matching",
      "Effetti speciali",
      "Chaos Meter, Core e Chaos Break",
      "Last Stand",
      "Partite",
    ]);
    const copy = CHAOS_DECK_RULES.map(rule => rule.text).join(" ");
    expect(copy).toMatch(/200 carte originali bilanciate/);
    expect(copy).toMatch(/80 Node, 40 Action, 32 Rift, 32 Chaos e 16 Core/);
    expect(copy).toMatch(/server/);
    expect(copy).toMatch(/stesso colore\/fazione/);
    expect(copy).toMatch(/WILDFIRE/);
    expect(copy).toMatch(/2 a 8 giocatori/);
  });

  it("contains every Ability with an explained effect grouped by category", () => {
    expect(CHAOS_DECK_CARD_EXAMPLES).toHaveLength(17);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "NODE")).toHaveLength(1);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "ACTION")).toHaveLength(5);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "RIFT")).toHaveLength(4);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "CHAOS")).toHaveLength(4);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "CORE")).toHaveLength(3);
    expect(CHAOS_DECK_CARD_EXAMPLES.every(card => card.name.length > 0 && card.detail.length > 20)).toBe(true);
    expect(new Set(CHAOS_DECK_CARD_EXAMPLES.map(card => `${card.type}-${card.name}`)).size).toBe(CHAOS_DECK_CARD_EXAMPLES.length);
    expect(CHAOS_DECK_CARD_EXAMPLES.find(card => card.name === "SURGE")?.detail).toMatch(/avversario successivo/);
    expect(CHAOS_DECK_CARD_EXAMPLES.find(card => card.name === "BLACKOUT")?.detail).toMatch(/mano dell’avversario/);
    expect(CHAOS_DECK_CARD_EXAMPLES.find(card => card.name === "PHASE SHIFT")?.detail).toMatch(/avversario successivo/);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "CHAOS").every(card => card.className === "card-chaos")).toBe(true);
    expect(CHAOS_DECK_CARD_EXAMPLES.filter(card => card.type === "CORE").every(card => card.className === "card-core-special")).toBe(true);
    expect(CHAOS_DECK_CARD_EXAMPLES.map(card => card.name)).toEqual(expect.arrayContaining([
      "SURGE", "SEAL", "FLUX", "PURGE", "BLACKOUT",
      "PHASE SHIFT", "ECHO", "GRAVITY WELL", "MIRROR",
      "FRACTURE", "STORMFRONT", "VOID CALL", "WILDFIRE",
      "REPAIR CORE", "DRAIN CORE", "OVERCLOCK",
    ]));
  });
});
