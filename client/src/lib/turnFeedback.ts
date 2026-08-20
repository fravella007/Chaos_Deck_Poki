import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { safeStorage } from "./safeStorage";

export type VibrationNavigator = Pick<Navigator, "vibrate">;

const VIBRATION_STORAGE_KEY = "chaos-deck-vibration-enabled";

type HapticPattern = number | number[];

export function isVibrationEnabled() {
  if (typeof window === "undefined") return true;
  return safeStorage.getItem("local", VIBRATION_STORAGE_KEY) !== "false";
}

export function setVibrationEnabled(enabled: boolean) {
  if (typeof window !== "undefined") safeStorage.setItem("local", VIBRATION_STORAGE_KEY, String(enabled));
}

function isNativeHapticsAvailable() {
  return Capacitor.isNativePlatform();
}

function delay(duration: number) {
  return new Promise<void>(resolve => window.setTimeout(resolve, duration));
}

async function vibrateNative(pattern: HapticPattern) {
  if (typeof pattern === "number") {
    await Haptics.vibrate({ duration: Math.max(1, pattern) });
    return;
  }

  for (let index = 0; index < pattern.length; index += 1) {
    const duration = pattern[index];
    if (duration <= 0) continue;
    if (index % 2 === 0) await Haptics.vibrate({ duration: Math.max(1, duration) });
    else await delay(duration);
  }
}

function vibrate(
  navigatorLike: VibrationNavigator | null | undefined,
  pattern: HapticPattern,
) {
  if (!isVibrationEnabled()) return false;

  if (isNativeHapticsAvailable()) {
    void vibrateNative(pattern).catch(() => undefined);
    return true;
  }

  if (!navigatorLike || typeof navigatorLike.vibrate !== "function") return false;
  try {
    return navigatorLike.vibrate(pattern);
  } catch {
    return false;
  }
}

export function vibrateTurnStart(navigatorLike?: VibrationNavigator | null) {
  if (isNativeHapticsAvailable()) {
    void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    return true;
  }
  return vibrate(navigatorLike, [120, 60, 180]);
}

export function vibrateVolumeChange(navigatorLike?: VibrationNavigator | null) {
  if (!isVibrationEnabled()) return false;
  if (isNativeHapticsAvailable()) {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    return true;
  }
  return vibrate(navigatorLike, 18);
}

export function shouldNotifyTurn(previousTurnId: number | null, nextTurnId: number | null) {
  return nextTurnId !== null && nextTurnId !== previousTurnId;
}
