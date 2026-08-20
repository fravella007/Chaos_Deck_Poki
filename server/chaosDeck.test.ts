import { describe, expect, it } from "vitest";
import { generateDeck, canPlayCard, getValidCards, calculateCardPoints, calculateHandPoints, getLastStandingPlayerId, getCardEffectKey } from "./gameLogic";

describe("CHAOS DECK deck", () => {
  it("genera 200 carte nelle cinque categorie", () => {
    const deck = generateDeck();
    expect(deck).toHaveLength(200);
    expect(new Set(deck.map(card => card.category))).toEqual(new Set(["NODE", "ACTION", "RIFT", "CHAOS", "CORE"]));
  });
  it("mantiene una distribuzione perfettamente bilanciata tra le quattro fazioni", () => {
    const deck = generateDeck();
    for (const faction of ["ember", "tide", "storm", "void"] as const) {
      expect(deck.filter(card => card.suit === faction && card.type === "node")).toHaveLength(20);
      expect(deck.filter(card => card.suit === faction && card.type === "action")).toHaveLength(10);
    }
    expect(deck.filter(card => card.type === "rift")).toHaveLength(32);
    expect(deck.filter(card => card.type === "chaos")).toHaveLength(32);
    expect(deck.filter(card => card.type === "core")).toHaveLength(16);
  });
  it("usa esclusivamente le quattro fazioni originali per i Node", () => {
    const deck = generateDeck();
    const factions = new Set(deck.filter(card => card.type === "node").map(card => card.suit));
    expect(factions).toEqual(new Set(["ember", "tide", "storm", "void"]));
  });
  it("mantiene il matching stretto per Node/Action e tratta Rift, Chaos e Core come jolly", () => {
    const emberOne = { id:"a", type:"node" as const, suit:"ember" as const, rank:"1" as const, category:"NODE" as const };
    const emberTwo = { id:"b", type:"node" as const, suit:"ember" as const, rank:"2" as const, category:"NODE" as const };
    const emberAbility = { id:"ability", type:"action" as const, suit:"ember" as const, actionType:"surge" as const, category:"ACTION" as const };
    const tideAbility = { id:"ability-tide", type:"action" as const, suit:"tide" as const, actionType:"seal" as const, category:"ACTION" as const };
    const tideOne = { id:"c", type:"node" as const, suit:"tide" as const, rank:"1" as const, category:"NODE" as const };
    const tideTwo = { id:"e", type:"node" as const, suit:"tide" as const, rank:"2" as const, category:"NODE" as const };
    const chaos = { id:"d", type:"chaos" as const, chaosType:"fracture" as const, category:"CHAOS" as const };
    const wildfire = { id:"f", type:"chaos" as const, chaosType:"wildfire" as const, category:"CHAOS" as const };
    const rift = { id:"g", type:"rift" as const, riftType:"echo" as const, category:"RIFT" as const };
    expect(canPlayCard(emberTwo, emberOne)).toBe(true);
    expect(canPlayCard(emberAbility, emberOne)).toBe(true);
    expect(canPlayCard(tideAbility, emberAbility)).toBe(false);
    expect(canPlayCard({ ...emberAbility, id: "ability-copy" }, emberAbility)).toBe(true);
    expect(canPlayCard({ ...emberAbility, suit: undefined, displayColor: "ember" } as any, emberOne)).toBe(false);
    expect(canPlayCard({ ...emberAbility, suit: undefined, displayColor: "void" } as any, { ...emberOne, suit: "void" })).toBe(false);
    expect(canPlayCard(tideOne, emberOne)).toBe(true);
    expect(canPlayCard(tideTwo, emberOne)).toBe(false);
    expect(canPlayCard(chaos, emberOne)).toBe(true);
    expect(canPlayCard(wildfire, chaos)).toBe(true);
    expect(canPlayCard({ ...rift, category: "RIFT" }, chaos)).toBe(true);
    expect(canPlayCard({ id:"core-card", type:"core", coreType:"repair_core", category:"CORE" } as any, chaos)).toBe(true);
    expect(canPlayCard({ id:"chaos-card", type:"chaos", chaosType:"fracture", category:"CHAOS" } as any, chaos)).toBe(true);
    expect(canPlayCard(rift, emberOne)).toBe(true);
    expect(getValidCards([emberTwo, tideOne, tideTwo, chaos], emberOne)).toHaveLength(3);
  });
  it("mantiene un effetto identificabile e distinto per ogni carta speciale", () => {
    const deck = generateDeck();
    const specials = deck.filter(card => card.type !== "node");
    const keys = specials.map(getCardEffectKey);
    expect(new Set(keys).size).toBe(16);
    expect(specials.filter(card => card.type === "rift")).toHaveLength(32);
    expect(specials.filter(card => card.type === "chaos")).toHaveLength(32);
    expect(specials.filter(card => card.type === "core")).toHaveLength(16);
    expect(keys).toContain("ACTION:surge");
    expect(keys).toContain("RIFT:echo");
    expect(keys).toContain("CHAOS:wildfire");
    expect(keys).toContain("CORE:overclock");
  });
  it("assegna punti distinti alle categorie", () => {
    const deck = generateDeck();
    expect(calculateCardPoints(deck.find(card => card.type === "node")!)).toBeGreaterThan(0);
    expect(calculateCardPoints(deck.find(card => card.type === "core")!)).toBe(30);
    expect(calculateCardPoints(deck.find(card => card.type === "chaos")!)).toBe(35);
    expect(calculateCardPoints(deck.find(card => card.type === "rift")!)).toBe(25);
    expect(calculateCardPoints(deck.find(card => card.type === "action")!)).toBe(15);
  });
  it("calcola il punteggio della mano senza perdere gli effetti speciali", () => {
    const deck = generateDeck();
    const hand = [
      deck.find(card => card.type === "node")!,
      deck.find(card => card.type === "chaos")!,
      deck.find(card => card.type === "core")!,
    ];
    expect(calculateHandPoints(hand)).toBeGreaterThan(60);
  });
  it("identifica il solo sopravvissuto per Last Stand", () => {
    expect(getLastStandingPlayerId([{ id: 1, isKnockedOut: true }, { id: 2, isKnockedOut: false }])).toBe(2);
    expect(getLastStandingPlayerId([{ id: 1, isKnockedOut: false }, { id: 2, isKnockedOut: false }])).toBeNull();
  });
});
