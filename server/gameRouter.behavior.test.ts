import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({
  rooms: [] as any[], games: [] as any[], players: [] as any[], hands: [] as any[], states: [] as any[], nextRoom: 1, nextGame: 1, nextPlayer: 1, nextHand: 1, emptyGameInsertId: false,
}));

vi.mock("./db", () => ({
  createRoom: async (name: string, roomCode: string, createdBy: number, isPublic: boolean, scoringEnabled: boolean, ruleConfig: unknown) => { const room = { id: store.nextRoom++, name, roomCode, createdBy, isPublic, scoringEnabled, ruleConfig: JSON.stringify(ruleConfig), status: "waiting", maxPlayers: 8 }; store.rooms.push(room); return room; },
  getRoomByCode: async (code: string) => store.rooms.find(room => room.roomCode === code) ?? null,
  getRoomById: async (id: number) => store.rooms.find(room => room.id === id) ?? null,
  getPublicRooms: async () => store.rooms,
  updateRoom: async (id: number, patch: any) => { const room = store.rooms.find(item => item.id === id); if (room) Object.assign(room, patch); return room; },
  deleteRoom: async () => undefined,
  createGame: async (roomId: number) => { const game = { id: store.nextGame++, roomId, status: "not_started", currentPlayerIndex: 0, direction: "clockwise" }; store.games.push(game); return store.emptyGameInsertId ? {} : { insertId: game.id }; },
  getGameByRoomId: async (roomId: number) => [...store.games].reverse().find(game => game.roomId === roomId) ?? null,
  getGameById: async (id: number) => store.games.find(game => game.id === id) ?? null,
  createPlayer: async (gameId: number, userId: number, position: number) => { const player = { id: store.nextPlayer++, gameId, userId, position, displayName: `P${userId}`, handCount: 0, isKnockedOut: false, score: 0 }; store.players.push(player); return { insertId: player.id }; },
  getPlayersByGameId: async (gameId: number) => store.players.filter(player => player.gameId === gameId),
  setLobbyPlayerReady: async (roomId: number, userId: number, ready: boolean) => { const game = store.games.find(item => item.roomId === roomId); const player = store.players.find(item => item.gameId === game?.id && item.userId === userId); if (player) player.isReady = ready; return player ?? null; },
  getPlayerById: async (id: number) => store.players.find(player => player.id === id) ?? null,
  updatePlayer: async (id: number, patch: any) => { const player = store.players.find(item => item.id === id); if (player) Object.assign(player, patch); return player; },
  removePlayer: async () => undefined,
  createHand: async (playerId: number, gameId: number, cards: unknown) => { const hand = { id: store.nextHand++, playerId, gameId, cards: JSON.stringify(cards) }; store.hands.push(hand); return hand; },
  getHandByPlayerId: async (playerId: number) => store.hands.find(hand => hand.playerId === playerId) ?? null,
  updateHand: async (playerId: number, cards: unknown) => { const hand = store.hands.find(item => item.playerId === playerId); if (hand) hand.cards = JSON.stringify(cards); return hand; },
  getGameState: async (gameId: number) => store.states.find(item => item.gameId === gameId) ?? null,
  saveGameState: async (gameId: number, state: any) => { const existing = store.states.find(item => item.gameId === gameId); if (existing) existing.state = state; else store.states.push({ gameId, state }); return state; },
  updateGameState: async () => undefined,
  logGameAction: async () => undefined,
  createLobbyMessage: async () => undefined,
  getLobbyMessages: async () => [],
  recordPlayerResult: async () => undefined,
}));

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function context(id: number): TrpcContext {
  return { user: { id, openId: `behavior-${id}`, name: `P${id}`, displayName: `P${id}`, email: null, loginMethod: "guest", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() }, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: {} as TrpcContext["res"] };
}

beforeEach(() => { store.rooms.length = 0; store.games.length = 0; store.players.length = 0; store.hands.length = 0; store.states.length = 0; store.nextRoom = 1; store.nextGame = 1; store.nextPlayer = 1; store.nextHand = 1; store.emptyGameInsertId = false; });

