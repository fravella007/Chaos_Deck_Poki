import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, decimal } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with avatar and displayName for game profiles.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  displayName: varchar("displayName", { length: 100 }),
  avatar: varchar("avatar", { length: 500 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  username: varchar("username", { length: 32 }).unique(),
  passwordHash: varchar("passwordHash", { length: 255 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Persistent career statistics for registered players.
 */
export const playerStats = mysqlTable("playerStats", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique(),
  gamesPlayed: int("gamesPlayed").default(0).notNull(),
  wins: int("wins").default(0).notNull(),
  losses: int("losses").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PlayerStats = typeof playerStats.$inferSelect;
export type InsertPlayerStats = typeof playerStats.$inferInsert;

/**
 * Match history shown in the authenticated player's profile.
 */
export const matchHistory = mysqlTable("matchHistory", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  gameId: int("gameId"),
  roomName: varchar("roomName", { length: 100 }),
  result: mysqlEnum("result", ["win", "loss"]).notNull(),
  score: int("score").default(0).notNull(),
  playedAt: timestamp("playedAt").defaultNow().notNull(),
});

export type MatchHistory = typeof matchHistory.$inferSelect;
export type InsertMatchHistory = typeof matchHistory.$inferInsert;

/**
 * One-time recovery codes for password reset.
 */
export const accountRecoveryTokens = mysqlTable("accountRecoveryTokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull().unique(),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AccountRecoveryToken = typeof accountRecoveryTokens.$inferSelect;
export type InsertAccountRecoveryToken = typeof accountRecoveryTokens.$inferInsert;

/**
 * Game rooms - represent lobbies where players can join
 */
export const rooms = mysqlTable("rooms", {
  id: int("id").autoincrement().primaryKey(),
  roomCode: varchar("roomCode", { length: 6 }).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  createdBy: int("createdBy").notNull(),
  isPublic: boolean("isPublic").default(true).notNull(),
  maxPlayers: int("maxPlayers").default(8).notNull(),
  scoringEnabled: boolean("scoringEnabled").default(false).notNull(),
  ruleConfig: text("ruleConfig"), // JSON: per-lobby house rule configuration
  status: mysqlEnum("status", ["waiting", "playing", "finished"]).default("waiting").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Room = typeof rooms.$inferSelect;
export type InsertRoom = typeof rooms.$inferInsert;

/**
 * Game instances - individual games within a room
 */
export const games = mysqlTable("games", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  status: mysqlEnum("status", ["not_started", "in_progress", "finished"]).default("not_started").notNull(),
  currentPlayerIndex: int("currentPlayerIndex").default(0).notNull(),
  direction: mysqlEnum("direction", ["clockwise", "counterclockwise"]).default("clockwise").notNull(),
  drawPileCount: int("drawPileCount").default(0).notNull(),
  discardPileTop: text("discardPileTop"), // JSON: { suit, rank, type }
  winner: int("winner"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Game = typeof games.$inferSelect;
export type InsertGame = typeof games.$inferInsert;

/**
 * Players in a game
 */
export const players = mysqlTable("players", {
  id: int("id").autoincrement().primaryKey(),
  gameId: int("gameId").notNull(),
  userId: int("userId").notNull(),
  position: int("position").notNull(), // 0, 1, 2, etc.
  handCount: int("handCount").default(0).notNull(),
  isKnockedOut: boolean("isKnockedOut").default(false).notNull(),
  isReady: boolean("isReady").default(false).notNull(),
  score: int("score").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Player = typeof players.$inferSelect;
export type InsertPlayer = typeof players.$inferInsert;

/**
 * Player hands - individual cards held by each player
 */
export const hands = mysqlTable("hands", {
  id: int("id").autoincrement().primaryKey(),
  playerId: int("playerId").notNull(),
  gameId: int("gameId").notNull(),
  cards: text("cards").notNull(), // JSON array of card objects
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Hand = typeof hands.$inferSelect;
export type InsertHand = typeof hands.$inferInsert;

/**
 * Game state snapshots for real-time sync
 */
export const gameStates = mysqlTable("gameStates", {
  id: int("id").autoincrement().primaryKey(),
  gameId: int("gameId").notNull(),
  state: text("state").notNull(), // JSON: complete game state
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GameState = typeof gameStates.$inferSelect;
export type InsertGameState = typeof gameStates.$inferInsert;

/**
 * Game history/log for tracking actions
 */
export const gameLogs = mysqlTable("gameLogs", {
  id: int("id").autoincrement().primaryKey(),
  gameId: int("gameId").notNull(),
  playerId: int("playerId"),
  action: varchar("action", { length: 50 }).notNull(), // CHAOS DECK action name
  details: text("details"), // JSON with action details
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GameLog = typeof gameLogs.$inferSelect;
export type InsertGameLog = typeof gameLogs.$inferInsert;

/**
 * Private lobby chat and system notifications. Messages are scoped to one room
 * and are available only while the room is accessible to its players.
 */
export const lobbyMessages = mysqlTable("lobbyMessages", {
  id: int("id").autoincrement().primaryKey(),
  roomId: int("roomId").notNull(),
  userId: int("userId"),
  message: varchar("message", { length: 500 }).notNull(),
  isSystem: boolean("isSystem").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LobbyMessage = typeof lobbyMessages.$inferSelect;
export type InsertLobbyMessage = typeof lobbyMessages.$inferInsert;
