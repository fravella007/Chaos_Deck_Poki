import { describe, expect, it } from "vitest";
import { getCardFeedbackKind, getCardVisualTheme, getEffectiveCardSuit, isCardPlayable } from "./cardPresentation";

describe("card presentation matching", () => {
  it("selects the Ability animation and sound for every non-Node card", () => {
    expect(getCardFeedbackKind({ id: "a", type: "action", suit: "ember", actionType: "surge", category: "ACTION" })).toBe("ability");
    expect(getCardFeedbackKind({ id: "n", type: "node", suit: "ember", rank: "4", category: "NODE" })).toBe("discard");
  });
  const topNode = { id: "top", type: "node" as const, suit: "ember" as const, rank: "4" as const, category: "NODE" as const };

  it("marks a same-color Ability as playable on a number card", () => {
    const ability = { id: "ability", type: "action" as const, suit: "ember" as const, actionType: "surge" as const, category: "ACTION" as const };
    expect(isCardPlayable(ability, topNode)).toBe(true);
  });

  it("requires the same Ability across different colors", () => {
    const emberAbility = { id: "ember", type: "action" as const, suit: "ember" as const, actionType: "surge" as const, category: "ACTION" as const };
    const tideAbility = { id: "tide", type: "action" as const, suit: "tide" as const, actionType: "seal" as const, category: "ACTION" as const };
    expect(isCardPlayable(tideAbility, emberAbility)).toBe(false);
    expect(isCardPlayable({ ...emberAbility, id: "ember-copy", suit: "tide" }, emberAbility)).toBe(true);
  });

  it("treats Rift, Chaos and Core as wild cards over a Node", () => {
    const top = { id: "top-node", type: "node" as const, suit: "ember" as const, rank: "4" as const, category: "NODE" as const };
    expect(isCardPlayable({ id: "rift", type: "rift", riftType: "echo", category: "RIFT" } as any, top)).toBe(true);
    expect(isCardPlayable({ id: "chaos", type: "chaos", chaosType: "wildfire", category: "CHAOS" } as any, top)).toBe(true);
    expect(isCardPlayable({ id: "core", type: "core", coreType: "repair_core", category: "CORE" } as any, top)).toBe(true);
  });

  it("uses distinct visual themes for special categories", () => {
    expect(getCardVisualTheme({ id: "rift", type: "rift", riftType: "echo", category: "RIFT" })).toBe("rift");
    expect(getCardVisualTheme({ id: "chaos", type: "chaos", chaosType: "wildfire", category: "CHAOS" })).toBe("chaos");
    expect(getCardVisualTheme({ id: "core", type: "core", coreType: "overclock", category: "CORE" })).toBe("core");
  });

  it("keeps a real VOID card visually and semantically VOID", () => {
    const voidNode = { id: "void-node", type: "node" as const, suit: "void" as const, rank: "7" as const, category: "NODE" as const };
    const topVoid = { id: "top-void", type: "node" as const, suit: "void" as const, rank: "2" as const, category: "NODE" as const };
    expect(getEffectiveCardSuit(voidNode)).toBe("void");
    expect(isCardPlayable(voidNode, topVoid)).toBe(true);
  });

  it("keeps serialized displayColor aligned with the rendered faction", () => {
    const serializedCard = { id: "serialized", type: "node" as const, suit: undefined, displayColor: "tide" as const, rank: "7" as const, category: "NODE" as const };
    expect(getEffectiveCardSuit(serializedCard as any)).toBe("tide");
    expect(isCardPlayable(serializedCard as any, { ...topNode, suit: "tide" })).toBe(true);
  });
});
