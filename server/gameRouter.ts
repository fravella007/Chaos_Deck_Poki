/**
 * tRPC router for CHAOS DECK.
 * The server is authoritative: the draw pile, hands, turns and lobby rules
 * are persisted so every client sees the same game.
 */

import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import {
  createRoom,
  deleteRoom, getRoomByCode, getPublicRooms, getRoomById, updateRoom,
  createGame, getGameById, getGameByRoomId, createPlayer, getPlayersByGameId, getPlayerById,
  removePlayer, updateGameState, updatePlayer, createHand, getHandByPlayerId, updateHand,   createLobbyMessage, getLobbyMessages, setLobbyPlayerReady,

  getGameState as dbGetGameState, saveGameState, logGameAction,
} from "./db";
import {
  generateDeck, shuffleDeck, canPlayCard,
  calculateHandPoints, getLastStandingPlayerId,
} from "./gameLogic";
import {
  Card, Faction, GameStateSnapshot, PlayerState, RuleConfig, DEFAULT_RULES, CHAOS_BREAK_THRESHOLD, INITIAL_HAND_SIZE, MAX_PLAYERS, POINTS_PER_KNOCKOUT,
} from "@shared/gameTypes";
import { nanoid } from "nanoid";
import { sanitizeLobbyMessage } from "./contentFilter";
import { recordPlayerResult } from "./db";

const ruleSchema = z.object({ chaosBreakEnabled:z.boolean().default(true), coreEnabled:z.boolean().default(true), coreStartingValue:z.number().int().min(1).max(9).default(3), lastStandThreshold:z.number().int().min(1).max(3).default(1), drawUntilPlayable:z.boolean().default(false), scoringEnabled:z.boolean().default(false), winningScore:z.number().int().min(100).max(2000).default(500), turnTimerEnabled:z.boolean().default(false), turnTimeSeconds:z.number().int().min(5).max(300).default(30) });
type InternalState = GameStateSnapshot & { drawPile: Card[]; discardPile: Card[]; specialDiscardPile: Card[] };
function normalizeRules(input?: Partial<RuleConfig> | null): RuleConfig { return { ...DEFAULT_RULES, ...(input ?? {}) }; }
function parseRules(raw: string | null | undefined, scoringEnabled?: boolean): RuleConfig { try { const parsed=raw?JSON.parse(raw):{}; return normalizeRules({...parsed, ...(scoringEnabled===undefined?{}:{scoringEnabled})}); } catch { return normalizeRules({scoringEnabled:scoringEnabled ?? DEFAULT_RULES.scoringEnabled}); } }
function publicState(state: InternalState): GameStateSnapshot { const {drawPile:_draw,discardPile:_discard,...rest}=state; return {...rest, specialDiscardPile: state.specialDiscardPile ?? [], currentPlayerId: state.players[state.currentPlayerIndex]?.id, players: state.players.map(p=>({...p,connected:!p.left})), serverNowAt:Date.now(), drawPileCount:state.drawPile.length, discardPileTop:state.discardPile.at(-1) ?? null}; }
async function loadState(gameId:number):Promise<InternalState|null>{const record=await dbGetGameState(gameId);if(!record)return null;const state=record.state as InternalState;state.chaosLevel??=0;state.chaosBreakCount??=0;state.initialCore??=state.rules?.coreStartingValue??DEFAULT_RULES.coreStartingValue;state.gameMode??="CLASSIC_CHAOS";state.specialDiscardPile??=[];const profiles=await getPlayersByGameId(gameId);const names=new Map(profiles.map(p=>[p.id,p.displayName]));state.players=state.players.map(p=>({...p,displayName:p.displayName||names.get(p.id)||`Giocatore #${p.userId}`,connected:!p.left,core:p.core??state.initialCore,lastStand:p.lastStand??false}));return state;}
async function saveState(state:InternalState){state.drawPileCount=state.drawPile.length;state.discardPileTop=state.discardPile.at(-1)??null;if(state.status==="in_progress")state.turnDeadlineAt=state.rules.turnTimerEnabled?Date.now()+state.rules.turnTimeSeconds*1000:undefined;state.updatedAt=Date.now();await saveGameState(state.gameId,state);}
function nextIndex(state:InternalState,from=state.currentPlayerIndex,steps=1){let idx=from;for(let i=0;i<steps;i++){let guard=0;do{idx=state.direction==="clockwise"?(idx+1)%state.players.length:(idx-1+state.players.length)%state.players.length;guard++;}while((state.players[idx]?.isKnockedOut||state.players[idx]?.left)&&guard<=state.players.length+1);}return idx;}
function livingPlayers(state:InternalState){return state.players.filter(p=>!p.isKnockedOut&&!p.left);}
async function finishGame(state:InternalState,winnerId:number,reason:string){const game=await getGameById(state.gameId);const room=game?await getRoomById(game.roomId):null;for(const player of state.players)await recordPlayerResult(player.userId,player.id===winnerId,state.gameId,room?.name,player.score);state.winner=winnerId;state.status="finished";await saveState(state);await updateGameState(state.gameId,{status:"finished",winner:winnerId});if(game)await updateRoom(game.roomId,{status:"waiting"});await logGameAction(state.gameId,winnerId,"game_won",{reason});}
async function finishIfLastStanding(state:InternalState,actorId?:number){const alive=livingPlayers(state);if(alive.length!==1)return false;await finishGame(state,alive[0].id,"last_standing");return true;}
async function settleAfterElimination(state:InternalState){if(await finishIfLastStanding(state))return true;const current=state.players[state.currentPlayerIndex];if(current?.isKnockedOut||current?.left)state.currentPlayerIndex=nextIndex(state,state.currentPlayerIndex);return false;}
async function ensureHand(playerId: number, gameId: number, cards: Card[]) {
  const existing = await getHandByPlayerId(playerId);
  if (existing) await updateHand(playerId, cards);
  else await createHand(playerId, gameId, cards);
}

