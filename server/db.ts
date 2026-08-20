import { eq, and, desc, gt, isNull } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import fs from "node:fs";
import { InsertUser, users, playerStats, matchHistory, accountRecoveryTokens, rooms, games, players, hands, gameStates, gameLogs, lobbyMessages } from "../drizzle/schema";
import { ENV } from './_core/env';
import { nextPlayerStats } from './playerStats';

let _db: any = null;

// Preview fallback: permette di testare lobby e partite senza DATABASE_URL.
const preview = { users: new Map<string, any>(), rooms: new Map<number, any>(), games: new Map<number, any>(), players: new Map<number, any>(), hands: new Map<number, any>(), states: new Map<number, any>(), messages: new Map<number, any[]>(), logs: new Map<number, any[]>(), nextRoom: 1, nextGame: 1, nextPlayer: 1, nextMessage: 1 };
const previewMode = () => !process.env.DATABASE_URL;
const previewUserById = (id:number) => Array.from(preview.users.values()).find((u:any)=>u.id===id);

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      const connection = await mysql.createPool({
        uri: process.env.DATABASE_URL,
        ssl: {
          ca: fs.readFileSync("./ca.pem", "utf8"),
          rejectUnauthorized: true,
        },
      });
      _db = drizzle({ client: connection });
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    const existing = preview.users.get(user.openId);
    preview.users.set(user.openId, { id: existing?.id ?? preview.users.size + 1, openId: user.openId, name: user.name ?? existing?.name ?? null, displayName: user.displayName ?? existing?.displayName ?? user.name ?? "Player", email: user.email ?? existing?.email ?? null, loginMethod: user.loginMethod ?? existing?.loginMethod ?? "guest", role: user.role ?? existing?.role ?? "user", createdAt: existing?.createdAt ?? new Date(), updatedAt: new Date(), lastSignedIn: user.lastSignedIn ?? new Date() });
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "displayName", "avatar"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return preview.users.get(openId);

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return Array.from(preview.users.values()).find((u:any)=>u.username===username);
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result[0];
}

export async function createRegisteredUser(input: {
  username: string;
  passwordHash: string;
  displayName: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database non disponibile");
  const openId = `account_${randomUUID()}`;
  await db.insert(users).values({
    openId,
    username: input.username,
    passwordHash: input.passwordHash,
    name: input.displayName,
    displayName: input.displayName,
    loginMethod: "password",
    role: "user",
    lastSignedIn: new Date(),
  });
  const user = await getUserByUsername(input.username);
  if (!user) throw new Error("Impossibile creare l'account");
  await createPlayerStats(user.id);
  return user;
}

export async function createPlayerStats(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.insert(playerStats).values({ userId }).onDuplicateKeyUpdate({ set: { userId } });
}

export async function getPlayerStats(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  await createPlayerStats(userId);
  const result = await db.select().from(playerStats).where(eq(playerStats.userId, userId)).limit(1);
  return result[0];
}

export async function recordPlayerResult(userId: number, won: boolean, gameId?: number, roomName?: string | null, score = 0) {
  const db = await getDb();
  if (!db) return undefined;
  await createPlayerStats(userId);
  const current = await getPlayerStats(userId);
  if (!current) return undefined;
  const next = nextPlayerStats(current, won);
  await db.update(playerStats).set(next).where(eq(playerStats.userId, userId));
  await db.insert(matchHistory).values({ userId, gameId: gameId ?? null, roomName: roomName ?? null, result: won ? "win" : "loss", score });
  return { ...current, ...next };
}

export async function getMatchHistory(userId: number, limit = 30) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(matchHistory).where(eq(matchHistory.userId, userId)).orderBy(desc(matchHistory.playedAt)).limit(limit);
}

export async function getLeaderboard(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    userId: users.id,
    username: users.username,
    displayName: users.displayName,
    gamesPlayed: playerStats.gamesPlayed,
    wins: playerStats.wins,
    losses: playerStats.losses,
  }).from(playerStats).innerJoin(users, eq(playerStats.userId, users.id)).where(gt(playerStats.gamesPlayed, 0)).orderBy(desc(playerStats.wins), desc(playerStats.gamesPlayed), desc(playerStats.updatedAt)).limit(limit);
}

export async function createRecoveryToken(userId: number, tokenHash: string, expiresAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database non disponibile");
  await db.update(accountRecoveryTokens).set({ usedAt: new Date() }).where(and(eq(accountRecoveryTokens.userId, userId), isNull(accountRecoveryTokens.usedAt)));
  await db.insert(accountRecoveryTokens).values({ userId, tokenHash, expiresAt });
}

