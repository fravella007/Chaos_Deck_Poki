import type { Card, CardSuit } from "@shared/gameTypes";

export function getEffectiveCardSuit(card: Card, activeColor?: CardSuit): CardSuit {
  const serializedColor = (card as Card & { displayColor?: CardSuit }).displayColor;
  return card.suit ?? serializedColor ?? activeColor ?? "void";
}

export type CardVisualTheme = CardSuit | "rift" | "chaos" | "core";

export function getCardVisualTheme(card: Card, activeColor?: CardSuit): CardVisualTheme {
  if (card.type === "rift") return "rift";
  if (card.type === "chaos") return "chaos";
  if (card.type === "core") return "core";
  return getEffectiveCardSuit(card, activeColor);
}

export function getCardFeedbackKind(card: Card): "ability" | "discard" {
  return card.type === "node" ? "discard" : "ability";
}

function getMatchColor(card: Card): CardSuit | undefined {
  if (card.suit) return card.suit;
  const serializedColor = (card as Card & { displayColor?: CardSuit }).displayColor;
  return card.type === "node" ? serializedColor : undefined;
}

export function isCardPlayable(card: Card, topCard: Card | null): boolean {
  if (!topCard) return true;
  if (card.type === "rift" || card.type === "chaos" || card.type === "core") return true;
  const cardColor = getMatchColor(card);
  const topColor = getMatchColor(topCard);
  const sameColor = Boolean(cardColor && topColor && cardColor === topColor);
  const sameNumber = Boolean(card.rank && topCard.rank && card.rank === topCard.rank);
  const abilityToken = (value: Card) => value.type === "action" ? `action:${value.actionType}` : value.type === "rift" ? `rift:${value.riftType}` : value.type === "chaos" ? `chaos:${value.chaosType}` : value.type === "core" ? `core:${value.coreType}` : undefined;
  const sameAbility = card.type !== "node" && topCard.type !== "node" && abilityToken(card) === abilityToken(topCard);
  return sameColor || sameNumber || sameAbility;
}
