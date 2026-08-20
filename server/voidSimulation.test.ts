import { describe, expect, it } from "vitest";
import { canPlayCard, generateDeck, getCardDisplayColor, shuffleDeck } from "./gameLogic";
import type { Card, CardSuit } from "@shared/gameTypes";

function runSimulation(playerCount: number, seed: number) {
  let randomState = seed >>> 0;
  const originalRandom = Math.random;
  Math.random = () => {
    randomState = (randomState * 1664525 + 1013904223) >>> 0;
    return randomState / 0x100000000;
  };
  try {
    const deck = shuffleDeck(generateDeck());
    const hands: Card[][] = Array.from({ length: playerCount }, () => []);
    for (let round = 0; round < 10; round++) {
      for (const hand of hands) hand.push(deck.pop()!);
    }
    let top = deck.pop()!;
    while (top.type !== "node" && deck.length) {
      deck.unshift(top);
      top = deck.pop()!;
    }
    let turns = 0;
    let voidChecks = 0;
    while (turns < 400 && hands.some(hand => hand.length > 0)) {
      const hand = hands[turns % playerCount];
      const voidCards = hand.filter(card => card.suit === ("void" as CardSuit));
      for (const card of voidCards) {
        voidChecks++;
        const wildSpecial = card.type === "rift" || card.type === "chaos" || card.type === "core";
        const sameAbility = card.type !== "node" && top.type !== "node" && card.type === top.type && ((card.type === "action" && card.actionType === top.actionType) || (card.type === "rift" && card.riftType === top.riftType) || (card.type === "chaos" && card.chaosType === top.chaosType) || (card.type === "core" && card.coreType === top.coreType));
        expect(canPlayCard(card, top)).toBe(wildSpecial || card.suit === top.suit || (card.rank !== undefined && card.rank === top.rank) || sameAbility);
        expect(getCardDisplayColor(card)).toBe("void");
      }
      const playableIndex = hand.findIndex(card => canPlayCard(card, top));
      if (playableIndex >= 0) top = hand.splice(playableIndex, 1)[0]!;
      else if (deck.length) hand.push(deck.pop()!);
      turns++;
    }
    return voidChecks;
  } finally {
    Math.random = originalRandom;
  }
}

describe("VOID multiplayer simulation", () => {
  it("keeps VOID matching and visual color coherent across 100 games", () => {
    let voidChecks = 0;
    for (let game = 0; game < 100; game++) {
      voidChecks += runSimulation(2 + (game % 7), 0xdecafbad + game);
    }
    expect(voidChecks).toBeGreaterThan(0);
  });
});
