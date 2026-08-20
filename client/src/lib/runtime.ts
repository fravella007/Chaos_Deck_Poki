import { Capacitor } from "@capacitor/core";

const configuredMultiplayerUrl = String(import.meta.env.VITE_MULTIPLAYER_API_URL ?? "")
  .trim()
  .replace(/\/+$/, "");

const isCrazyGamesStaticBuild =
  import.meta.env.VITE_CRAZYGAMES_STATIC === "1" &&
  !Capacitor.isNativePlatform() &&
  !configuredMultiplayerUrl;

export { isCrazyGamesStaticBuild };

export const multiplayerApiUrl = configuredMultiplayerUrl;
export const hasExternalMultiplayer = Boolean(multiplayerApiUrl);

export function externalTrpcUrl() {
  if (multiplayerApiUrl) {
    return multiplayerApiUrl.endsWith("/api/trpc")
      ? multiplayerApiUrl
      : `${multiplayerApiUrl}/api/trpc`;
  }

  return "/api/trpc";
}
