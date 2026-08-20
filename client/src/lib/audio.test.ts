import { describe, expect, it } from "vitest";
import { MUSIC_TRACKS, resolveAudioTrack } from "./audio";

describe("static audio paths", () => {
  it("uses page-relative MP3 paths for the CrazyGames iframe", () => {
    expect(MUSIC_TRACKS.home).toBe("audio/home.mp3");
    expect(MUSIC_TRACKS.lobby).toBe("audio/lobby.mp3");
    expect(MUSIC_TRACKS.game).toBe("audio/game.mp3");
    expect(resolveAudioTrack(MUSIC_TRACKS.home)).toBe("audio/home.mp3");
  });
});
