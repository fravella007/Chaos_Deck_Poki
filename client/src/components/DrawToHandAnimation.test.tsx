// @vitest-environment jsdom
import React from "react";
import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DrawToHandAnimation } from "./DrawToHandAnimation";

const event = { playerId: 7, count: 2, at: 10 };
const target = { left: "8%", top: "50%" };

describe("DrawToHandAnimation", () => {
  afterEach(() => vi.useRealTimers());

  it("moves and releases one card every 800ms, then completes", () => {
    vi.useFakeTimers();
    const onStep = vi.fn();
    const onComplete = vi.fn();
    render(<DrawToHandAnimation event={event} target={target} onStep={onStep} onComplete={onComplete} />);
    const cards = document.querySelectorAll(".draw-flight-card");
    expect(cards).toHaveLength(2);
    expect(cards[0].getAttribute("style")).toContain("--draw-target-left: 8%");
    expect(cards[0].getAttribute("style")).toContain("--draw-target-top: 50%");

    act(() => vi.advanceTimersByTime(800));
    expect(onStep).toHaveBeenCalledWith(1);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(800));
    expect(onStep).toHaveBeenCalledWith(2);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(40));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
