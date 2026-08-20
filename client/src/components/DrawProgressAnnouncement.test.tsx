// @vitest-environment jsdom
import React from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DrawProgressAnnouncement } from "./DrawProgressAnnouncement";

const players = [{ id: 7, userId: 1, position: 0, handCount: 4, core: 3, lastStand: false, isKnockedOut: false, connected: true, score: 0, displayName: "Luca" }];

describe("DrawProgressAnnouncement", () => {
  afterEach(() => vi.useRealTimers());

  it("reveals one hidden card every 800ms and clears after the final step", () => {
    vi.useFakeTimers();
    render(<DrawProgressAnnouncement event={{ playerId: 7, count: 2, at: 1 }} viewerId={7} players={players} />);
    expect(screen.queryByRole("status")).toBeNull();

    act(() => vi.advanceTimersByTime(800));
    expect(screen.getByRole("status").textContent).toContain("1/2");
    expect(screen.getByLabelText("1 carte pescate")).toBeTruthy();

    act(() => vi.advanceTimersByTime(800));
    expect(screen.getByRole("status").textContent).toContain("2/2");
    expect(screen.getByLabelText("2 carte pescate")).toBeTruthy();

    act(() => vi.advanceTimersByTime(800));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
