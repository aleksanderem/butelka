import { describe, expect, it, vi } from "vitest";

import {
  type AppUpdate,
  canShowUpdateScreen,
  CHECK_INTERVAL_MS,
  isUpdateAvailable,
  LATER_MS,
  openFirst,
  parseBuild,
  parseDismissed,
  parseUpdate,
  shouldCheck,
  shouldPrompt,
  storeUrls,
} from "@/game/app-update";

const NOW = 1_800_000_000_000;

const doc = (patch: Record<string, unknown> = {}): Record<string, unknown> => ({
  $id: "android",
  build: 6,
  version: "1.2.0",
  notesPl: "Pierwsza\nDruga",
  notesEn: "First\nSecond",
  ...patch,
});

const update: AppUpdate = {
  build: 6,
  version: "1.2.0",
  notesPl: ["Pierwsza", "Druga"],
  notesEn: ["First", "Second"],
};

describe("parseUpdate", () => {
  it("czyta poprawny dokument i pomija pola techniczne", () => {
    expect(parseUpdate(doc())).toEqual(update);
  });

  it.each([null, undefined, "tekst", 7, [], {}])("zły kształt (%o) -> null", (value) => {
    expect(parseUpdate(value)).toBeNull();
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "6", null, undefined])(
    "build %o -> null",
    (build) => {
      expect(parseUpdate(doc({ build }))).toBeNull();
    }
  );

  it.each(["", "   ", 12, null, undefined])("wersja %o -> null", (version) => {
    expect(parseUpdate(doc({ version }))).toBeNull();
  });

  it("przycina wersję", () => {
    expect(parseUpdate(doc({ version: " 1.2.0 " }))?.version).toBe("1.2.0");
  });

  it("przycina linie i pomija puste, także z końcami wierszy z Windows", () => {
    expect(parseUpdate(doc({ notesPl: "  Raz \r\n\r\n   \nDwa\n" }))?.notesPl).toEqual([
      "Raz",
      "Dwa",
    ]);
  });

  it("zostawia najwyżej 8 poprawek", () => {
    const lines = Array.from({ length: 10 }, (_, i) => `Poprawka ${i + 1}`);
    const parsed = parseUpdate(doc({ notesPl: lines.join("\n"), notesEn: lines.join("\n") }));
    expect(parsed?.notesPl).toEqual(lines.slice(0, 8));
    expect(parsed?.notesEn).toEqual(lines.slice(0, 8));
  });

  it.each(["", " \n ", null, undefined])("brak EN (%o) -> teksty PL", (notesEn) => {
    expect(parseUpdate(doc({ notesEn }))?.notesEn).toEqual(["Pierwsza", "Druga"]);
  });

  it("brak PL przy wypełnionym EN -> teksty EN", () => {
    expect(parseUpdate(doc({ notesPl: "" }))?.notesPl).toEqual(["First", "Second"]);
  });

  it("bez żadnej poprawki -> null", () => {
    expect(parseUpdate(doc({ notesPl: " \n ", notesEn: "" }))).toBeNull();
  });

  it.each([{ notesPl: 5 }, { notesPl: ["a"] }, { notesEn: 5 }, { notesEn: {} }])(
    "poprawki złego typu (%o) -> null",
    (patch) => {
      expect(parseUpdate(doc(patch))).toBeNull();
    }
  );
});

describe("parseBuild", () => {
  it("czyta numer z Androida (liczba) i z iOS (tekst)", () => {
    expect(parseBuild(5)).toBe(5);
    expect(parseBuild("13")).toBe(13);
  });

  it.each([undefined, null, "", " ", "1.2.3", "abc", 0, -2, 1.5, Number.NaN, true])(
    "%o -> null",
    (value) => {
      expect(parseBuild(value)).toBeNull();
    }
  );
});

describe("isUpdateAvailable", () => {
  it("tylko nowszy build jest aktualizacją", () => {
    expect(isUpdateAvailable(update, 5)).toBe(true);
    expect(isUpdateAvailable(update, 6)).toBe(false);
    expect(isUpdateAvailable(update, 7)).toBe(false);
  });

  it("nieznany własny numer -> nigdy", () => {
    expect(isUpdateAvailable(update, null)).toBe(false);
  });

  it("brak danych o aktualizacji -> nigdy", () => {
    expect(isUpdateAvailable(null, 5)).toBe(false);
  });
});

