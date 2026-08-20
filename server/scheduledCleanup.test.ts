import { beforeEach, describe, expect, it, vi } from "vitest";

const { authenticateRequest, cleanupEmptyWaitingRooms } = vi.hoisted(() => ({
  authenticateRequest: vi.fn(),
  cleanupEmptyWaitingRooms: vi.fn(),
}));

vi.mock("./_core/sdk", () => ({ sdk: { authenticateRequest } }));
vi.mock("./db", () => ({ cleanupEmptyWaitingRooms }));

import { cleanupEmptyRoomsHandler } from "./scheduledCleanup";

function responseMock() {
  const response: any = {
    status: vi.fn(),
    json: vi.fn(),
  };
  response.status.mockReturnValue(response);
  response.json.mockReturnValue(response);
  return response;
}

describe("scheduled empty-room cleanup", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects unauthenticated requests", async () => {
    authenticateRequest.mockResolvedValue(null);
    const response = responseMock();

    await cleanupEmptyRoomsHandler({ originalUrl: "/api/scheduled/cleanupEmptyRooms" } as any, response);

    expect(response.status).toHaveBeenCalledWith(401);
    expect(response.json).toHaveBeenCalledWith({ success: false, error: "Unauthorized" });
    expect(cleanupEmptyWaitingRooms).not.toHaveBeenCalled();
  });

  it("runs cleanup for an authenticated local maintenance request", async () => {
    authenticateRequest.mockResolvedValue({ isCron: true, taskUid: "local-cleanup" });
    cleanupEmptyWaitingRooms.mockResolvedValue({ deleted: 2, roomIds: [10, 11] });
    const response = responseMock();

    await cleanupEmptyRoomsHandler({ originalUrl: "/api/scheduled/cleanupEmptyRooms" } as any, response);

    expect(cleanupEmptyWaitingRooms).toHaveBeenCalledTimes(1);
    expect(response.json).toHaveBeenCalledWith({ success: true, deleted: 2, roomIds: [10, 11] });
  });
});
