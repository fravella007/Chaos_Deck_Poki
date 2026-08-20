export type PublicRoomJoinMode = "authenticated" | "guest-login" | "account-login";

export function getPublicRoomPath(roomCode: string): string {
  return `/room/${encodeURIComponent(roomCode.trim().toUpperCase())}`;
}

export function getPublicRoomJoinMode(isAuthenticated: boolean, crazyLaunch: boolean): PublicRoomJoinMode {
  if (isAuthenticated) return "authenticated";
  return crazyLaunch ? "guest-login" : "account-login";
}
