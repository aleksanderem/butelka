/** Fragment stanu gry potrzebny do rozstrzygnięcia przycisku/gestu „wstecz" na Androidzie. */
export interface BackState {
  stage: "entry" | "profile" | "room";
  playersOpen: boolean;
  confirmLeaveOpen: boolean;
  settingsOpen: boolean;
  globalSettingsOpen: boolean;
  categoriesOpen: boolean;
  updateOpen: boolean;
}

export type BackAction =
  | "closePlayers"
  | "closeLeaveConfirm"
  | "closeRoomSettings"
  | "requestLeave"
  | "leaveProfile"
  | "closeGlobalSettings"
  | "closeCategories"
  | "dismissUpdate"
  | "exitApp";

/**
 * Co ma zrobić „wstecz" przy danym stanie. Kolejność = priorytet: najpierw okna nad ekranem,
 * potem cofnięcie o jeden poziom, na ekranie startowym domyślne wyjście z gry.
 * Stany lokalne ekranów (karuzela info, szczegół kategorii) obsługują same ekrany.
 */
export function backAction(state: Readonly<BackState>): BackAction {
  if (state.playersOpen) return "closePlayers";
  if (state.confirmLeaveOpen) return "closeLeaveConfirm";

  if (state.stage === "room") {
    return state.settingsOpen ? "closeRoomSettings" : "requestLeave";
  }
  if (state.stage === "profile") return "leaveProfile";

  if (state.globalSettingsOpen) return "closeGlobalSettings";
  if (state.categoriesOpen) return "closeCategories";
  if (state.updateOpen) return "dismissUpdate";
  return "exitApp";
}

/** Ile czasu (ms) na drugie „wstecz", które wychodzi z gry. */
export const EXIT_WINDOW_MS = 2000;

/** Czy to „wstecz" ma wyjść z gry: tylko gdy poprzednie było najwyżej EXIT_WINDOW_MS temu. */
export function shouldExitApp(lastPressAt: number | null, now: number): boolean {
  if (lastPressAt === null) return false;
  const elapsed = now - lastPressAt;
  return elapsed >= 0 && elapsed <= EXIT_WINDOW_MS;
}
