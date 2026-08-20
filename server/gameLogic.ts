import { nanoid } from "nanoid";
import { Card, CardSuit, GameCard, CARD_SUITS, CARD_RANKS, ACTION_CARDS, RIFT_CARDS, CHAOS_CARDS, CORE_CARDS } from "@shared/gameTypes";

const actionNames = { surge: "SURGE", seal: "SEAL", flux: "FLUX", purge: "PURGE", blackout: "BLACKOUT" } as const;
const riftNames = { phase_shift: "PHASE SHIFT", echo: "ECHO", gravity_well: "GRAVITY WELL", mirror: "MIRROR" } as const;
const chaosNames = { fracture: "FRACTURE", stormfront: "STORMFRONT", void_call: "VOID CALL", wildfire: "WILDFIRE" } as const;
const coreNames = { repair_core: "REPAIR CORE", drain_core: "DRAIN CORE", overclock: "OVERCLOCK" } as const;

export function generateDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of CARD_SUITS) for (const rank of CARD_RANKS) for (let i = 0; i < 2; i++) deck.push({ id: nanoid(), type: "node", suit, rank, category: "NODE" });
  for (const suit of CARD_SUITS) for (const actionType of ACTION_CARDS) for (let i = 0; i < 2; i++) deck.push({ id: nanoid(), type: "action", suit, actionType, category: "ACTION", chaosValue: 1 });
  for (const riftType of RIFT_CARDS) for (let i = 0; i < 8; i++) deck.push({ id: nanoid(), type: "rift", riftType, category: "RIFT", chaosValue: 2 });
  for (const chaosType of CHAOS_CARDS) for (let i = 0; i < 8; i++) deck.push({ id: nanoid(), type: "chaos", chaosType, category: "CHAOS", chaosValue: 3 });
  for (let i = 0; i < 16; i++) {
    const coreType = CORE_CARDS[i % CORE_CARDS.length];
    deck.push({ id: nanoid(), type: "core", coreType, category: "CORE", coreValue: coreType === "drain_core" ? -1 : 1 });
  }
  return deck;
}

export function shuffleDeck<T>(array: T[]): T[] {
  const deck = [...array];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/** A card matches by faction/color or rank. Color is read from suit and from serialized displayColor when present. */
function getMatchColor(card: Card): CardSuit | undefined {
  if (card.suit) return card.suit;
  const serializedColor = (card as Card & { displayColor?: CardSuit }).displayColor;
  return card.type === "node" ? serializedColor : undefined;
}

function abilityToken(card: Card): string | undefined {
  if (card.type === "action") return `action:${card.actionType}`;
  if (card.type === "rift") return `rift:${card.riftType}`;
  if (card.type === "chaos") return `chaos:${card.chaosType}`;
  if (card.type === "core") return `core:${card.coreType}`;
  return undefined;
}

export function canPlayCard(card: Card, top: Card | null): boolean {
  if (!top) return true;
  // Rift, Chaos e Core sono jolly: il loro effetto specifico viene sempre risolto dal server.
  if (card.type === "rift" || card.type === "chaos" || card.type === "core") return true;
  const cardColor = getMatchColor(card);
  const topColor = getMatchColor(top);
  const sameColor = Boolean(cardColor && topColor && cardColor === topColor);
  const sameNumber = Boolean(card.rank && top.rank && card.rank === top.rank);
  const sameAbility = card.type !== "node" && top.type !== "node" && abilityToken(card) === abilityToken(top);
  return sameColor || sameNumber || sameAbility;
}

export function getValidCards(hand: Card[], top: Card | null): Card[] {
  return hand.filter(card => canPlayCard(card, top));
}

export function calculateCardPoints(card: Card): number {
  if (card.type === "node") return Number(card.rank || 0);
  if (card.type === "core") return 30;
  if (card.type === "chaos") return 35;
  if (card.type === "rift") return 25;
  return 15;
}

export function calculateHandPoints(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + calculateCardPoints(card), 0);
}

export function getLastStandingPlayerId(players: Array<{ id: number; isKnockedOut: boolean }>): number | null {
  const alive = players.filter(p => !p.isKnockedOut);
  return alive.length === 1 ? alive[0].id : null;
}

export function getCardEffectKey(card: Card): string {
  if (card.type === "action") return `ACTION:${card.actionType}`;
  if (card.type === "rift") return `RIFT:${card.riftType}`;
  if (card.type === "chaos") return `CHAOS:${card.chaosType}`;
  if (card.type === "core") return `CORE:${card.coreType}`;
  return `NODE:${card.suit}:${card.rank}`;
}

export function getCardDisplayName(card: Card): string {
  if (card.type === "node") return `NODE ${card.rank}`;
  if (card.type === "action") return actionNames[card.actionType!];
  if (card.type === "rift") return riftNames[card.riftType!];
  if (card.type === "chaos") return chaosNames[card.chaosType!];
  return coreNames[card.coreType!];
}

export function getCardDisplayColor(card: Card): string {
  return card.suit || "void";
}

export function toGameCard(card: Card): GameCard {
  return { ...card, displayName: getCardDisplayName(card), displayColor: getCardDisplayColor(card) };
}