describe("shouldPrompt", () => {
  it("„Później” działa 24 godziny", () => {
    expect(LATER_MS).toBe(24 * 60 * 60 * 1000);
  });

  it("nowa wersja bez „Później” -> pokaż", () => {
    expect(shouldPrompt(update, 5, null, NOW)).toBe(true);
  });

  it("brak aktualizacji albo nieznany własny numer -> nie pokazuj", () => {
    expect(shouldPrompt(update, 6, null, NOW)).toBe(false);
    expect(shouldPrompt(update, null, null, NOW)).toBe(false);
    expect(shouldPrompt(null, 5, null, NOW)).toBe(false);
  });

  it("„Później” ukrywa ten build do końca 24 godzin", () => {
    const dismissed = { build: 6, at: NOW };
    expect(shouldPrompt(update, 5, dismissed, NOW)).toBe(false);
    expect(shouldPrompt(update, 5, dismissed, NOW + LATER_MS - 1)).toBe(false);
    expect(shouldPrompt(update, 5, dismissed, NOW + LATER_MS)).toBe(true);
  });

  it("nowszy build pokazuje się od razu", () => {
    expect(shouldPrompt({ ...update, build: 7 }, 5, { build: 6, at: NOW }, NOW)).toBe(true);
  });

  it("cofnięty zegar telefonu nie ukrywa aktualizacji na zawsze", () => {
    expect(shouldPrompt(update, 5, { build: 6, at: NOW }, NOW - 1)).toBe(true);
  });
});

describe("parseDismissed", () => {
  it("czyta zapis „Później”", () => {
    expect(parseDismissed(JSON.stringify({ build: 6, at: NOW }))).toEqual({ build: 6, at: NOW });
  });

  it.each([
    null,
    "",
    "nie-json",
    "null",
    "[]",
    "7",
    "{}",
    '{"build":6}',
    '{"at":1}',
    '{"build":"6","at":1}',
    '{"build":0,"at":1}',
    '{"build":1.5,"at":1}',
    '{"build":6,"at":"1"}',
    '{"build":6,"at":null}',
    '{"build":6,"at":-1}',
  ])("uszkodzony zapis (%o) -> null", (raw) => {
    expect(parseDismissed(raw)).toBeNull();
  });
});

describe("shouldCheck", () => {
  it("sprawdza najwyżej raz na godzinę", () => {
    expect(CHECK_INTERVAL_MS).toBe(60 * 60 * 1000);
    expect(shouldCheck(null, NOW)).toBe(true);
    expect(shouldCheck(NOW, NOW + CHECK_INTERVAL_MS - 1)).toBe(false);
    expect(shouldCheck(NOW, NOW + CHECK_INTERVAL_MS)).toBe(true);
  });

  it("cofnięty zegar telefonu nie blokuje sprawdzania", () => {
    expect(shouldCheck(NOW, NOW - 1)).toBe(true);
  });
});

describe("canShowUpdateScreen", () => {
  const entry = { stage: "entry", globalSettingsOpen: false, categoriesOpen: false } as const;

  it("tylko na czystym ekranie startowym", () => {
    expect(canShowUpdateScreen(entry)).toBe(true);
    expect(canShowUpdateScreen({ ...entry, globalSettingsOpen: true })).toBe(false);
    expect(canShowUpdateScreen({ ...entry, categoriesOpen: true })).toBe(false);
  });

  it("nigdy w pokoju ani przy tworzeniu profilu", () => {
    expect(canShowUpdateScreen({ ...entry, stage: "room" })).toBe(false);
    expect(canShowUpdateScreen({ ...entry, stage: "profile" })).toBe(false);
  });
});

describe("storeUrls", () => {
  it("Android: aplikacja sklepu, potem strona", () => {
    expect(storeUrls("android")).toEqual([
      "market://details?id=com.butelka.game",
      "https://play.google.com/store/apps/details?id=com.butelka.game",
    ]);
  });

  it("iOS: App Store", () => {
    expect(storeUrls("ios")).toEqual(["https://apps.apple.com/app/id6780188325"]);
  });

  it("inne platformy: brak adresów", () => {
    expect(storeUrls("web")).toEqual([]);
  });
});

describe("openFirst", () => {
  it("pierwszy działający adres kończy próby", async () => {
    const open = vi.fn(async () => true);
    expect(await openFirst(["a", "b"], open)).toBe(true);
    expect(open.mock.calls).toEqual([["a"]]);
  });

  it("po błędzie próbuje następnego adresu", async () => {
    const open = vi.fn(async (url: string) => {
      if (url === "a") throw new Error("brak sklepu");
    });
    expect(await openFirst(["a", "b"], open)).toBe(true);
    expect(open.mock.calls).toEqual([["a"], ["b"]]);
  });

  it("gdy żaden nie działa -> false", async () => {
    const open = vi.fn(async () => {
      throw new Error("nie");
    });
    expect(await openFirst(["a", "b"], open)).toBe(false);
    expect(await openFirst([], open)).toBe(false);
  });
});