export async function consumeRecoveryToken(tokenHash: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(accountRecoveryTokens).where(and(eq(accountRecoveryTokens.tokenHash, tokenHash), isNull(accountRecoveryTokens.usedAt), gt(accountRecoveryTokens.expiresAt, new Date()))).limit(1);
  const token = result[0];
  if (!token) return undefined;
  await db.update(accountRecoveryTokens).set({ usedAt: new Date() }).where(eq(accountRecoveryTokens.id, token.id));
  return token;
}

export async function updateUserPassword(userId: number, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error("Database non disponibile");
  await db.update(users).set({ passwordHash, loginMethod: "password", lastSignedIn: new Date() }).where(eq(users.id, userId));
}

// ===== Room queries =====

export function buildRoomInsertValues(
  name: string,
  roomCode: string,
  createdBy: number,
  isPublic: boolean,
  scoringEnabled: boolean,
  ruleConfig?: unknown,
) {
  return {
    name,
    roomCode,
    createdBy,
    isPublic,
    scoringEnabled,
    ruleConfig: ruleConfig ? JSON.stringify(ruleConfig) : null,
  };
}

export async function createRoom(
  name: string,
  roomCode: string,
  createdBy: number,
  isPublic: boolean,
  scoringEnabled: boolean,
  ruleConfig?: unknown,
) {
  const db = await getDb();
  if (!db) { const id=preview.nextRoom++; preview.rooms.set(id,{id,roomCode,name,createdBy,isPublic,maxPlayers:8,scoringEnabled,ruleConfig:ruleConfig?JSON.stringify(ruleConfig):null,status:"waiting",createdAt:new Date(),updatedAt:new Date()}); return {insertId:id} as any; }
  return db.insert(rooms).values(buildRoomInsertValues(name, roomCode, createdBy, isPublic, scoringEnabled, ruleConfig));
}

