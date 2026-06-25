// Efekty dźwiękowe gry (expo-audio). Bezpieczne no-op przy błędach/braku sprzętu.
// Pliki nazwane pod cel: losowanie (krążenie), wylosowanie (reveal), wybór prawda/wyzwanie, koniec czasu.

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

const SOURCES = {
  drawing: require("../../assets/audio/losowanie_gracza.wav"),
  reveal: require("../../assets/audio/wylosowanie_gracza.wav"),
  choice: require("../../assets/audio/wybor_prawda_wyzwanie.wav"),
  timeUp: require("../../assets/audio/koniec_czasu.wav"),
} as const;

type SoundKey = keyof typeof SOURCES;

let enabled = true;
let modeReady = false;
const players: Partial<Record<SoundKey, AudioPlayer>> = {};

/** Pozwól grać też przy wyciszonym dzwonku (gra imprezowa). Ustawiane raz, leniwie. */
function ensureAudioMode(): void {
  if (modeReady) {
    return;
  }
  modeReady = true;
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
}

function getPlayer(key: SoundKey): AudioPlayer | null {
  try {
    if (!players[key]) {
      players[key] = createAudioPlayer(SOURCES[key]);
    }
    return players[key] ?? null;
  } catch {
    return null;
  }
}

function play(key: SoundKey): void {
  if (!enabled) {
    return;
  }
  ensureAudioMode();
  const player = getPlayer(key);
  if (!player) {
    return;
  }
  try {
    player.seekTo(0);
    player.play();
  } catch {
    /* no-op */
  }
}

/** Globalny włącznik dźwięków (zostawione pod przyszłą zakładkę „Dźwięki”). */
export function setSoundsEnabled(on: boolean): void {
  enabled = on;
}

/** Krążenie karty (losowanie) — startuje wraz z animacją losowania. */
export const playDrawing = (): void => play("drawing");

/** Zatrzymaj dźwięk losowania (gdy wskazany zostaje szczęśliwiec). */
export function stopDrawing(): void {
  try {
    players.drawing?.pause();
  } catch {
    /* no-op */
  }
}

/** Moment wskazania szczęśliwca (reveal). */
export const playReveal = (): void => play("reveal");

/** Wybór prawda/wyzwanie (pojawia się zadanie). */
export const playChoice = (): void => play("choice");

/** Koniec czasu na zadanie. */
export const playTimeUp = (): void => play("timeUp");
