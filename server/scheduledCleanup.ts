import type { Request, Response } from "express";
import { cleanupEmptyWaitingRooms } from "./db";
import { sdk } from "./_core/sdk";

export async function cleanupEmptyRoomsHandler(req: Request, res: Response) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user || (!user.isCron && user.role !== "admin")) return res.status(401).json({ success: false, error: "Unauthorized" });

    const result = await cleanupEmptyWaitingRooms();
    return res.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return res.status(500).json({
      success: false,
      error: message,
      timestamp: new Date().toISOString(),
    });
  }
}
