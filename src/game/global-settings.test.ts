import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Card } from "@/game/content-types";
import {
  hasEnabledModes,
  parseSelection,
  serializeSelection,
  withLevel,
} from "@/game/content-selection";
import {
  EMPTY_GLOBAL_SETTINGS,
  loadGlobalSettings,
  saveGlobalSettings,
} from "@/game/global-settings";

const store = new Map<string, string>();

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (k: string) => store.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
  },
}));
vi.mock("@/game/content-client", () => ({ getCachedContent: () => null }));
vi.mock("@/game/language", () => ({ cardText: (card: Card) => card.textPl }));

beforeEach(() => {
  store.clear();
});

describe("domyślny dobór treści w ustawieniach globalnych", () => {
  it("wyłączenie wszystkich trybów przeżywa zapis i ponowne wczytanie", async () => {
    const empty = withLevel(EMPTY_GLOBAL_SETTINGS.contentSelection, "classic", 0);
    await saveGlobalSettings({ ...EMPTY_GLOBAL_SETTINGS, contentSelection: empty });
    const loaded = await loadGlobalSettings();
    expect(loaded.contentSelection.levels).toEqual({});
  });

  it("nowy pokój z pustym domyślnym doborem dostaje pusty dobór, nie Classic Pełne", async () => {
    const empty = withLevel(EMPTY_GLOBAL_SETTINGS.contentSelection, "classic", 0);
    await saveGlobalSettings({ ...EMPTY_GLOBAL_SETTINGS, contentSelection: empty });
    const loaded = await loadGlobalSettings();
    // Tak jak completeProfile: dobór globalny trafia na nowo tworzony pokój jako JSON.
    const room = parseSelection(serializeSelection(loaded.contentSelection));
    expect(hasEnabledModes(room)).toBe(false);
  });

  it("brak zapisanego doboru -> domyślny Classic", async () => {
    store.set("butelka.globalSettings.v1", JSON.stringify({ name: "Ala" }));
    const loaded = await loadGlobalSettings();
    expect(loaded.contentSelection.levels).toEqual({ classic: 3 });
  });

  it("częściowy wybór (Classic Łagodne) zostaje", async () => {
    const mild = withLevel(EMPTY_GLOBAL_SETTINGS.contentSelection, "classic", 1);
    await saveGlobalSettings({ ...EMPTY_GLOBAL_SETTINGS, contentSelection: mild });
    expect((await loadGlobalSettings()).contentSelection.levels).toEqual({ classic: 1 });
  });
});

describe("domyślne imię w ustawieniach globalnych", () => {
  it("zapisane same spacje wczytują się jako puste imię", async () => {
    store.set("butelka.globalSettings.v1", JSON.stringify({ name: "   " }));
    expect((await loadGlobalSettings()).name).toBe("");
  });

  it('spacje na brzegach są ucinane: " Ola " -> "Ola"', async () => {
    store.set("butelka.globalSettings.v1", JSON.stringify({ name: " Ola " }));
    expect((await loadGlobalSettings()).name).toBe("Ola");
  });

  it("spacja między słowami zostaje", async () => {
    store.set("butelka.globalSettings.v1", JSON.stringify({ name: " Ola Nowak " }));
    expect((await loadGlobalSettings()).name).toBe("Ola Nowak");
  });
});
