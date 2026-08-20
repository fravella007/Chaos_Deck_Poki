import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { safeStorage } from "./safeStorage";

export const MUSIC_TRACKS = {
  home: "audio/home.mp3",
  lobby: "audio/lobby.mp3",
  game: "audio/game.mp3",
} as const;

const MUSIC_KEY = "chaos-deck-music-enabled-v3";
const MUSIC_VOLUME_KEY = "chaos-deck-music-volume-v1";
const EFFECTS_VOLUME_KEY = "chaos-deck-effects-volume-v1";
const AUDIO_DOCUMENT_BASE = typeof document !== "undefined" && document.baseURI
  ? new URL("./", document.baseURI).href
  : "";

export function resolveAudioTrack(track: string, _isNative = Capacitor.isNativePlatform()) {
  if (/^[a-z][a-z\d+.-]*:/i.test(track)) return track;
  if (AUDIO_DOCUMENT_BASE) {
    return new URL(track.replace(/^\/+/, ""), AUDIO_DOCUMENT_BASE).href;
  }
  return track;
}
const AUDIO_SETTINGS_EVENT = "chaos-audio-settings";
let ambientAudio: HTMLAudioElement | null = null;
let ambientTrack = "";

export type AudioVolumes = {
  musicVolume: number;
  effectsVolume: number;
  setMusicVolume: (value: number) => void;
  setEffectsVolume: (value: number) => void;
};

function clampVolume(value: number) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function readVolume(key: string, fallback: number) {
  if (typeof window === "undefined") return fallback;
  const stored = Number(safeStorage.getItem("local", key));
  return safeStorage.getItem("local", key) === null ? fallback : clampVolume(stored);
}

function writeVolume(key: string, value: number) {
  if (typeof window === "undefined") return;
  safeStorage.setItem("local", key, String(clampVolume(value)));
  window.dispatchEvent(new Event(AUDIO_SETTINGS_EVENT));
}

export function getMusicVolume() {
  return readVolume(MUSIC_VOLUME_KEY, 0.18);
}

export function getEffectsVolume() {
  return readVolume(EFFECTS_VOLUME_KEY, 1);
}

export function useAudioVolumes(): AudioVolumes {
  const [musicVolume, setMusicVolumeState] = useState(() => getMusicVolume());
  const [effectsVolume, setEffectsVolumeState] = useState(() => getEffectsVolume());
  useEffect(() => {
    const sync = () => {
      setMusicVolumeState(getMusicVolume());
      setEffectsVolumeState(getEffectsVolume());
    };
    window.addEventListener(AUDIO_SETTINGS_EVENT, sync);
    return () => window.removeEventListener(AUDIO_SETTINGS_EVENT, sync);
  }, []);
  const setMusicVolume = useCallback((value: number) => writeVolume(MUSIC_VOLUME_KEY, value), []);
  const setEffectsVolume = useCallback((value: number) => writeVolume(EFFECTS_VOLUME_KEY, value), []);
  return { musicVolume, effectsVolume, setMusicVolume, setEffectsVolume };
}

function getAmbientAudio(track: string) {
  const resolvedTrack = resolveAudioTrack(track);
  if (!resolvedTrack || typeof window === "undefined") return null;
  if (!ambientAudio) {
    ambientAudio = new Audio();
    ambientAudio.setAttribute?.("aria-hidden", "true");
    if ("style" in ambientAudio) ambientAudio.style.display = "none";
    ambientAudio.muted = false;
    if (typeof Node !== "undefined" && ambientAudio instanceof Node) document.body?.appendChild(ambientAudio);
    ambientAudio.loop = true;
    ambientAudio.autoplay = false;
    ambientAudio.preload = "auto";
    ambientAudio.volume = getMusicVolume();
    ambientAudio.setAttribute("playsinline", "true");
  }
  if (ambientTrack !== resolvedTrack) {
    ambientAudio.pause();
    ambientAudio.src = resolvedTrack;
    ambientTrack = resolvedTrack;
    ambientAudio.load();
  }
  return ambientAudio;
}

export type AmbientMusicStatus = "off" | "waiting" | "playing" | "blocked" | "error";

export function shouldResumeAmbientMusic(enabled: boolean, paused: boolean) {
  return enabled && paused;
}

function isAudioToggleTarget(target: EventTarget | null) {
  return typeof Element !== "undefined" && target instanceof Element && Boolean(target.closest("[data-audio-toggle]"));
}

async function tryPlay(audio: HTMLAudioElement | null) {
  if (!audio) return false;
  try {
    if (audio.error || audio.readyState === 0) audio.load();
    await audio.play();
    return true;
  } catch {
    return false;
  }
}

export type SoundKind = "select" | "discard" | "ability";