export async function getRoomByCode(roomCode: string) {
  const db = await getDb();
  if (!db) return Array.from(preview.rooms.values()).find((r:any)=>r.roomCode===roomCode);

  const result = await db.select().from(rooms).where(eq(rooms.roomCode, roomCode)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getPublicRooms(limit: number = 20) {
  const db = await getDb();
  if (!db) return Array.from(preview.rooms.values()).filter((r:any)=>r.isPublic && r.status==="waiting").slice(0,limit);

  return db
    .select()
    .from(rooms)
    .where(and(eq(rooms.isPublic, true), eq(rooms.status, "waiting")))
    .limit(limit);
}


export async function updateRoom(roomId: number, updates: Partial<typeof rooms.$inferInsert>) {
  const db = await getDb();
  if (!db) { const room=preview.rooms.get(roomId); if(room) Object.assign(room,updates,{updatedAt:new Date()}); return {affectedRows:room?1:0} as any; }
  return db.update(rooms).set(updates).where(eq(rooms.id, roomId));
}

export function parseRoomRules(room: { ruleConfig: string | null }) {
  if (!room.ruleConfig) return undefined;
  try { return JSON.parse(room.ruleConfig); } catch { return undefined; }
}

export async function createLobbyMessage(roomId: number, userId: number | null, message: string, isSystem = false) {
  const db = await getDb();
  if (!db) { const list=preview.messages.get(roomId)??[]; const item={id:preview.nextMessage++,roomId,userId,message,isSystem,createdAt:new Date(),displayName:previewUserById(userId ?? -1)?.displayName ?? (isSystem ? "Sistema" : "Giocatore")}; list.push(item); preview.messages.set(roomId,list); return {insertId:item.id} as any; }
  return db.insert(lobbyMessages).values({ roomId, userId, message, isSystem });
}

export async function getLobbyMessages(roomId: number, afterId = 0, limit = 50) {
  const db = await getDb();
  if (!db) return (preview.messages.get(roomId)??[]).filter((item:any)=>item.id>afterId).slice(-limit);
  const rows = await db.select({
    id: lobbyMessages.id,
    roomId: lobbyMessages.roomId,
    userId: lobbyMessages.userId,
    message: lobbyMessages.message,
    isSystem: lobbyMessages.isSystem,
    createdAt: lobbyMessages.createdAt,
    displayName: users.displayName,
    userName: users.name,
  }).from(lobbyMessages)
    .leftJoin(users, eq(lobbyMessages.userId, users.id))
    .where(afterId > 0 ? and(eq(lobbyMessages.roomId, roomId), gt(lobbyMessages.id, afterId)) : eq(lobbyMessages.roomId, roomId))
    .orderBy(desc(lobbyMessages.id)).limit(limit);
  return rows.reverse().map((row: any) => ({ ...row, displayName: row.displayName || row.userName || (row.isSystem ? "Sistema" : "Giocatore") }));
}

export async function getRoomById(roomId: number) {
  const db = await getDb();
  if (!db) return preview.rooms.get(roomId);

  const result = await db.select().from(rooms).where(eq(rooms.id, roomId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ===== Game queries =====

export async function createGame(roomId: number) {
  const db = await getDb();
  if (!db) { const id=preview.nextGame++; preview.games.set(id,{id,roomId,status:"not_started"}); return {insertId:id} as any; }

  const result = await db.insert(games).values({
    roomId,
    status: "not_started",
  });

  return result;
}

export async function getGameById(gameId: number) {
  const db = await getDb();
  if (!db) return preview.games.get(gameId);

  const result = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getGameByRoomId(roomId: number) {
  const db = await getDb();
  if (!db) return Array.from(preview.games.values()).filter((g:any)=>g.roomId===roomId).sort((a:any,b:any)=>b.id-a.id)[0];
  const result = await db.select().from(games).where(eq(games.roomId, roomId)).orderBy(desc(games.id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateGameState(gameId: number, updates: Partial<typeof games.$inferInsert>) {
  const db = await getDb();
  if (!db) { const game=preview.games.get(gameId); if(game) Object.assign(game,updates); return {affectedRows:game?1:0} as any; }

  return db.update(games).set(updates).where(eq(games.id, gameId));
}


export async function cleanupEmptyWaitingRooms() {
  const db = await getDb();
  if (!db) {
    const emptyRoomIds: number[] = [];
    for (const room of Array.from(preview.rooms.values())) {
      if (room.status !== "waiting") continue;
      const game = Array.from(preview.games.values()).filter((g: any) => g.roomId === room.id).sort((a: any, b: any) => b.id - a.id)[0];
      const count = game ? Array.from(preview.players.values()).filter((p: any) => p.gameId === game.id).length : 0;
      if (count === 0) emptyRoomIds.push(room.id);
    }
    for (const roomId of emptyRoomIds) await deleteRoom(roomId);
    return { deleted: emptyRoomIds.length, roomIds: emptyRoomIds };
  }

  const waitingRooms = await db.select({ id: rooms.id }).from(rooms).where(eq(rooms.status, "waiting"));
  const deleted: number[] = [];
  for (const room of waitingRooms) {
    const game = await getGameByRoomId(room.id);
    const roomPlayers = game ? await getPlayersByGameId(game.id) : [];
    if (roomPlayers.length === 0) {
      await deleteRoom(room.id);
      deleted.push(room.id);
    }
  }
  return { deleted: deleted.length, roomIds: deleted };
}

export async function setLobbyPlayerReady(roomId: number, userId: number, isReady: boolean) {
  const game = await getGameByRoomId(roomId);
  if (!game) return undefined;
  const roomPlayers = await getPlayersByGameId(game.id);
  const player = roomPlayers.find((candidate: any) => candidate.userId === userId);
  if (!player) return undefined;
  await updatePlayer(player.id, { isReady });
  return { ...player, isReady };
}

export async function deleteRoom(roomId: number) {
  const db = await getDb();
  if (!db) { const game=Array.from(preview.games.values()).find((g:any)=>g.roomId===roomId); if(game){ for(const p of Array.from(preview.players.values()).filter((p:any)=>p.gameId===game.id)){ preview.players.delete(p.id); preview.hands.delete(p.id); } preview.states.delete(game.id); preview.logs.delete(game.id); preview.games.delete(game.id); } preview.rooms.delete(roomId); preview.messages.delete(roomId); return {affectedRows:1} as any; }
  const game = await getGameByRoomId(roomId);
  if (game) {
    const gamePlayers = await getPlayersByGameId(game.id);
    for (const player of gamePlayers) {
      await db.delete(hands).where(eq(hands.playerId, player.id));
    }
    await db.delete(gameLogs).where(eq(gameLogs.gameId, game.id));
    await db.delete(gameStates).where(eq(gameStates.gameId, game.id));
    await db.delete(players).where(eq(players.gameId, game.id));
    await db.delete(games).where(eq(games.id, game.id));
  }
  return db.delete(rooms).where(eq(rooms.id, roomId));
}

// ===== Player queries =====

export async function createPlayer(gameId: number, userId: number, position: number) {
  const db = await getDb();
  if (!db) { const id=preview.nextPlayer++; preview.players.set(id,{id,gameId,userId,position,handCount:0,isKnockedOut:false,isReady:false,score:0}); return {insertId:id} as any; }

  const result = await db.insert(players).values({
    gameId,
    userId,
    position,
    isReady: false,
  });

  return result;
}

export async function getPlayersByGameId(gameId: number) {
  const db = await getDb();
  if (!db) return Array.from(preview.players.values()).filter((p:any)=>p.gameId===gameId).map((p:any)=>({...p,displayName:previewUserById(p.userId)?.displayName || `Giocatore #${p.userId}`}));

  const playerRows = await db.select().from(players).where(eq(players.gameId, gameId));
  return Promise.all(playerRows.map(async (player: any) => {
    const profile = await db
      .select({ displayName: users.displayName, name: users.name })
      .from(users)
      .where(eq(users.id, player.userId))
      .limit(1);
    return {
      ...player,
      displayName: profile[0]?.displayName || profile[0]?.name || `Giocatore #${player.userId}`,
    };
  }));
}

export async function getPlayerById(playerId: number) {
  const db = await getDb();
  if (!db) return preview.players.get(playerId);

  const result = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function removePlayer(playerId: number) {
  const db = await getDb();
  if (!db) { preview.players.delete(playerId); preview.hands.delete(playerId); return {affectedRows:1} as any; }
  await db.delete(hands).where(eq(hands.playerId, playerId));
  return db.delete(players).where(eq(players.id, playerId));
}

export async function updatePlayer(playerId: number, updates: Partial<typeof players.$inferInsert>) {
  const db = await getDb();
  if (!db) { const player=preview.players.get(playerId); if(player) Object.assign(player,updates); return {affectedRows:player?1:0} as any; }

  return db.update(players).set(updates).where(eq(players.id, playerId));
}

// ===== Hand queries =====

export async function createHand(playerId: number, gameId: number, cards: any[]) {
  const db = await getDb();
  if (!db) { preview.hands.set(playerId,{id:playerId,playerId,gameId,cards:JSON.stringify(cards)}); return {insertId:playerId} as any; }

  const result = await db.insert(hands).values({
    playerId,
    gameId,
    cards: JSON.stringify(cards),
  });

  return result;
}

export async function getHandByPlayerId(playerId: number) {
  const db = await getDb();
  if (!db) return preview.hands.get(playerId);

  const result = await db.select().from(hands).where(eq(hands.playerId, playerId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateHand(playerId: number, cards: any[]) {
  const db = await getDb();
  if (!db) { const hand=preview.hands.get(playerId); if(hand) hand.cards=JSON.stringify(cards); return {affectedRows:hand?1:0} as any; }

  return db.update(hands).set({ cards: JSON.stringify(cards) }).where(eq(hands.playerId, playerId));
}

// ===== Game State queries =====

export async function saveGameState(gameId: number, state: any) {
  const db = await getDb();
  if (!db) { preview.states.set(gameId,{gameId,state}); return {affectedRows:1} as any; }

  // Check if state exists
  const existing = await getGameState(gameId);
  if (existing) {
    return db.update(gameStates).set({ state: JSON.stringify(state) }).where(eq(gameStates.gameId, gameId));
  } else {
    return db.insert(gameStates).values({
      gameId,
      state: JSON.stringify(state),
    });
  }
}

export async function getGameState(gameId: number) {
  const db = await getDb();
  if (!db) { const item=preview.states.get(gameId); return item ? {...item,state:item.state} : undefined; }

  const result = await db.select().from(gameStates).where(eq(gameStates.gameId, gameId)).limit(1);
  if (result.length === 0) return undefined;

  return {
    ...result[0],
    state: JSON.parse(result[0].state),
  };
}

// ===== Game Log queries =====

export async function logGameAction(gameId: number, playerId: number | undefined, action: string, details: any) {
  const db = await getDb();
  if (!db) { const list=preview.logs.get(gameId)??[]; list.push({id:list.length+1,gameId,playerId,action,details:JSON.stringify(details),createdAt:new Date()}); preview.logs.set(gameId,list); return {insertId:list.length} as any; }

  return db.insert(gameLogs).values({
    gameId,
    playerId,
    action,
    details: JSON.stringify(details),
  });
}

export async function getGameLogs(gameId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return preview.logs.get(gameId)??[];

  return db
    .select()
    .from(gameLogs)
    .where(eq(gameLogs.gameId, gameId))
    .limit(limit);
}







