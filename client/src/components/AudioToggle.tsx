import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AmbientMusicStatus } from "@/lib/audio";

export function AudioToggle({ status, toggle }: { status: AmbientMusicStatus; toggle: () => void }) {
  const activate = (event: React.SyntheticEvent<HTMLButtonElement>) => {
    event.preventDefault();
    toggle();
  };
  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle();
  };
  const isPlaying = status === "playing";
  const helperText = status === "blocked" || status === "error"
    ? "Clicca per consentire o ritentare la musica"
    : status === "waiting"
      ? "Clicca per attivare l’audio del dispositivo"
      : isPlaying ? "Musica attiva" : "Musica disattivata";
  return <div className="relative inline-flex items-center">
  <Button
    type="button"
    data-audio-toggle="true"
    variant="outline"
    size="sm"
    title={helperText}
    aria-label={isPlaying ? "Disattiva musica" : "Avvia musica"}
    aria-describedby="audio-toggle-help"
    onClick={activate}
    className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
  >
    {isPlaying ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
    <span className="hidden sm:inline ml-1.5">{isPlaying ? "Musica" : "Avvia musica"}</span>
  </Button>
  <span id="audio-toggle-help" className="sr-only" aria-live="polite">{helperText}</span>
  </div>;
}
