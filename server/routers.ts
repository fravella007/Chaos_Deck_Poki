import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { nanoid } from "nanoid";
import * as db from "./db";
import { sdk } from "./_core/sdk";
import { ONE_YEAR_MS } from "@shared/const";
import { gameRouter } from "./gameRouter";
import { generateRecoveryToken, hashPassword, hashRecoveryToken, verifyPassword } from "./password";
import type { User } from "../drizzle/schema";
import { containsProfanity } from "./contentFilter";

export const guestNicknamePattern = /^[A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]+$/;
export const ADMIN_NICKNAME = "CHAOS Admin";

export function resolveGuestOpenId(user: { loginMethod?: string | null; openId: string } | null | undefined, generatedOpenId: string) {
  return user?.loginMethod === "guest" ? user.openId : generatedOpenId;
}

export function buildGuestUser(displayName: string) {
  const normalizedName = displayName.trim().replace(/\s+/g, " ");
  return {
    openId: `guest_test_${normalizedName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: normalizedName,
    displayName: normalizedName,
    loginMethod: "guest" as const,
    role: normalizedName.toLowerCase() === ADMIN_NICKNAME.toLowerCase() ? "admin" as const : "user" as const,
  };
}

function sanitizeUser(user: User | null): Omit<User, "passwordHash"> | null {
  if (!user) return null;
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => sanitizeUser(opts.ctx.user)),
    stats: publicProcedure.query(async ({ ctx }) => ctx.user ? await db.getPlayerStats(ctx.user.id) : null),
    profile: protectedProcedure.query(async ({ ctx }) => ({
      user: sanitizeUser(ctx.user),
      stats: await db.getPlayerStats(ctx.user.id),
      history: await db.getMatchHistory(ctx.user.id),
    })),
    leaderboard: publicProcedure.input(z.object({ limit: z.number().int().min(5).max(100).default(50) }).optional()).query(({ input }) => db.getLeaderboard(input?.limit ?? 50)),

    register: publicProcedure
      .input(z.object({
        username: z.string().trim().toLowerCase().min(3, "Lo username deve contenere almeno 3 caratteri").max(32, "Lo username può contenere al massimo 32 caratteri").regex(/^[a-z0-9_]+$/, "Usa solo lettere minuscole, numeri e underscore"),
        password: z.string().min(8, "La password deve contenere almeno 8 caratteri").max(128, "La password è troppo lunga"),
      }))
      .mutation(async ({ ctx, input }) => {
        const username = input.username.trim().toLowerCase();
        const existing = await db.getUserByUsername(username);
        if (existing) throw new TRPCError({ code: "CONFLICT", message: "Username già utilizzato" });
        const recoveryCode = generateRecoveryToken();
        const user = await db.createRegisteredUser({
          username,
          passwordHash: await hashPassword(input.password),
          displayName: username,
        });
        await db.createRecoveryToken(user.id, hashRecoveryToken(recoveryCode), new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));
        const sessionToken = await sdk.createSessionToken(user.openId, { name: username, expiresInMs: ONE_YEAR_MS });
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
        const { passwordHash: _passwordHash, ...safeUser } = user;
        return { success: true, user: safeUser, recoveryCode, token: sessionToken } as const;
      }),

    changePassword: protectedProcedure
      .input(z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(8).max(128) }))
      .mutation(async ({ ctx, input }) => {
        if (!ctx.user.passwordHash || !(await verifyPassword(input.currentPassword, ctx.user.passwordHash))) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "La password attuale non è valida" });
        }
        await db.updateUserPassword(ctx.user.id, await hashPassword(input.newPassword));
        return { success: true } as const;
      }),

    resetPassword: publicProcedure
      .input(z.object({ username: z.string().trim().toLowerCase().min(3).max(32), recoveryCode: z.string().min(20).max(128), newPassword: z.string().min(8).max(128) }))
      .mutation(async ({ input }) => {
        const user = await db.getUserByUsername(input.username);
        const token = await db.consumeRecoveryToken(hashRecoveryToken(input.recoveryCode));
        if (!token || !user || token.userId !== user.id) throw new TRPCError({ code: "UNAUTHORIZED", message: "Username o codice di recupero non validi" });
        await db.updateUserPassword(user.id, await hashPassword(input.newPassword));
        return { success: true } as const;
      }),

    regenerateRecoveryCode: protectedProcedure.mutation(async ({ ctx }) => {
      const recoveryCode = generateRecoveryToken();
      await db.createRecoveryToken(ctx.user.id, hashRecoveryToken(recoveryCode), new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));
      return { success: true, recoveryCode } as const;
    }),

    login: publicProcedure
      .input(z.object({
        username: z.string().trim().toLowerCase().min(3).max(32),
        password: z.string().min(1).max(128),
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserByUsername(input.username.trim().toLowerCase());
        if (!user?.passwordHash || !(await verifyPassword(input.password, user.passwordHash))) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Username o password non validi" });
        }
        await db.upsertUser({ openId: user.openId, lastSignedIn: new Date() });
        const sessionToken = await sdk.createSessionToken(user.openId, { name: user.displayName ?? user.username ?? "Player", expiresInMs: ONE_YEAR_MS });
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
        const freshUser = await db.getUserByOpenId(user.openId);
        if (!freshUser) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Profilo non disponibile" });
        const { passwordHash: _passwordHash, ...safeUser } = freshUser;
        return { success: true, user: safeUser, token: sessionToken } as const;
      }),

    // First-party guest login for the game; no external account is required.
    // account is required: the player chooses a display name and the server
    // creates a local game identity with a signed session token.
    loginGuest: publicProcedure
      .input(z.object({
        displayName: z
          .string()
          .trim()
          .min(2, "Il nome deve contenere almeno 2 caratteri")
          .max(20, "Il nome può contenere al massimo 20 caratteri")
          .regex(guestNicknamePattern, "Il nome contiene caratteri non validi"),
      }))
      .mutation(async ({ ctx, input }) => {
        const displayName = input.displayName.trim().replace(/\s+/g, " ");
        if (containsProfanity(displayName)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Scegli un nickname diverso" });
        }
        const openId = resolveGuestOpenId(ctx.user, `guest_${nanoid(32)}`);

        await db.upsertUser({
          openId,
          name: displayName,
          displayName,
          loginMethod: "guest",
          role: displayName.toLowerCase() === ADMIN_NICKNAME.toLowerCase() ? "admin" : "user",
          lastSignedIn: new Date(),
        });

        const user = await db.getUserByOpenId(openId);
        if (!user) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Impossibile creare il profilo giocatore",
          });
        }

        const sessionToken = await sdk.createSessionToken(openId, {
          name: displayName,
          expiresInMs: ONE_YEAR_MS,
        });
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, {
          ...cookieOptions,
          maxAge: ONE_YEAR_MS,
        });

        return {
          success: true,
          token: sessionToken,
          user,
        } as const;
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  game: gameRouter,
});

export type AppRouter = typeof appRouter;
