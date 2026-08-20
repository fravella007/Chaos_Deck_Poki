import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { isVibrationEnabled, setVibrationEnabled, shouldNotifyTurn, vibrateTurnStart, vibrateVolumeChange } from "./turnFeedback";

describe("CHAOS DECK turn feedback", () => {
  const values = new Map<string, string>();
  beforeEach(() => { values.clear(); Object.defineProperty(globalThis, "window", { configurable:true, value:{ localStorage:{ getItem:(key:string)=>values.get(key)??null, setItem:(key:string,value:string)=>values.set(key,value), removeItem:(key:string)=>values.delete(key) }, setTimeout } }); });
  afterEach(() => { delete (globalThis as {window?:unknown}).window; });
  it("persists the vibration preference", () => { const vibrate=vi.fn(()=>true); setVibrationEnabled(false); expect(isVibrationEnabled()).toBe(false); expect(vibrateTurnStart({vibrate})).toBe(false); setVibrationEnabled(true); expect(isVibrationEnabled()).toBe(true); });
  it("notifies only when the turn changes", () => { expect(shouldNotifyTurn(null,4)).toBe(true); expect(shouldNotifyTurn(4,4)).toBe(false); expect(shouldNotifyTurn(4,5)).toBe(true); });
  it("falls back silently when vibration is unavailable", () => { expect(vibrateTurnStart(null)).toBe(false); expect(vibrateVolumeChange(null)).toBe(false); });
});
