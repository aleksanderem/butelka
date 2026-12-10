import { describe, expect, it } from "vitest";

import { backAction, EXIT_WINDOW_MS, shouldExitApp, type BackState } from "@/game/back-action";

const base: BackState = {
  stage: "entry",
  playersOpen: false,
  confirmLeaveOpen: false,
  settingsOpen: false,
  globalSettingsOpen: false,
  categoriesOpen: false,
  updateOpen: false,
};

const at = (patch: Partial<BackState>): BackState => ({ ...base, ...patch });

describe("backAction", () => {
  it("ekran startowy bez otwartych widoków -> wyjście z gry", () => {
    expect(backAction(base)).toBe("exitApp");
  });

  it("otwarte okno listy graczy ma najwyższy priorytet", () => {
    expect(
      backAction(at({ stage: "room", playersOpen: true, confirmLeaveOpen: true, settingsOpen: true }))
    ).toBe("closePlayers");
  });

  it("otwarte potwierdzenie wyjścia -> zamknij je", () => {
    expect(backAction(at({ stage: "room", confirmLeaveOpen: true }))).toBe("closeLeaveConfirm");
    expect(backAction(at({ stage: "room", confirmLeaveOpen: true, settingsOpen: true }))).toBe(
      "closeLeaveConfirm"
    );
  });

  it("ustawienia pokoju -> wróć do pokoju", () => {
    expect(backAction(at({ stage: "room", settingsOpen: true }))).toBe("closeRoomSettings");
  });

  it("pokój -> pytanie o wyjście", () => {
    expect(backAction(at({ stage: "room" }))).toBe("requestLeave");
  });

  it("profil -> wyjście z pokoju jak strzałka na ekranie", () => {
    expect(backAction(at({ stage: "profile" }))).toBe("leaveProfile");
  });

  it("ustawienia globalne -> zamknij", () => {
    expect(backAction(at({ globalSettingsOpen: true }))).toBe("closeGlobalSettings");
  });

  it("kategorie -> zamknij", () => {
    expect(backAction(at({ categoriesOpen: true }))).toBe("closeCategories");
  });

  it("ustawienia globalne wygrywają z kategoriami (tak jak w renderze ekranu)", () => {
    expect(backAction(at({ globalSettingsOpen: true, categoriesOpen: true }))).toBe(
      "closeGlobalSettings"
    );
  });

  it("ekran aktualizacji -> „Później” zamiast wyjścia z gry", () => {
    expect(backAction(at({ updateOpen: true }))).toBe("dismissUpdate");
  });

  it("okna nad ekranem aktualizacji zamykają się przed nim", () => {
    expect(backAction(at({ updateOpen: true, playersOpen: true }))).toBe("closePlayers");
    expect(backAction(at({ updateOpen: true, confirmLeaveOpen: true }))).toBe("closeLeaveConfirm");
  });

  it("flagi ekranu startowego nie działają poza nim", () => {
    expect(backAction(at({ stage: "room", updateOpen: true }))).toBe("requestLeave");
    expect(backAction(at({ stage: "profile", updateOpen: true }))).toBe("leaveProfile");
    expect(backAction(at({ stage: "room", globalSettingsOpen: true }))).toBe("requestLeave");
    expect(backAction(at({ stage: "profile", categoriesOpen: true }))).toBe("leaveProfile");
  });

  it("nie modyfikuje stanu wejściowego", () => {
    const state = Object.freeze(at({ stage: "room", settingsOpen: true }));
    expect(() => backAction(state)).not.toThrow();
  });
});

describe("shouldExitApp", () => {
  const first = 1_000_000;

  it("okno na drugie naciśnięcie trwa 2 sekundy", () => {
    expect(EXIT_WINDOW_MS).toBe(2000);
  });

  it("pierwsze naciśnięcie nie wychodzi z gry", () => {
    expect(shouldExitApp(null, first)).toBe(false);
  });

  it("drugie naciśnięcie w oknie wychodzi z gry", () => {
    expect(shouldExitApp(first, first)).toBe(true);
    expect(shouldExitApp(first, first + 500)).toBe(true);
  });

  it("granica okna jeszcze się liczy, milisekundę później już nie", () => {
    expect(shouldExitApp(first, first + EXIT_WINDOW_MS)).toBe(true);
    expect(shouldExitApp(first, first + EXIT_WINDOW_MS + 1)).toBe(false);
  });

  it("czas 0 to prawdziwe naciśnięcie, a nie brak naciśnięcia", () => {
    expect(shouldExitApp(0, 100)).toBe(true);
  });

  it("cofnięty zegar telefonu nie wychodzi z gry", () => {
    expect(shouldExitApp(first, first - 1)).toBe(false);
  });
});
