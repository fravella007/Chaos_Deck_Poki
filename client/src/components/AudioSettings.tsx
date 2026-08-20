import React, { useState } from "react";
import { Settings2 } from "lucide-react";
import { useAudioVolumes } from "@/lib/audio";
import { isVibrationEnabled, setVibrationEnabled, vibrateVolumeChange } from "@/lib/turnFeedback";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function AudioSettings() {
  const [open, setOpen] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("openAudio"));
  const [activeSlider, setActiveSlider] = useState<"music" | "effects" | null>(null);
  const [vibrationEnabled, setVibrationEnabledState] = useState(() => isVibrationEnabled());
  const { musicVolume, effectsVolume, setMusicVolume, setEffectsVolume } = useAudioVolumes();
  const updateSlider = (kind: "music" | "effects", value: number) => {
    setActiveSlider(kind);
    vibrateVolumeChange(typeof navigator !== "undefined" ? navigator : null);
    if (kind === "music") setMusicVolume(value);
    else setEffectsVolume(value);
  };

  return (
    <div className="audio-settings-root relative">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-controls="audio-settings-panel"
        aria-label="Impostazioni audio"
        title="Impostazioni audio"
        onClick={() => setOpen(value => !value)}
        className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
      >
        <Settings2 className="w-4 h-4" />
        <span className="hidden sm:inline ml-1.5">Audio</span>
      </Button>
      {open && (
        <div id="audio-settings-panel" role="region" aria-label="Impostazioni audio" className="audio-settings-panel absolute right-0 top-full z-50 mt-2 w-[min(18rem,calc(100vw-1rem))] max-w-[calc(100vw-1rem)] rounded-xl border border-slate-700 bg-slate-950 p-3 sm:p-4 text-white shadow-2xl">
          <div className="mb-3 font-black">Impostazioni audio</div>
          <label className="block text-sm font-semibold" htmlFor="music-volume">
            Musica <span className="float-right text-slate-400">{percent(musicVolume)}</span>
          </label>
          <input id="music-volume" className={`audio-volume-slider mt-2 w-full accent-red-500 ${activeSlider === "music" ? "audio-volume-slider-active" : ""}`} type="range" min="0" max="1" step="0.01" value={musicVolume} onChange={event => updateSlider("music", Number(event.target.value))} onPointerUp={() => setActiveSlider(null)} onBlur={() => setActiveSlider(null)} />
          <label className="mt-4 block text-sm font-semibold" htmlFor="effects-volume">
            Effetti sonori <span className="float-right text-slate-400">{percent(effectsVolume)}</span>
          </label>
          <input id="effects-volume" className={`audio-volume-slider mt-2 w-full accent-emerald-500 ${activeSlider === "effects" ? "audio-volume-slider-active" : ""}`} type="range" min="0" max="1" step="0.01" value={effectsVolume} onChange={event => updateSlider("effects", Number(event.target.value))} onPointerUp={() => setActiveSlider(null)} onBlur={() => setActiveSlider(null)} />
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
            <div>
              <label htmlFor="vibration-toggle" className="text-sm font-semibold">Vibrazione</label>
              <p className="text-xs text-slate-400">Turni, penalità e feedback slider</p>
            </div>
            <Switch id="vibration-toggle" checked={vibrationEnabled} onCheckedChange={enabled => { setVibrationEnabledState(enabled); setVibrationEnabled(enabled); }} aria-label="Attiva vibrazione" />
          </div>
          <p className="mt-3 text-xs text-slate-400">Volumi e vibrazione vengono salvati su questo dispositivo.</p>
        </div>
      )}
    </div>
  );
}
