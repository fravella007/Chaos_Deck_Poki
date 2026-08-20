type CrazyEnvironment = "local" | "crazygames" | "disabled";
type CrazySdk = {
  environment?: CrazyEnvironment;
  getEnvironment?: (callback: (error: unknown, environment: CrazyEnvironment) => void) => void;
  game?: { gameplayStart?: () => void; gameplayStop?: () => void; inviteLink?: { show?: () => void; get?: (callback: (error: unknown, link?: string) => void) => void } };
  user?: { getUser?: (callback: (error: unknown, user?: { username?: string; profilePictureUrl?: string }) => void) => void };
};

declare global { interface Window { CrazyGames?: { SDK?: CrazySdk }; } }

const sdk = () => typeof window !== "undefined" ? window.CrazyGames?.SDK : undefined;
export const isCrazyGames = () => typeof window !== "undefined" && (window.location.hostname.endsWith("crazygames.com") || new URLSearchParams(window.location.search).get("useLocalSdk") === "true");

function resolveEnabledSdk(action: (api: CrazySdk) => void) {
  const api = sdk();
  if (!api || api.environment === "disabled") return;
  if (api.environment === "local" || api.environment === "crazygames") {
    action(api);
    return;
  }
  // The SDK may expose the environment asynchronously. Do not call any game API
  // until it confirms a supported environment; this prevents preview HTML5 SDK errors.
  api.getEnvironment?.((_error, environment) => {
    if (environment !== "disabled" && (environment === "local" || environment === "crazygames")) action(api);
  });
}

export function withCrazySdk(action: (api: CrazySdk) => void) {
  resolveEnabledSdk(action);
}

export function gameplayStart() { resolveEnabledSdk(api => api.game?.gameplayStart?.()); }
export function gameplayStop() { resolveEnabledSdk(api => api.game?.gameplayStop?.()); }
export function happyTime() { resolveEnabledSdk(api => (api.game as any)?.happytime?.()); }
export function showInvite() { resolveEnabledSdk(api => api.game?.inviteLink?.show?.()); }
export function getInviteLink(): Promise<string | null> {
  return new Promise(resolve => {
    resolveEnabledSdk(api => {
      if (!api.game?.inviteLink?.get) return resolve(null);
      api.game.inviteLink.get((_error, link) => resolve(link || null));
    });
    if (!sdk() || sdk()?.environment === "disabled") resolve(null);
  });
}
export function getCrazyUser(): Promise<{ username?: string; profilePictureUrl?: string } | null> {
  return new Promise(resolve => {
    resolveEnabledSdk(api => {
      if (!api.user?.getUser) return resolve(null);
      api.user.getUser((_error, user) => resolve(user || null));
    });
    if (!sdk() || sdk()?.environment === "disabled") resolve(null);
  });
}
export function getInviteRoomCode() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  return (params.get("roomCode") || params.get("room") || params.get("roomId") || "").toUpperCase() || null;
}
export function reportEnvironment() {
  const api = sdk();
  if (!api || api.environment === "disabled") return;
  api.getEnvironment?.((_error, environment) => { if (typeof console !== "undefined") console.info(`[CHAOS DECK] CrazyGames environment: ${environment}`); });
}
