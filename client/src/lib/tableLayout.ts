export type SeatPosition = { left: string; top: string };

export function getSeatCoordinates(index: number, total: number): SeatPosition {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
  const radiusX = 42;
  const radiusY = 37;
  return {
    left: `${50 + Math.cos(angle) * radiusX}%`,
    top: `${50 + Math.sin(angle) * radiusY}%`,
  };
}

/** Anchor used by draw flights: the card-back/player icon sits slightly below the seat label. */
export function getSeatIconCoordinates(index: number, total: number): SeatPosition {
  const seat = getSeatCoordinates(index, total);
  return { left: seat.left, top: `calc(${seat.top} + 4%)` };
}