function drawFromPile(state: InternalState): Card | undefined {
  if (state.drawPile.length === 0 && state.discardPile.length > 1) {
    const top = state.discardPile.pop()!;
    state.drawPile = shuffleDeck(state.discardPile.splice(0));
    state.discardPile = [top];
  }
  return state.drawPile.pop();
}

async function drawMany(state: InternalState, playerId: number, count: number): Promise<Card[]> {
  const handRecord = await getHandByPlayerId(playerId);
  if (!handRecord) return [];
  const hand = JSON.parse(handRecord.cards) as Card[];
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    const card = drawFromPile(state);
    if (!card) break;
    drawn.push(card);
  }
  hand.push(...drawn);
  await updateHand(playerId, hand);
  const p = state.players.find(x => x.id === playerId);
  if (p) p.handCount = hand.length;
  return drawn;
}

async function resolveChaosBreak(state: InternalState, actor: PlayerState, card: Card, target: PlayerState) {
  if (card.type === "node" || card.type === "action") {
    const actorHandRecord = await getHandByPlayerId(actor.id);
    const targetHandRecord = await getHandByPlayerId(target.id);
    if (!actorHandRecord || !targetHandRecord || !card.suit) return "COLOR_TRANSFER" as const;
    const actorHand = JSON.parse(actorHandRecord.cards) as Card[];
    const targetHand = JSON.parse(targetHandRecord.cards) as Card[];
    const transferred = actorHand.filter(candidate => candidate.suit === card.suit);
    const remaining = actorHand.filter(candidate => candidate.suit !== card.suit);
    await updateHand(actor.id, remaining);
    await updateHand(target.id, [...targetHand, ...transferred]);
    actor.handCount = remaining.length;
    target.handCount = targetHand.length + transferred.length;
    return "COLOR_TRANSFER" as const;
  }
  if (card.type === "core") {
    actor.core += 2;
    return "CORE_SURGE" as const;
  }
  if (card.type === "chaos") {
    target.core = Math.max(0, target.core - 2);
    if (target.core === 0) {
      target.isKnockedOut = true;
      await updatePlayer(target.id, { isKnockedOut: true });
    }
    return "CORE_STRIKE" as const;
  }
  for (const opponent of livingPlayers(state)) {
    if (opponent.id === actor.id || opponent.core <= 0) continue;
    opponent.core -= 1;
    actor.core += 1;
    if (opponent.core === 0) {
      opponent.isKnockedOut = true;
      await updatePlayer(opponent.id, { isKnockedOut: true });
    }
  }
  return "CORE_SIPHON" as const;
}

