type PokiApi = {
  init?: () => Promise<unknown>;
  gameLoadingFinished?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  commercialBreak?: (options?: { onStart?: () => void }) => Promise<unknown>;
  rewardedBreak?: (options?: { onStart?: () => void }) => Promise<boolean>;
};

declare global {
  interface Window {
    PokiSDK?: PokiApi;
  }
}

const isPokiBuild = import.meta.env.VITE_POKI_BUILD === "1";
let sdkReady: Promise<void> | null = null;
let lastGameplayEvent: "start" | "stop" | null = null;

function loadScript(src: string) {
  return new Promise<void>((resolve) => {
    if (typeof document === "undefined") return resolve();
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });
}

export function initializePlatformSdk() {
  if (sdkReady) return sdkReady;
  sdkReady = (async () => {
    if (isPokiBuild) {
      await loadScript("https://game-cdn.poki.com/scripts/v2/poki-sdk.js");
      try { await window.PokiSDK?.init?.(); } catch { /* continue without SDK */ }
      window.PokiSDK?.gameLoadingFinished?.();
      return;
    }
    if (import.meta.env.VITE_CRAZYGAMES_STATIC === "1") {
      await loadScript("https://sdk.crazygames.com/crazygames-sdk-v2.js");
    }
  })();
  return sdkReady;
}

export function platformGameplayStart() {
  if (lastGameplayEvent === "start") return;
  lastGameplayEvent = "start";
  void initializePlatformSdk().then(() => {
    if (isPokiBuild) window.PokiSDK?.gameplayStart?.();
  });
}

export function platformGameplayStop() {
  if (lastGameplayEvent === "stop") return;
  lastGameplayEvent = "stop";
  void initializePlatformSdk().then(() => {
    if (isPokiBuild) window.PokiSDK?.gameplayStop?.();
  });
}

export async function platformCommercialBreak() {
  if (!isPokiBuild) return;
  await initializePlatformSdk();
  try { await window.PokiSDK?.commercialBreak?.({ onStart: platformGameplayStop }); } catch { /* continue after ad failure */ }
}

export async function platformRewardedBreak() {
  if (!isPokiBuild) return false;
  await initializePlatformSdk();
  try { return Boolean(await window.PokiSDK?.rewardedBreak?.({ onStart: platformGameplayStop })); } catch { return false; }
}

export { isPokiBuild };
