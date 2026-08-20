import { describe, expect, it } from "vitest";
import { canPlayCard, generateDeck, shuffleDeck } from "./gameLogic";
import type { Card, CardSuit } from "@shared/gameTypes";

function matchByThreeCriteria(card: Card, top: Card): boolean {
  if (card.type === "rift" || card.type === "chaos" || card.type === "core") return true;
  const cardColor = card.suit ?? (card.type === "node" ? (card as Card & { displayColor?: CardSuit }).displayColor : undefined);
  const topColor = top.suit ?? (top.type === "node" ? (top as Card & { displayColor?: CardSuit }).displayColor : undefined);
  const sameNumber = Boolean(card.rank && top.rank && card.rank === top.rank);
  const sameColor = Boolean(cardColor && topColor && cardColor === topColor);
  const sameAbility = card.type !== "node" && top.type !== "node" && card.category === top.category;
  return sameNumber || sameColor || sameAbility;
}

function simulateGame(playerCount: number, seed: number): number {
  let randomState = seed >>> 0;
  const originalRandom = Math.random;
  Math.random = () => {
    randomState = (randomState * 1664525 + 1013904223) >>> 0;
    return randomState / 0x100000000;
  };
  try {
    const deck = shuffleDeck(generateDeck());
    const hands: Card[][] = Array.from({ length: playerCount }, () => []);
    for (let round = 0; round < 10; round++) for (const hand of hands) hand.push(deck.pop()!);
    let top = deck.pop()!;
    while (top.type !== "node" && deck.length) {
      deck.unshift(top);
      top = deck.pop()!;
    }
    let placements = 0;
    for (let turn = 0; turn < 300 && hands.some(hand => hand.length); turn++) {
      const hand = hands[turn % playerCount];
      const index = hand.findIndex(card => canPlayCard(card, top));
      if (index >= 0) {
        const card = hand.splice(index, 1)[0]!;
        expect(matchByThreeCriteria(card, top)).toBe(true);
        expect(canPlayCard(card, top)).toBe(true);
        top = card;
        placements++;
      } else if (deck.length) {
        hand.push(deck.pop()!);
      }
    }
    return placements;
  } finally {
    Math.random = originalRandom;
  }
}

describe("strict placement simulation", () => {
  it("validates every placement across 10,000 games with 2-8 players", () => {
    let placements = 0;
    for (let game = 0; game < 10_000; game++) placements += simulateGame(2 + (game % 7), 0x51a7c0de + game);
    expect(placements).toBeGreaterThan(100_000);
  });
});