async function advanceTurn(state: InternalState, steps = 1) {
  state.currentPlayerIndex = nextIndex(state, state.currentPlayerIndex, steps);
}

async function scoreWinner(state: InternalState, winnerId: number) {
  if (!state.rules.scoringEnabled) return;
  const winner = state.players.find(p => p.id === winnerId);
  if (!winner) return;
  let points = 0;
  for (const p of state.players) {
    if (p.id === winnerId || p.isKnockedOut) continue;
    const hand = await getHandByPlayerId(p.id);
    if (hand) points += calculateHandPoints(JSON.parse(hand.cards) as Card[]);
  }
  points += state.players.filter(p => p.isKnockedOut).length * POINTS_PER_KNOCKOUT;
  winner.score += points;
}

export const gameRouter = router({
  createRoom: protectedProcedure
    .input(z.object({
      name: z.string().min(1).max(100),
      isPublic: z.boolean().default(true),
      scoringEnabled: z.boolean().default(false),
    }))
    .mutation(async ({ ctx, input }) => {
      const roomCode = nanoid(6).toUpperCase();
      const rules = normalizeRules({ scoringEnabled: input.scoringEnabled });
      await createRoom(input.name, roomCode, ctx.user!.id, input.isPublic, input.scoringEnabled, rules);
      const room = await getRoomByCode(roomCode);
      if (!room) return { success: false, message: "Stanza non trovata dopo la creazione" };
      await createGame(room.id);
      const game = await getGameByRoomId(room.id);
      if (!game) return { success: false, message: "Impossibile inizializzare la partita" };
      await createPlayer(game.id, ctx.user!.id, 0);
      return { success: true, roomCode, room };
    }),

  getPublicRooms: publicProcedure.query(async () => {
    return { success: true, rooms: await getPublicRooms(20) };
  }),

  getLobbyMessages: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), afterId: z.number().int().nonnegative().default(0) }))
    .query(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room || room.status !== "waiting") return { success: true, messages: [] };
      const game = await getGameByRoomId(room.id);
      const players = game ? await getPlayersByGameId(game.id) : [];
      if (!players.some(player => player.userId === ctx.user!.id)) return { success: false, message: "Non fai parte di questa lobby", messages: [] };
      return { success: true, messages: await getLobbyMessages(room.id, input.afterId) };
    }),

  sendLobbyMessage: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), message: z.string().trim().min(1).max(500) }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room || room.status !== "waiting") return { success: false, message: "La chat è disponibile solo prima dell’avvio" };
      const game = await getGameByRoomId(room.id);
      const players = game ? await getPlayersByGameId(game.id) : [];
      if (!players.some(player => player.userId === ctx.user!.id)) return { success: false, message: "Non fai parte di questa lobby" };
      const sanitizedMessage = sanitizeLobbyMessage(input.message);
      if (!sanitizedMessage) return { success: false, message: "Il messaggio non può essere vuoto" };
      await createLobbyMessage(room.id, ctx.user!.id, sanitizedMessage);
      return { success: true, message: sanitizedMessage };
    }),

  getRoomByCode: publicProcedure
    .input(z.object({ roomCode: z.string().length(6) }))
    .query(async ({ input }) => {
      const room = await getRoomByCode(input.roomCode.toUpperCase());
      if (!room) return { success: false, message: "Stanza non trovata" };
      const dbGame = await getGameByRoomId(room.id);
      const playersList = dbGame ? await getPlayersByGameId(dbGame.id) : [];
      return {
        success: true,
        room,
        rules: parseRules(room.ruleConfig, room.scoringEnabled),
        game: dbGame,
        players: playersList,
      };
    }),

  deleteRoom: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room) return { success: false, message: "Stanza non trovata" };
      const isAdmin = ctx.user!.role === "admin";
      if (room.createdBy !== ctx.user!.id && !isAdmin) return { success: false, message: "Solo il creatore o un admin può eliminare la stanza" };
      if (room.status !== "waiting") return { success: false, message: "Non puoi eliminare una partita già iniziata" };
      await deleteRoom(input.roomId);
      return { success: true };
    }),
  updateRoomRules: protectedProcedure
    .input(z.object({
      roomId: z.number(),
      rules: ruleSchema,
      maxPlayers: z.number().int().min(2).max(8),
      isPublic: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room) return { success: false, message: "Stanza non trovata" };
      if (room.createdBy !== ctx.user!.id) return { success: false, message: "Solo l'host può modificare le regole" };
      if (room.status !== "waiting") return { success: false, message: "La partita è già iniziata" };
      await updateRoom(input.roomId, {
        maxPlayers: input.maxPlayers,
        isPublic: input.isPublic,
        scoringEnabled: input.rules.scoringEnabled,
        ruleConfig: JSON.stringify(input.rules),
      });
      return { success: true };
    }),

  joinRoom: protectedProcedure
    .input(z.object({ roomCode: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomByCode(input.roomCode.toUpperCase());
      if (!room) return { success: false, message: "Stanza non trovata" };

      let game = await getGameByRoomId(room.id);
      if (!game) {
        await createGame(room.id);
        game = await getGameByRoomId(room.id);
      }
      if (!game) return { success: false, message: "Errore creazione partita" };

      const existing = await getPlayersByGameId(game.id);
      const sameUserPlayers = existing.filter(p => p.userId === ctx.user!.id);
      const liveState = room.status === "playing" ? await loadState(game.id) : null;
      const leftPlayer = liveState?.players.find(p => p.userId === ctx.user!.id && p.left);
      if (sameUserPlayers.length > 0 && !leftPlayer) {
        for (const duplicate of sameUserPlayers.slice(1)) await removePlayer(duplicate.id);
        return { success: true, roomId: room.id, gameId: game.id };
      }
      if (room.status !== "waiting" && !leftPlayer) return { success: false, message: "La partita è già iniziata" };
      if (existing.length >= room.maxPlayers && sameUserPlayers.length === 0) return { success: false, message: "Stanza piena" };

      const position = leftPlayer?.position ?? sameUserPlayers[0]?.position ?? existing.length;
      const insertedPlayer = sameUserPlayers[0] ?? await createPlayer(game.id, ctx.user!.id, position);
      if (!leftPlayer) return { success: true, roomId: room.id, gameId: game.id };

      const refreshedPlayers = await getPlayersByGameId(game.id);
      const insertedId = Number((insertedPlayer as any)?.insertId || 0);
      const restored = refreshedPlayers.find(p => p.userId === ctx.user!.id) || (insertedId ? {
        id: insertedId, userId: ctx.user!.id, position, displayName: ctx.user!.displayName || ctx.user!.name || undefined,
      } : leftPlayer ? {
        id: leftPlayer.id, userId: ctx.user!.id, position, displayName: ctx.user!.displayName || ctx.user!.name || undefined,
      } : undefined);
      if (!restored) return { success: false, message: "Impossibile riassociare il giocatore" };

      if (leftPlayer && liveState) {
        const cards: Card[] = [];
        for (let i = 0; i < INITIAL_HAND_SIZE && liveState.drawPile.length > 0; i++) {
          const card = liveState.drawPile.pop();
          if (card) cards.push(card);
        }
        await ensureHand(restored.id, game.id, cards);
        leftPlayer.id = restored.id;
        leftPlayer.left = false;
        leftPlayer.isKnockedOut = false;
        leftPlayer.handCount = cards.length;
        leftPlayer.displayName = restored.displayName;
        liveState.drawPileCount = liveState.drawPile.length;
        liveState.updatedAt = Date.now();
        await saveState(liveState);
      }

      return { success: true, roomId: room.id, gameId: game.id };
    }),

  kickPlayer: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), playerId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room) return { success: false, message: "Stanza non trovata" };
      if (room.createdBy !== ctx.user!.id) return { success: false, message: "Solo l'host può espellere giocatori" };
      if (room.status !== "waiting") return { success: false, message: "La partita è già iniziata" };
      const player = await getPlayerById(input.playerId);
      const game = await getGameByRoomId(room.id);
      if (!player || !game || player.gameId !== game.id) return { success: false, message: "Giocatore non trovato nella stanza" };
      if (player.userId === room.createdBy) return { success: false, message: "L'host non può espellere se stesso" };
      await removePlayer(player.id);
      return { success: true };
    }),

  setPlayerReady: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), ready: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room || room.status !== "waiting") return { success: false, message: "La lobby non è più in attesa" };
      if (room.createdBy === ctx.user!.id) return { success: false, message: "L’host non deve premere Pronto" };
      const updated = await setLobbyPlayerReady(input.roomId, ctx.user!.id, input.ready);
      if (!updated) return { success: false, message: "Giocatore non presente nella lobby" };
      return { success: true, player: updated };
    }),

  leaveRoom: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId);
      if (!room) return { success: false, message: "Stanza non trovata" };
      if (room.status !== "waiting") return { success: false, message: "La lobby non è più in attesa" };
      const game = await getGameByRoomId(room.id);
      if (!game) return { success: false, message: "Partita non trovata" };
      const players = await getPlayersByGameId(game.id);
      const leaving = players.find(player => player.userId === ctx.user!.id);
      if (!leaving) return { success: false, message: "Non sei nella lobby" };

      await removePlayer(leaving.id);
      const remaining = players.filter(player => player.id !== leaving.id);
      if (remaining.length === 0) {
        await deleteRoom(room.id);
        return { success: true, closed: true, newHostId: null };
      }

      if (room.createdBy === ctx.user!.id) {
        const nextHost = [...remaining].sort((a, b) => a.id - b.id)[0];
        await updateRoom(room.id, { createdBy: nextHost.userId });
        await createLobbyMessage(room.id, null, `${nextHost.displayName || "Il giocatore successivo"} è il nuovo host della lobby.`, true);
        return { success: true, closed: false, newHostId: nextHost.userId };
      }
      return { success: true, closed: false, newHostId: room.createdBy };
    }),

  leaveGame: protectedProcedure
    .input(z.object({ gameId: z.number(), playerId: z.number(), keepInLobby: z.boolean().default(false) }))
    .mutation(async ({ ctx, input }) => {
      const state = await loadState(input.gameId);
      const game = await getGameById(input.gameId);
      const room = game ? await getRoomById(game.roomId) : undefined;
      const canLeaveFinished = state?.status === "finished";
      if (!state || (state.status !== "in_progress" && !canLeaveFinished)) return { success: false, message: "Partita non attiva" };
      const player = state.players.find(p => p.id === input.playerId);
      if (!player || player.userId !== ctx.user!.id) return { success: false, message: "Giocatore non autorizzato" };

      player.left = true;
      player.isKnockedOut = true;
      state.lastStandPlayerId = state.lastStandPlayerId === player.id ? undefined : state.lastStandPlayerId;
      if (!input.keepInLobby) {
        await removePlayer(player.id);
        if (room?.createdBy === ctx.user!.id) {
          const nextHost = state.players
            .filter(candidate => candidate.id !== player.id && !candidate.left && !candidate.isKnockedOut)
            .sort((a, b) => a.position - b.position)[0];
          if (nextHost) {
            await updateRoom(room.id, { createdBy: nextHost.userId });
            await createLobbyMessage(room.id, null, `${nextHost.displayName || "Il giocatore successivo"} è il nuovo host della lobby.`, true);
          }
        }
      }
      await logGameAction(state.gameId, player.id, "player_left", { keepInLobby: input.keepInLobby });

      if (state.players[state.currentPlayerIndex]?.id === player.id) {
        state.currentPlayerIndex = nextIndex(state, state.currentPlayerIndex);
      }
      if (state.status === "in_progress" && await finishIfLastStanding(state, player.id)) {
        return { success: true, gameState: publicState(state), winner: state.winner, returnToMenu: !input.keepInLobby };
      }
      await saveState(state);
      return { success: true, gameState: publicState(state), returnToMenu: !input.keepInLobby };
    }),

  startGame: protectedProcedure
    .input(z.object({ roomId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const room = await getRoomById(input.roomId); if (!room) return { success:false, message:"Stanza non trovata" };
      if (room.createdBy !== ctx.user!.id) return { success:false, message:"Solo l'host può avviare" };
      const roomPlayers = await getPlayersByGameId((await getGameByRoomId(room.id))?.id ?? 0);
      if (roomPlayers.length < 2 || roomPlayers.length > MAX_PLAYERS) return { success:false, message:"Servono da 2 a 8 giocatori" };
      const nonHostPlayers = roomPlayers.filter(player => player.userId !== room.createdBy);
      if (nonHostPlayers.some(player => !player.isReady)) return { success:false, message:"Tutti i giocatori devono premere Gioca prima dell’avvio" };
      const gameResult = await createGame(room.id);
      const insertedGameId = Number((gameResult as any)?.insertId ?? 0);
      const latestGame = insertedGameId ? null : await getGameByRoomId(room.id);
      const gameId = insertedGameId || Number(latestGame?.id ?? 0);
      if (!gameId) return { success:false, message:"Impossibile creare la partita: identificativo DB non disponibile" };
      const deck = shuffleDeck(generateDeck()); const hands: Record<number,Card[]> = {};
      const createdPlayers = [] as any[];
      for (let i=0;i<roomPlayers.length;i++) { const base=roomPlayers[i]; await createPlayer(gameId,base.userId,i); }
      const players = await getPlayersByGameId(gameId);
      for (const player of players) { const hand:Card[]=[]; for(let i=0;i<INITIAL_HAND_SIZE;i++){const card=deck.pop();if(card)hand.push(card);} hands[player.id]=hand; await ensureHand(player.id,gameId,hand); await updatePlayer(player.id,{handCount:hand.length,isKnockedOut:false,score:0}); }
      let top=deck.pop()!; while(top.type!=="node" && deck.length){deck.unshift(top);top=deck.pop()!;}
      const rules=parseRules(room.ruleConfig,room.scoringEnabled); const state:InternalState={gameId,status:"in_progress",currentPlayerIndex:0,currentPlayerId:players[0]?.id,direction:"clockwise",drawPile:deck,discardPile:[top],specialDiscardPile:[],drawPileCount:deck.length,discardPileTop:top,players:players.map((p,i)=>({id:p.id,userId:p.userId,position:i,handCount:hands[p.id]?.length??0,isKnockedOut:false,core:rules.coreStartingValue,lastStand:false,connected:true,score:0,displayName:p.displayName})),winner:null,updatedAt:Date.now(),rules,chaosLevel:0,chaosBreakCount:0,gameMode:"CLASSIC_CHAOS",initialCore:rules.coreStartingValue};
      await saveGameState(gameId,state); await updateGameState(gameId,{status:"in_progress"}); await updateRoom(room.id,{status:"playing"}); return {success:true,gameId,gameState:publicState(state)};
    }),

  getGameState: publicProcedure.input(z.object({ gameId:z.number() })).query(async ({input})=>{const state=await loadState(input.gameId);return state?{success:true,gameState:publicState(state)}:{success:false,message:"Partita non trovata"};}),
  getPlayerHand: protectedProcedure.input(z.object({playerId:z.number()})).query(async ({ctx,input})=>{const player=await getPlayerById(input.playerId);if(!player||player.userId!==ctx.user!.id)return {success:false,cards:[]};const hand=await getHandByPlayerId(input.playerId);return {success:true,cards:hand?JSON.parse(hand.cards) as Card[]:[]};}),

  playCard: protectedProcedure.input(z.object({gameId:z.number(),playerId:z.number(),cardId:z.string(),targetPlayerId:z.number().optional()})).mutation(async ({ctx,input})=>{
    const state=await loadState(input.gameId);if(!state||state.status!=="in_progress")return {success:false,message:"Partita non attiva"};const player=state.players.find(p=>p.id===input.playerId);if(!player||player.userId!==ctx.user!.id)return {success:false,message:"Giocatore non autorizzato"};if(state.players[state.currentPlayerIndex]?.id!==player.id)return {success:false,message:"Non è il tuo turno"};const record=await getHandByPlayerId(player.id);if(!record)return {success:false,message:"Mano non trovata"};const hand=JSON.parse(record.cards) as Card[];const index=hand.findIndex(c=>c.id===input.cardId);if(index<0)return {success:false,message:"Carta non posseduta"};const card=hand[index];const top=state.discardPile.at(-1)??null;if(!canPlayCard(card,top))return {success:false,message:"Carta non giocabile"};const selectedTarget=input.targetPlayerId?state.players.find(candidate=>candidate.id===input.targetPlayerId&&!candidate.left&&!candidate.isKnockedOut):undefined;const isChaosBreakCard=Boolean(state.chaosBreakPending);const targetRequired=isChaosBreakCard&&(card.type==="node"||card.type==="action"||card.type==="chaos");if(targetRequired&&!selectedTarget)return {success:false,message:"Scegli un giocatore bersaglio per il Chaos Break"};if(targetRequired&&selectedTarget?.id===player.id)return {success:false,message:"Il bersaglio deve essere un altro giocatore"};hand.splice(index,1);await updateHand(player.id,hand);player.handCount=hand.length;player.lastStand=hand.length===state.rules.lastStandThreshold;const isSpecialDiscard = card.type === "rift" || card.type === "chaos" || card.type === "core";if(isSpecialDiscard){state.specialDiscardPile ??= [];state.specialDiscardPile.push(card);}else{state.discardPile.push(card);}if(isChaosBreakCard){const chaosBreakTarget=selectedTarget ?? state.players[nextIndex(state)];const chaosBreakEffect=await resolveChaosBreak(state,player,card,chaosBreakTarget);state.chaosBreakPending=false;state.chaosLevel=0;state.activeEvent=undefined;state.activeEventUntil=Date.now()+8000;if(hand.length===0){await finishGame(state,player.id,"hand_empty");return {success:true,gameState:publicState(state)};}state.currentPlayerIndex=nextIndex(state);if(await settleAfterElimination(state))return {success:true,gameState:publicState(state)};await saveState(state);await logGameAction(input.gameId,player.id,"trigger_chaos",{effect:chaosBreakEffect,cardType:card.type,targetPlayerId:chaosBreakTarget.id});return {success:true,gameState:publicState(state)};}
    const target = state.players[nextIndex(state)];
    if (card.type === "action") {
      if (card.actionType === "surge" && target) await drawMany(state, target.id, 1);
      if (card.actionType === "seal") await advanceTurn(state, 1);
      if (card.actionType === "flux") state.direction = state.direction === "clockwise" ? "counterclockwise" : "clockwise";
      if (card.actionType === "purge" && target) await drawMany(state, target.id, 2);
      if (card.actionType === "blackout" && target) {
        const targetHand = await getHandByPlayerId(target.id);
        if (targetHand) {
          const cards = JSON.parse(targetHand.cards) as Card[];
          if (cards.length > 0) {
            const removedIndex = Math.floor(Math.random() * cards.length);
            cards.splice(removedIndex, 1);
            // BLACKOUT consuma la carta rimossa: non entra negli scarti e colpisce solo un avversario.
            await updateHand(target.id, cards);
            target.handCount = cards.length;
          }
        }
      }
    }
    if (card.type === "rift") {
      if (card.riftType === "phase_shift") { state.direction = state.direction === "clockwise" ? "counterclockwise" : "clockwise"; if (target) await drawMany(state, target.id, 1); }
      if (card.riftType === "echo") { state.activeEvent = "ECHO"; state.activeEventUntil = Date.now() + 15000; }
      if (card.riftType === "gravity_well") for (const opponent of livingPlayers(state)) if (opponent.id !== player.id) await drawMany(state, opponent.id, 1);
      if (card.riftType === "mirror" && target) {
        const playerHand = await getHandByPlayerId(player.id);
        const targetHand = await getHandByPlayerId(target.id);
        if (playerHand && targetHand) {
          const playerCards = JSON.parse(playerHand.cards) as Card[];
          const targetCards = JSON.parse(targetHand.cards) as Card[];
          await updateHand(player.id, targetCards);
          await updateHand(target.id, playerCards);
          player.handCount = targetCards.length;
          target.handCount = playerCards.length;
        }
      }
    }
    if (card.type === "core") {
      if (card.coreType === "repair_core") player.core = Math.min(state.initialCore, player.core + 1);
      if (card.coreType === "drain_core" && target) {
        target.core = Math.max(0, target.core - 1);
        player.core = Math.min(state.initialCore, player.core + 1);
        if (target.core === 0) { target.isKnockedOut = true; await updatePlayer(target.id, { isKnockedOut: true }); }
      }
      if (card.coreType === "overclock") { player.core = Math.min(state.initialCore + 1, player.core + 1); state.chaosLevel = Math.min(CHAOS_BREAK_THRESHOLD, state.chaosLevel + 2); }
    }
    if (card.type === "chaos") {
      if (card.chaosType === "fracture" && target) await drawMany(state, target.id, 1);
      if (card.chaosType === "stormfront") for (const other of livingPlayers(state)) if (other.id !== player.id) await drawMany(state, other.id, 1);
      if (card.chaosType === "void_call" && target) { target.core = Math.max(0, target.core - 1); await drawMany(state, target.id, 1); if (target.core === 0) { target.isKnockedOut = true; await updatePlayer(target.id, { isKnockedOut: true }); } }
      if (card.chaosType === "wildfire" && state.discardPile.length > 1) { const topDiscard = state.discardPile.pop()!; state.drawPile = shuffleDeck([...state.drawPile, ...state.discardPile]); state.discardPile = [topDiscard]; }
    }
    state.chaosLevel=Math.min(CHAOS_BREAK_THRESHOLD,state.chaosLevel+(card.chaosValue??0));if(state.rules.chaosBreakEnabled&&state.chaosLevel>=CHAOS_BREAK_THRESHOLD){state.chaosLevel=CHAOS_BREAK_THRESHOLD;state.chaosBreakPending=true;state.chaosBreakCount+=1;}
    if(hand.length===0){await finishGame(state,player.id,"hand_empty");return {success:true,gameState:publicState(state)};}if(player.lastStand)state.lastStandPlayerId=player.id;state.currentPlayerIndex=nextIndex(state);if(await settleAfterElimination(state))return {success:true,gameState:publicState(state)};await saveState(state);await logGameAction(input.gameId,player.id,"play_card",{category:card.category,type:card.type,activeEvent:state.activeEvent});return {success:true,gameState:publicState(state)};
  }),

  drawCard: protectedProcedure.input(z.object({gameId:z.number(),playerId:z.number()})).mutation(async ({ctx,input})=>{const state=await loadState(input.gameId);if(!state||state.status!=="in_progress")return {success:false,message:"Partita non attiva"};const player=state.players.find(p=>p.id===input.playerId);if(!player||player.userId!==ctx.user!.id||state.players[state.currentPlayerIndex]?.id!==player.id)return {success:false,message:"Turno non valido"};const handRecord=await getHandByPlayerId(player.id);if(!handRecord)return {success:false,message:"Mano non trovata"};const hand=JSON.parse(handRecord.cards) as Card[];const drawn=state.drawPile.pop();if(drawn)hand.push(drawn);await updateHand(player.id,hand);player.handCount=hand.length;state.lastDrawEvent={playerId:player.id,count:drawn?1:0,at:Date.now()};state.currentPlayerIndex=nextIndex(state);await saveState(state);return {success:true,gameState:publicState(state)};}),

  enterLastStand: protectedProcedure.input(z.object({gameId:z.number(),playerId:z.number()})).mutation(async ({ctx,input})=>{const state=await loadState(input.gameId);const player=state?.players.find(p=>p.id===input.playerId);if(!state||!player||player.userId!==ctx.user!.id)return {success:false,message:"Giocatore non autorizzato"};const hand=await getHandByPlayerId(player.id);const cards=hand?JSON.parse(hand.cards) as Card[]:[];if(cards.length!==state.rules.lastStandThreshold)return {success:false,message:"Last Stand non disponibile"};player.lastStand=true;state.lastStandPlayerId=player.id;state.lastStandDeadline=Date.now()+15000;await saveState(state);return {success:true,gameState:publicState(state)};}),
});