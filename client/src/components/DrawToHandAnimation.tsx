import React, { useEffect, useState } from "react";
import type { GameStateSnapshot } from "@shared/gameTypes";
import type { SeatPosition } from "@/lib/tableLayout";
import { DRAW_STEP_DELAY_MS } from "@/lib/gameInteraction";

type DrawEvent = NonNullable<GameStateSnapshot["lastDrawEvent"]>;

type Props = {
  event?: DrawEvent;
  onStep: (revealed: number) => void;
  onComplete: () => void;
  target?: SeatPosition;
};

export function DrawToHandAnimation({ event, onStep, onComplete, target }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!event || event.count <= 0) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const stepTimers = Array.from({ length: event.count }, (_, index) => window.setTimeout(() => onStep(index + 1), (index + 1) * DRAW_STEP_DELAY_MS));
    const completeTimer = window.setTimeout(() => {
      setVisible(false);
      onComplete();
    }, event.count * DRAW_STEP_DELAY_MS + 40);
    return () => {
      stepTimers.forEach(timer => window.clearTimeout(timer));
      window.clearTimeout(completeTimer);
    };
  }, [event?.at, event?.count, onStep, onComplete]);

  if (!visible || !event || !target) return null;
  return <div className="draw-flight-layer" aria-hidden="true">
    {Array.from({ length: event.count }).map((_, index) => (
      <span
        key={`${event.at}-${index}`}
        className="draw-flight-card"
        style={{
          animationDelay: `${index * DRAW_STEP_DELAY_MS}ms`,
          "--draw-target-left": target.left,
          "--draw-target-top": target.top,
        } as React.CSSProperties}
      >
        CHAOS
      </span>
    ))}
  </div>;
}
