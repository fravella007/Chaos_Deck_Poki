import { describe, expect, it } from "vitest";
import { createLocalDeck, createLocalSession, localDraw, localPlay, localPlayable } from "./localGame";

describe("local CrazyGames session", () => {
  it("creates the original 200-card deck and a four-player session", () => {
    expect(createLocalDeck()).toHaveLength(200);
    const session = createLocalSession();
    expect(session.state.status).toBe("in_progress");
    expect(session.state.players).toHaveLength(4);
    expect(session.hands[1]).toHaveLength(10);
  });

  it("draws locally without a network request", () => {
    const session = createLocalSession();
    const before = session.hands[1].length;
    const next = localDraw(session);
    expect(next.hands[1].length).toBe(before + 1);
    expect(next.state.currentPlayerId).toBe(1);
  });

  it("plays a valid local card and rejects an incompatible card", () => {
    const session = createLocalSession();
    const top = session.state.discardPileTop;
    const valid = session.hands[1].find(card => localPlayable(card, top));
    expect(valid).toBeDefined();
    const after = localPlay(session, valid!.id);
    expect(after.hands[1].some(card => card.id === valid!.id)).toBe(false);
    expect(after.state.currentPlayerId).toBe(1);
    const incompatible = session.hands[1].find(card => !localPlayable(card, top));
    if (incompatible) expect(localPlay(session, incompatible.id).hands[1].some(card => card.id === incompatible.id)).toBe(true);
  });
});
