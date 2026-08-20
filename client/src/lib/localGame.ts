import type { Card, CardRank, Faction, GameStateSnapshot, PlayerState } from "@shared/gameTypes";
import { ACTION_CARDS, CARD_RANKS, CARD_SUITS, CHAOS_CARDS, CORE_CARDS, DEFAULT_RULES, INITIAL_HAND_SIZE, RIFT_CARDS } from "@shared/gameTypes";

export type LocalSession = { state: GameStateSnapshot; hands: Record<number, Card[]> };
const id = () => `local-${Math.random().toString(36).slice(2)}-${Date.now()}`;
const shuffle = <T,>(items: T[]) => { const copy = [...items]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

export function createLocalDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of CARD_SUITS) for (const rank of CARD_RANKS) for (let i = 0; i < 2; i++) deck.push({ id: id(), type: "node", suit, rank, category: "NODE" });
  for (const suit of CARD_SUITS) for (const actionType of ACTION_CARDS) for (let i = 0; i < 2; i++) deck.push({ id: id(), type: "action", suit, actionType, category: "ACTION", chaosValue: 1 });
  for (const riftType of RIFT_CARDS) for (let i = 0; i < 8; i++) deck.push({ id: id(), type: "rift", riftType, category: "RIFT", chaosValue: 2 });
  for (const chaosType of CHAOS_CARDS) for (let i = 0; i < 8; i++) deck.push({ id: id(), type: "chaos", chaosType, category: "CHAOS", chaosValue: 3 });
  for (let i = 0; i < 16; i++) { const coreType = CORE_CARDS[i % CORE_CARDS.length]; deck.push({ id: id(), type: "core", coreType, category: "CORE", coreValue: coreType === "drain_core" ? -1 : 1 }); }
  return shuffle(deck);
}

function playable(card: Card, top: Card | null) {
  if (!top || card.type === "rift" || card.type === "chaos" || card.type === "core") return true;
  const color = card.suit && top.suit && card.suit === top.suit;
  const rank = card.rank && top.rank && card.rank === top.rank;
  const ability = card.type !== "node" && top.type !== "node" && JSON.stringify(card).includes(card.actionType || card.riftType || card.chaosType || card.coreType || "") && (card.actionType || card.riftType || card.chaosType || card.coreType) === (top.actionType || top.riftType || top.chaosType || top.coreType);
  return Boolean(color || rank || ability);
}

function player(id: number, name: string, position: number): PlayerState { return { id, userId: id === 1 ? 1 : 100 + id, position, handCount: INITIAL_HAND_SIZE, core: DEFAULT_RULES.coreStartingValue, lastStand: false, isKnockedOut: false, connected: true, score: 0, displayName: name }; }

export function createLocalSession(): LocalSession {
  const deck = createLocalDeck(); const hands: Record<number, Card[]> = {};
  for (const p of [1, 2, 3, 4]) hands[p] = Array.from({ length: INITIAL_HAND_SIZE }, () => deck.pop()!).filter(Boolean);
  let top = deck.pop()!; while (top.type !== "node" && deck.length) { deck.unshift(top); top = deck.pop()!; }
  const players = [player(1, "You", 0), player(2, "Nova", 1), player(3, "Rex", 2), player(4, "Iris", 3)];
  const state: GameStateSnapshot = { gameId: 1, status: "in_progress", currentPlayerIndex: 0, currentPlayerId: 1, direction: "clockwise", drawPileCount: deck.length, discardPileTop: top, players, winner: null, updatedAt: Date.now(), rules: DEFAULT_RULES, chaosLevel: 0, chaosBreakCount: 0, gameMode: "CLASSIC_CHAOS", initialCore: DEFAULT_RULES.coreStartingValue, specialDiscardPile: [] };
  return { state: { ...state, __localDeck: deck } as GameStateSnapshot & { __localDeck: Card[] }, hands };
}

function clone(session: LocalSession): LocalSession { const state = { ...session.state, players: session.state.players.map(p => ({ ...p })), specialDiscardPile: [...(session.state.specialDiscardPile || [])] } as GameStateSnapshot & { __localDeck?: Card[] }; return { state, hands: Object.fromEntries(Object.entries(session.hands).map(([k, v]) => [k, [...v]])) }; }
function deckOf(session: LocalSession) { return ((session.state as GameStateSnapshot & { __localDeck?: Card[] }).__localDeck ||= []); }
function advanceBots(session: LocalSession) { let guard = 0; while (session.state.currentPlayerIndex !== 0 && !session.state.winner && guard++ < 20) { const p = session.state.players[session.state.currentPlayerIndex]; const hand = session.hands[p.id] || []; const card = hand.find(c => playable(c, session.state.discardPileTop)); if (card) { hand.splice(hand.indexOf(card), 1); session.state.discardPileTop = card; session.state.chaosLevel = Math.min(10, session.state.chaosLevel + (card.chaosValue || 0)); } else { const drawn = deckOf(session).pop(); if (drawn) hand.push(drawn); } p.handCount = hand.length; if (!hand.length) { session.state.winner = p.id; session.state.status = "finished"; break; } session.state.currentPlayerIndex = (session.state.currentPlayerIndex + 1) % session.state.players.length; session.state.currentPlayerId = session.state.players[session.state.currentPlayerIndex].id; } }

export function localDraw(session: LocalSession) { const next = clone(session); const p = next.state.players[0]; const card = deckOf(next).pop(); if (card) next.hands[p.id].push(card); p.handCount = next.hands[p.id].length; next.state.drawPileCount = deckOf(next).length; next.state.currentPlayerIndex = 1; next.state.currentPlayerId = 2; advanceBots(next); return next; }
export function localPlay(session: LocalSession, cardId: string) { const next = clone(session); const p = next.state.players[0]; const hand = next.hands[p.id]; const index = hand.findIndex(c => c.id === cardId); if (index < 0 || !playable(hand[index], next.state.discardPileTop)) return session; const card = hand.splice(index, 1)[0]; next.state.discardPileTop = card; next.state.specialDiscardPile = card.type === "rift" || card.type === "chaos" || card.type === "core" ? [...(next.state.specialDiscardPile || []), card] : next.state.specialDiscardPile; next.state.chaosLevel = Math.min(10, next.state.chaosLevel + (card.chaosValue || 0)); p.handCount = hand.length; if (!hand.length) { next.state.winner = 1; next.state.status = "finished"; return next; } next.state.currentPlayerIndex = 1; next.state.currentPlayerId = 2; advanceBots(next); next.state.drawPileCount = deckOf(next).length; return next; }
export function localPlayable(card: Card, top: Card | null) { return playable(card, top); }