describe("CHAOS DECK multiplayer behavior", () => {
  it("creates a waiting room for an authenticated host", async () => {
    const host = appRouter.createCaller(context(1));
    const created = await host.game.createRoom({ name: "Authenticated Lobby", isPublic: true, scoringEnabled: false });
    expect(created.success).toBe(true);
    expect(created.roomCode).toMatch(/^[A-Z0-9_-]{6}$/);
    expect(created.room?.createdBy).toBe(1);
    expect(store.rooms).toHaveLength(1);
    expect(store.players).toHaveLength(1);
  });

  it("creates, joins, starts, draws and plays a Chaos card server-side", async () => {
    const host = appRouter.createCaller(context(1));
    const guest = appRouter.createCaller(context(2));
    const created = await host.game.createRoom({ name: "Behavior Arena", isPublic: true, scoringEnabled: false });
    expect(created.success).toBe(true);
    const roomCode = created.roomCode!;
    const joined = await guest.game.joinRoom({ roomCode });
    expect(joined.success).toBe(true);
    const ready = await guest.game.setPlayerReady({ roomId: created.room!.id, ready: true });
    expect(ready.success).toBe(true);
    store.emptyGameInsertId = true;
    const started = await host.game.startGame({ roomId: created.room!.id });
    expect(started.success).toBe(true);
    expect(started.gameState?.players).toHaveLength(2);
    for (const player of started.gameState?.players ?? []) {
      const hand = store.hands.find(item => item.playerId === player.id);
      expect(hand).toBeDefined();
      expect(JSON.parse(hand!.cards)).toHaveLength(10);
      expect(player.handCount).toBe(10);
    }

    const gameId = started.gameId!;
    const persistedState = store.states.find(item => item.gameId === gameId)!;
    persistedState.state.discardPile = [{ id: "top-chaos", type: "chaos", chaosType: "fracture", category: "CHAOS", chaosValue: 3 }];
    persistedState.state.discardPileTop = persistedState.state.discardPile[0];
    const hostPlayerId = started.gameState!.players[0]!.id;
    const guestPlayerId = started.gameState!.players[1]!.id;
    const hostHand = store.hands.find(hand => hand.playerId === hostPlayerId)!;
    hostHand.cards = JSON.stringify([{ id: "host-chaos", type: "chaos", chaosType: "fracture", category: "CHAOS", chaosValue: 3 }]);
    const guestHand = store.hands.find(hand => hand.playerId === guestPlayerId)!;
    guestHand.cards = JSON.stringify([{ id: "guest-chaos", type: "chaos", chaosType: "stormfront", category: "CHAOS", chaosValue: 3 }, { id: "guest-node", type: "node", suit: "ember", rank: "1", category: "NODE" }]);

    const drawn = await host.game.drawCard({ gameId, playerId: hostPlayerId });
    expect(drawn.success).toBe(true);
    const played = await guest.game.playCard({ gameId, playerId: guestPlayerId, cardId: "guest-chaos" });
    expect(played.success).toBe(true);
    expect(played.gameState?.chaosLevel).toBe(3);
    expect(played.gameState?.currentPlayerId).toBe(hostPlayerId);
    expect(gameId).toBeGreaterThan(0);
  });

  it("applica SURGE e BLACKOUT esclusivamente agli avversari", async () => {
    const host = appRouter.createCaller(context(1));
    const guest = appRouter.createCaller(context(2));
    const created = await host.game.createRoom({ name: "Ability Effects", isPublic: true, scoringEnabled: false });
    await guest.game.joinRoom({ roomCode: created.roomCode! });
    await guest.game.setPlayerReady({ roomId: created.room!.id, ready: true });
    const started = await host.game.startGame({ roomId: created.room!.id });
    const gameId = started.gameId!;
    const hostPlayerId = started.gameState!.players[0]!.id;
    const guestPlayerId = started.gameState!.players[1]!.id;
    const stateRecord = store.states.find(item => item.gameId === gameId)!;
    stateRecord.state.specialDiscardPile = [];
    expect(stateRecord.state.specialDiscardPile).toHaveLength(0);
    stateRecord.state.discardPile = [{ id: "top-ember", type: "node", suit: "ember", rank: "1", category: "NODE" }];
    stateRecord.state.currentPlayerIndex = 0;
    const hostHand = store.hands.find(hand => hand.playerId === hostPlayerId)!;
    const guestHand = store.hands.find(hand => hand.playerId === guestPlayerId)!;
    hostHand.cards = JSON.stringify([{ id: "surge", type: "action", suit: "ember", actionType: "surge", category: "ACTION", chaosValue: 1 }, { id: "host-filler", type: "node", suit: "tide", rank: "2", category: "NODE" }]);
    guestHand.cards = JSON.stringify([{ id: "guest-filler", type: "node", suit: "tide", rank: "2", category: "NODE" }]);
    const surge = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "surge" });
    expect(surge.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(2);
    expect(JSON.parse(hostHand.cards)).toHaveLength(1);

    stateRecord.state.currentPlayerIndex = 0;
    stateRecord.state.discardPile = [{ id: "top-tide", type: "node", suit: "tide", rank: "2", category: "NODE" }];
    hostHand.cards = JSON.stringify([{ id: "blackout", type: "action", suit: "tide", actionType: "blackout", category: "ACTION", chaosValue: 1 }, { id: "host-a", type: "node", suit: "ember", rank: "3", category: "NODE" }, { id: "host-b", type: "node", suit: "void", rank: "4", category: "NODE" }]);
    const guestCountBefore = JSON.parse(guestHand.cards).length;
    const hostCountBeforeBlackout = JSON.parse(hostHand.cards).length;
    const blackout = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "blackout" });
    expect(blackout.success).toBe(true);
    expect(JSON.parse(hostHand.cards)).toHaveLength(hostCountBeforeBlackout - 1);
    expect(JSON.parse(guestHand.cards)).toHaveLength(guestCountBefore - 1);
    expect(stateRecord.state.discardPile.some((card: any) => card.id === "host-a" || card.id === "host-b")).toBe(false);
    const remainingAfterBlackout = JSON.parse(hostHand.cards) as any[];
    expect(remainingAfterBlackout).toHaveLength(2);
    expect(remainingAfterBlackout.map((card: any) => card.id)).toEqual(expect.arrayContaining(["host-a", "host-b"]));
    expect(stateRecord.state.specialDiscardPile.some((card: any) => card.id === "blackout" || card.id === "host-a" || card.id === "host-b")).toBe(false);

    stateRecord.state.currentPlayerIndex = 0;
    stateRecord.state.direction = "clockwise";
    stateRecord.state.discardPile = [{ id: "top-action", type: "action", suit: "ember", actionType: "surge", category: "ACTION", chaosValue: 1 }];
    hostHand.cards = JSON.stringify([{ id: "seal", type: "action", suit: "tide", actionType: "seal", category: "ACTION", chaosValue: 1 }, { id: "seal-filler", type: "node", suit: "void", rank: "5", category: "NODE" }]);
    stateRecord.state.discardPile = [{ id: "top-action", type: "action", suit: "tide", actionType: "seal", category: "ACTION", chaosValue: 1 }];
    const seal = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "seal" });
    expect(seal.success).toBe(true);
    expect(seal.gameState?.currentPlayerId).toBe(hostPlayerId);

    stateRecord.state.currentPlayerIndex = 0;
    stateRecord.state.direction = "clockwise";
    stateRecord.state.discardPile = [{ id: "top-rift", type: "rift", riftType: "echo", category: "RIFT", chaosValue: 2 }];
    hostHand.cards = JSON.stringify([{ id: "phase", type: "rift", riftType: "phase_shift", category: "RIFT", chaosValue: 2 }, { id: "phase-filler", type: "node", suit: "void", rank: "6", category: "NODE" }]);
    const guestCountBeforePhase = JSON.parse(guestHand.cards).length;
    const phase = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "phase" });
    expect(phase.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(guestCountBeforePhase + 1);
    expect(phase.gameState?.direction).toBe("counterclockwise");
    expect(stateRecord.state.specialDiscardPile.at(-1)?.id).toBe("phase");
    expect(stateRecord.state.specialDiscardPile.every((card: any) => ["rift", "chaos", "core"].includes(card.type))).toBe(true);
    expect(stateRecord.state.discardPile.some((card: any) => card.id === "phase")).toBe(false);

    const resetHands = (hostCard: any, guestCards: any[] = [{ id: "guest", type: "node", suit: "tide", rank: "2", category: "NODE" }]) => {
      hostHand.cards = JSON.stringify([hostCard, { id: "filler", type: "node", suit: "void", rank: "8", category: "NODE" }]);
      guestHand.cards = JSON.stringify(guestCards);
      stateRecord.state.status = "in_progress";
      stateRecord.state.winner = null;
      stateRecord.state.currentPlayerIndex = 0;
      stateRecord.state.direction = "clockwise";
      stateRecord.state.activeEvent = undefined;
      stateRecord.state.chaosLevel = 0;
      stateRecord.state.chaosBreakPending = false;
      stateRecord.state.players.forEach((p: any) => { p.isKnockedOut = false; p.left = false; });
      stateRecord.state.discardPile = [{ ...hostCard, id: "category-top" }];
    };

    resetHands({ id: "flux", type: "action", suit: "storm", actionType: "flux", category: "ACTION", chaosValue: 1 });
    const flux = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "flux" });
    expect(flux.success).toBe(true);
    expect(flux.gameState?.direction).toBe("counterclockwise");

    resetHands({ id: "purge", type: "action", suit: "void", actionType: "purge", category: "ACTION", chaosValue: 1 });
    const purgeBefore = JSON.parse(guestHand.cards).length;
    const purge = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "purge" });
    expect(purge.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(purgeBefore + 2);

    resetHands({ id: "echo", type: "rift", riftType: "echo", category: "RIFT", chaosValue: 2 });
    const echo = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "echo" });
    expect(echo.success).toBe(true);
    expect(echo.gameState?.activeEvent).toBe("ECHO");

    resetHands({ id: "gravity", type: "rift", riftType: "gravity_well", category: "RIFT", chaosValue: 2 });
    const gravityGuestBefore = JSON.parse(guestHand.cards).length;
    const gravityHostBefore = JSON.parse(hostHand.cards).length;
    const gravity = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "gravity" });
    expect(gravity.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(gravityGuestBefore + 1);
    expect(JSON.parse(hostHand.cards)).toHaveLength(gravityHostBefore - 1);

    resetHands({ id: "mirror", type: "rift", riftType: "mirror", category: "RIFT", chaosValue: 2 }, [{ id: "guest-token", type: "node", suit: "tide", rank: "2", category: "NODE" }]);
    const mirror = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "mirror" });
    expect(mirror.success).toBe(true);
    expect(JSON.parse(hostHand.cards).map((card: any) => card.id)).toContain("guest-token");
    expect(JSON.parse(guestHand.cards).map((card: any) => card.id)).toContain("filler");

    resetHands({ id: "fracture", type: "chaos", chaosType: "fracture", category: "CHAOS", chaosValue: 3 });
    const fractureBefore = JSON.parse(guestHand.cards).length;
    const fracture = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "fracture" });
    expect(fracture.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(fractureBefore + 1);

    resetHands({ id: "stormfront", type: "chaos", chaosType: "stormfront", category: "CHAOS", chaosValue: 3 });
    const stormfrontBefore = JSON.parse(guestHand.cards).length;
    const stormfront = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "stormfront" });
    expect(stormfront.success).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(stormfrontBefore + 1);

    resetHands({ id: "void-call", type: "chaos", chaosType: "void_call", category: "CHAOS", chaosValue: 3 });
    stateRecord.state.players.find((p: any) => p.id === guestPlayerId).core = 3;
    const voidCall = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "void-call" });
    expect(voidCall.success).toBe(true);
    expect(voidCall.gameState?.players.find((p: any) => p.id === guestPlayerId)?.core).toBe(2);

    resetHands({ id: "wildfire", type: "chaos", chaosType: "wildfire", category: "CHAOS", chaosValue: 3 });
    stateRecord.state.discardPile.unshift({ id: "recyclable", type: "node", suit: "ember", rank: "4", category: "NODE" });
    const wildfire = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "wildfire" });
    expect(wildfire.success).toBe(true);
    expect(stateRecord.state.discardPile).toHaveLength(1);
    expect(stateRecord.state.drawPile.some((card: any) => card.id === "recyclable")).toBe(true);

    resetHands({ id: "repair", type: "core", coreType: "repair_core", category: "CORE", coreValue: 1 });
    stateRecord.state.players.find((p: any) => p.id === hostPlayerId).core = 2;
    const repair = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "repair" });
    expect(repair.success).toBe(true);
    expect(repair.gameState?.players.find((p: any) => p.id === hostPlayerId)?.core).toBe(3);

    resetHands({ id: "drain", type: "core", coreType: "drain_core", category: "CORE", coreValue: -1 });
    stateRecord.state.players.find((p: any) => p.id === hostPlayerId).core = 2;
    stateRecord.state.players.find((p: any) => p.id === guestPlayerId).core = 3;
    const drain = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "drain" });
    expect(drain.success).toBe(true);
    expect(drain.gameState?.players.find((p: any) => p.id === guestPlayerId)?.core).toBe(2);
    expect(drain.gameState?.players.find((p: any) => p.id === hostPlayerId)?.core).toBe(3);

    resetHands({ id: "overclock", type: "core", coreType: "overclock", category: "CORE", coreValue: 1 });
    stateRecord.state.players.find((p: any) => p.id === hostPlayerId).core = 2;
    stateRecord.state.chaosLevel = 0;
    const overclock = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "overclock" });
    expect(overclock.success).toBe(true);
    expect(overclock.gameState?.players.find((p: any) => p.id === hostPlayerId)?.core).toBe(3);
    expect(overclock.gameState?.chaosLevel).toBe(2);
  });

  it("assegna la vittoria all’ultimo superstite e salta gli eliminati con più giocatori", async () => {
    const host = appRouter.createCaller(context(1));
    const guest = appRouter.createCaller(context(2));
    const created = await host.game.createRoom({ name: "Elimination Rules", isPublic: true, scoringEnabled: false });
    await guest.game.joinRoom({ roomCode: created.roomCode! });
    await guest.game.setPlayerReady({ roomId: created.room!.id, ready: true });
    const started = await host.game.startGame({ roomId: created.room!.id });
    const gameId = started.gameId!;
    const hostPlayerId = started.gameState!.players[0]!.id;
    const guestPlayerId = started.gameState!.players[1]!.id;
    const stateRecord = store.states.find(item => item.gameId === gameId)!;
    const hostPlayer = stateRecord.state.players.find((p: any) => p.id === hostPlayerId)!;
    const guestPlayer = stateRecord.state.players.find((p: any) => p.id === guestPlayerId)!;
    const hostHand = store.hands.find(hand => hand.playerId === hostPlayerId)!;
    const guestHand = store.hands.find(hand => hand.playerId === guestPlayerId)!;
    stateRecord.state.currentPlayerIndex = 0;
    stateRecord.state.discardPile = [{ id: "top", type: "node", suit: "ember", rank: "1", category: "NODE" }];
    hostPlayer.core = 2;
    guestPlayer.core = 1;
    hostHand.cards = JSON.stringify([{ id: "drain-win", type: "core", coreType: "drain_core", category: "CORE", coreValue: -1 }, { id: "host-filler", type: "node", suit: "ember", rank: "2", category: "NODE" }]);
    guestHand.cards = JSON.stringify([{ id: "guest-filler", type: "node", suit: "tide", rank: "2", category: "NODE" }]);
    const finished = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "drain-win" });
    expect(finished.success).toBe(true);
    expect(finished.gameState?.status).toBe("finished");
    expect(finished.gameState?.winner).toBe(hostPlayerId);
    expect(finished.gameState?.players.find((p: any) => p.id === guestPlayerId)?.isKnockedOut).toBe(true);

    const third = appRouter.createCaller(context(3));
    const createdThree = await host.game.createRoom({ name: "Elimination Continue", isPublic: true, scoringEnabled: false });
    await guest.game.joinRoom({ roomCode: createdThree.roomCode! });
    await third.game.joinRoom({ roomCode: createdThree.roomCode! });
    await guest.game.setPlayerReady({ roomId: createdThree.room!.id, ready: true });
    await third.game.setPlayerReady({ roomId: createdThree.room!.id, ready: true });
    const startedThree = await host.game.startGame({ roomId: createdThree.room!.id });
    const gameThreeId = startedThree.gameId!;
    const stateThree = store.states.find(item => item.gameId === gameThreeId)!;
    const hostThreeId = startedThree.gameState!.players[0]!.id;
    const guestThreeId = startedThree.gameState!.players[1]!.id;
    const thirdId = startedThree.gameState!.players[2]!.id;
    const hostThreeHand = store.hands.find(hand => hand.playerId === hostThreeId)!;
    stateThree.state.currentPlayerIndex = 0;
    stateThree.state.discardPile = [{ id: "top-three", type: "node", suit: "ember", rank: "1", category: "NODE" }];
    stateThree.state.players.find((p: any) => p.id === guestThreeId).core = 1;
    hostThreeHand.cards = JSON.stringify([{ id: "drain-three", type: "core", coreType: "drain_core", category: "CORE", coreValue: -1 }, { id: "host-three-filler", type: "node", suit: "ember", rank: "2", category: "NODE" }]);
    const continued = await host.game.playCard({ gameId: gameThreeId, playerId: hostThreeId, cardId: "drain-three" });
    expect(continued.success).toBe(true);
    expect(continued.gameState?.status).toBe("in_progress");
    expect(continued.gameState?.winner).toBeNull();
    expect(continued.gameState?.players.find((p: any) => p.id === guestThreeId)?.isKnockedOut).toBe(true);
    expect(continued.gameState?.currentPlayerId).toBe(thirdId);
  });

  it("risolve il Chaos Break sulla carta successiva e resetta il meter", async () => {
    const host = appRouter.createCaller(context(1));
    const guest = appRouter.createCaller(context(2));
    const created = await host.game.createRoom({ name: "Chaos Break Rules", isPublic: true, scoringEnabled: false });
    await guest.game.joinRoom({ roomCode: created.roomCode! });
    await guest.game.setPlayerReady({ roomId: created.room!.id, ready: true });
    const started = await host.game.startGame({ roomId: created.room!.id });
    const gameId = started.gameId!;
    const hostPlayerId = started.gameState!.players[0]!.id;
    const guestPlayerId = started.gameState!.players[1]!.id;
    const stateRecord = store.states.find(item => item.gameId === gameId)!;
    const hostPlayer = stateRecord.state.players.find((p: any) => p.id === hostPlayerId)!;
    const guestPlayer = stateRecord.state.players.find((p: any) => p.id === guestPlayerId)!;
    const hostHand = store.hands.find(hand => hand.playerId === hostPlayerId)!;
    const guestHand = store.hands.find(hand => hand.playerId === guestPlayerId)!;
    stateRecord.state.discardPile = [{ id: "break-top", type: "node", suit: "ember", rank: "1", category: "NODE" }];
    stateRecord.state.discardPileTop = stateRecord.state.discardPile[0];
    stateRecord.state.currentPlayerIndex = 0;
    stateRecord.state.chaosLevel = 9;
    stateRecord.state.chaosBreakPending = false;
    hostHand.cards = JSON.stringify([
      { id: "arm-break", type: "action", suit: "ember", actionType: "flux", category: "ACTION", chaosValue: 1 },
      { id: "break-node", type: "node", suit: "ember", rank: "2", category: "NODE", chaosValue: 1 },
      { id: "other-ember", type: "node", suit: "ember", rank: "3", category: "NODE", chaosValue: 1 },
    ]);
    guestHand.cards = JSON.stringify([{ id: "guest-filler", type: "node", suit: "tide", rank: "2", category: "NODE" }]);
    hostPlayer.handCount = 3;
    guestPlayer.handCount = 1;
    const armed = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "arm-break" });
    expect(armed.success).toBe(true);
    expect(armed.gameState?.chaosLevel).toBe(10);
    expect(armed.gameState?.chaosBreakPending).toBe(true);
    expect(JSON.parse(guestHand.cards)).toHaveLength(1);

    stateRecord.state.currentPlayerIndex = 0;
    const resolved = await host.game.playCard({ gameId, playerId: hostPlayerId, cardId: "break-node", targetPlayerId: guestPlayerId });
    expect(resolved.success).toBe(true);
    expect(resolved.gameState?.chaosLevel).toBe(0);
    expect(resolved.gameState?.chaosBreakPending).toBe(false);
    expect(JSON.parse(hostHand.cards).map((card: any) => card.id)).not.toContain("other-ember");
    expect(JSON.parse(guestHand.cards).map((card: any) => card.id)).toContain("other-ember");
    expect(guestPlayer.core).toBe(3);
  });
});
