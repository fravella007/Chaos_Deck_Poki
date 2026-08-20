import { parse } from "cookie";
import { SignJWT, jwtVerify } from "jose";
import type { Request } from "express";
import type { User } from "../../drizzle/schema";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import * as db from "../db";

export type AuthenticatedUser = User & {
  isCron?: boolean;
  taskUid?: string;
};

function secretKey() {
  const value = process.env.JWT_SECRET || "chaos-deck-local-development-secret";
  return new TextEncoder().encode(value);
}

export async function createSessionToken(openId: string, options?: { name?: string; expiresInMs?: number }) {
  return new SignJWT({ openId, name: options?.name ?? "Player" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${Math.max(1, Math.floor((options?.expiresInMs ?? ONE_YEAR_MS) / 1000))}s`)
    .sign(secretKey());
}

async function verifySession(token: string) {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.openId === "string" ? payload.openId : null;
  } catch {
    return null;
  }
}

export async function authenticateRequest(req: Request): Promise<AuthenticatedUser | null> {
  const cronSecret = process.env.CLEANUP_SECRET;
  if (cronSecret && req.get("x-cleanup-secret") === cronSecret) {
    return { isCron: true, taskUid: "local-cleanup", openId: "local-cron", name: "Local cleanup", loginMethod: "local", role: "admin" } as AuthenticatedUser;
  }

  const cookieToken = parse(req.headers.cookie || "")[COOKIE_NAME];
  const authorization = req.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  const token = cookieToken || bearerToken;
  if (!token) return null;
  const openId = await verifySession(token);
  if (!openId) return null;
  const user = await db.getUserByOpenId(openId);
  return user ?? null;
}

export const sdk = {
  createSessionToken,
  authenticateRequest,
};
