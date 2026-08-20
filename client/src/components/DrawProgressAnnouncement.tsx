import React, { useEffect, useState } from "react";
import type { PlayerState } from "@shared/gameTypes";
import { getDrawAnnouncement } from "@/lib/drawAnnouncement";
import { DRAW_STEP_DELAY_MS, nextDrawReveal } from "@/lib/gameInteraction";

type DrawEvent = { playerId: number; count: number; at: number };

export function DrawProgressAnnouncement({ event, viewerId, players }: { event?: DrawEvent; viewerId: number; players: PlayerState[] }) {
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    setRevealed(event ? 0 : 0);
  }, [event?.at]);

  useEffect(() => {
    if (!event || revealed >= event.count) return;
    const timer = window.setTimeout(() => setRevealed(current => nextDrawReveal(current, event.count)), DRAW_STEP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [event, revealed]);

  useEffect(() => {
    if (!event || revealed < event.count) return;
    const timer = window.setTimeout(() => setRevealed(0), DRAW_STEP_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [event, revealed]);

  if (!event || revealed === 0) return null;
  const announcement = getDrawAnnouncement({ playerId: event.playerId, count: revealed, at: event.at }, viewerId, players);
  return <div className="draw-announcement" role="status">
    <span className="flex items-center gap-1" aria-label={`${revealed} carte pescate`}>
      {Array.from({ length: revealed }).map((_, index) => <span key={index} className="draw-announcement-card card-draw-step">CHAOS</span>)}
    </span>
    <span>{announcement.playerLabel} pesca {revealed}/{event.count}</span>
  </div>;
}