export function getCardSoundProfile(kind: SoundKind) {
  if (kind === "ability") return { type: "square" as OscillatorType, start: 330, end: 990, attack: 0.018, release: 0.38, gain: 0.14 };
  if (kind === "discard") return { type: "triangle" as OscillatorType, start: 220, end: 110, attack: 0.012, release: 0.22, gain: 0.12 };
  return { type: "sine" as OscillatorType, start: 520, end: 760, attack: 0.012, release: 0.14, gain: 0.08 };
}

export function playCardSound(kind: SoundKind) {
  if (typeof window === "undefined") return;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const profile = getCardSoundProfile(kind);
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const effectsVolume = getEffectsVolume();
  const now = context.currentTime;
  oscillator.type = profile.type;
  oscillator.frequency.setValueAtTime(profile.start, now);
  oscillator.frequency.exponentialRampToValueAtTime(profile.end, now + profile.release * 0.7);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(profile.gain * effectsVolume, now + profile.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.release);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + profile.release + 0.02);
  oscillator.addEventListener("ended", () => void context.close());
  void context.resume?.();
}

export function useAmbientMusic(track: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { musicVolume } = useAudioVolumes();
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === "undefined") return true;
    return safeStorage.getItem("local", MUSIC_KEY) !== "false";
  });
  const enabledRef = useRef(enabled);
  const backgroundedRef = useRef(false);
  const wasPlayingBeforeBackgroundRef = useRef(false);
  const [status, setStatus] = useState<AmbientMusicStatus>(() => enabled ? "waiting" : "off");

  const start = useCallback(async () => {
    const audio = getAmbientAudio(track);
    if (!audio) return false;
    audioRef.current = audio;
    enabledRef.current = true;
    setEnabled(true);
    setStatus("waiting");
    const playing = await tryPlay(audio);
    setStatus(playing ? "playing" : "blocked");
    return playing;
  }, [track]);

  const stop = useCallback(() => {
    enabledRef.current = false;
    wasPlayingBeforeBackgroundRef.current = false;
    audioRef.current?.pause();
    setEnabled(false);
    setStatus("off");
  }, []);

  useEffect(() => {
    const audio = getAmbientAudio(track);
    if (audio) audio.volume = musicVolume;
    if (!audio) return;
    audioRef.current = audio;
    const onPlaying = () => setStatus("playing");
    const onPause = () => {
      if (enabledRef.current) setStatus("blocked");
      else setStatus("off");
    };
    const onError = () => setStatus("error");
    const pauseForBackground = () => {
      if (!enabledRef.current) return;
      backgroundedRef.current = true;
      wasPlayingBeforeBackgroundRef.current = !audio.paused;
      audio.pause();
      if (wasPlayingBeforeBackgroundRef.current) setStatus("waiting");
    };
    const resumeFromBackground = () => {
      if (!backgroundedRef.current) return;
      backgroundedRef.current = false;
      if (wasPlayingBeforeBackgroundRef.current && enabledRef.current) {
        wasPlayingBeforeBackgroundRef.current = false;
        void start();
      }
    };
    const gestureStart = (event: Event) => {
      if (isAudioToggleTarget(event.target) || backgroundedRef.current || document.visibilityState !== "visible") return;
      if (shouldResumeAmbientMusic(enabledRef.current, audio.paused)) void start();
    };
    const resumeOnVisibility = () => {
      if (document.visibilityState === "hidden") pauseForBackground();
      else resumeFromBackground();
    };
    const onPageHide = () => pauseForBackground();
    const onPageShow = () => resumeFromBackground();
    let removeNativeAppListener: (() => void) | undefined;
    if (Capacitor.isNativePlatform()) {
      void App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) resumeFromBackground();
        else pauseForBackground();
      }).then(listener => { removeNativeAppListener = () => void listener.remove(); });
    }
    const gestureEvents = ["pointerdown", "touchstart", "keydown"] as const;
    gestureEvents.forEach(eventName => document.addEventListener(eventName, gestureStart, { passive: true }));
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    document.addEventListener("visibilitychange", resumeOnVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("focus", gestureStart);
    if (enabledRef.current) void start();
    return () => {
      gestureEvents.forEach(eventName => document.removeEventListener(eventName, gestureStart));
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", resumeOnVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("focus", gestureStart);
      removeNativeAppListener?.();
    };
  }, [track, start, musicVolume]);

  useEffect(() => {
    enabledRef.current = enabled;
    safeStorage.setItem("local", MUSIC_KEY, String(enabled));
    if (!enabled) {
      audioRef.current?.pause();
      setStatus("off");
    } else if (status === "off") {
      void start();
    }
  }, [enabled]);

  const toggle = useCallback(() => {
    const needsRetry = status === "blocked" || status === "error";
    if (enabledRef.current && !needsRetry) stop();
    else void start();
  }, [start, stop, status]);

  return { enabled, status, start, stop, toggle };
}

