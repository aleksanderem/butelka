import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Card, ContentBundle } from "@/game/content-types";
import {
  DEFAULT_SELECTION,
  hasEnabledModes,
  parseSelection,
  pickCardText,
  serializeSelection,
  withLevel,
} from "@/game/content-selection";
import { truthPrompts } from "@/game/prompts";

// Paczka treści w pamięci sterowana z testu (null = offline, brak paczki).
const content = vi.hoisted(() => ({ bundle: null as ContentBundle | null }));

vi.mock("@/game/content-client", () => ({ getCachedContent: () => content.bundle }));
vi.mock("@/game/language", () => ({ cardText: (card: Card) => card.textPl }));

function card(patch: Partial<Card>): Card {
  return {
    cardId: "c1",
    categoryId: "classic_fun",
    modeGroup: "classic",
    context: "group",
    ageGate: "13+",
    cardType: "truth",
    sexualLevel: "none",
    intensity: 1,
    contactLevel: "none",
    publicPrivate: "public",
    textPl: "Karta Classic",
    altSoftPl: "",
    altHardPl: "",
    textEn: "",
    altSoftEn: "",
    altHardEn: "",
    tags: [],
    enabled: true,
    ...patch,
  };
}

function bundleWith(cards: Card[]): ContentBundle {
  return {
    version: 1,
    publishedAt: 0,
    counts: { categories: 0, cards: cards.length, settings: 0 },
    checksum: "",
    modeGroups: [],
    categories: [],
    settings: [],
    cards,
  };
}

const EMPTY_NEW_SHAPE = JSON.stringify({ levels: {}, disabledCategories: [], filters: {} });

beforeEach(() => {
  content.bundle = null;
});

describe("parseSelection", () => {
  it("nowy kształt z wyłączonymi wszystkimi trybami zostaje pusty", () => {
    const parsed = parseSelection(EMPTY_NEW_SHAPE);
    expect(parsed.levels).toEqual({});
    expect(hasEnabledModes(parsed)).toBe(false);
  });

  it("nowy kształt z samymi zerami zostaje pusty i zachowuje filtry", () => {
    const parsed = parseSelection(
      JSON.stringify({ levels: { classic: 0, party: 0 }, filters: { no_touch_filter: true } })
    );
    expect(parsed.levels).toEqual({});
    expect(parsed.filters).toEqual({ no_touch_filter: true });
  });

  it("wyłączenie ostatniego trybu przeżywa zapis i odczyt", () => {
    const off = withLevel(parseSelection(serializeSelection(DEFAULT_SELECTION)), "classic", 0);
    expect(parseSelection(serializeSelection(off)).levels).toEqual({});
  });

  it.each([
    ["brak pola", undefined],
    ["null", null],
    ["pusty tekst", ""],
    ["zepsuty JSON", "{levels:"],
    ["JSON, który nie jest obiektem", "null"],
    ["stary płaski kształt bez poprawnych trybów", JSON.stringify({ couples: 3 })],
    ["pusty stary kształt", "{}"],
  ])("%s -> domyślny Classic", (_label, json) => {
    expect(parseSelection(json).levels).toEqual(DEFAULT_SELECTION.levels);
  });

  it("stary płaski kształt z trybem czyta poziom", () => {
    expect(parseSelection(JSON.stringify({ party: 2 })).levels).toEqual({ party: 2 });
  });

  it("częściowy wybór (Classic Łagodne) działa jak dotąd", () => {
    const parsed = parseSelection(JSON.stringify({ levels: { classic: 1 } }));
    expect(parsed.levels).toEqual({ classic: 1 });
    expect(hasEnabledModes(parsed)).toBe(true);
  });
});

describe("pickCardText", () => {
  it("pusty dobór: nie losuje z wbudowanych promptów, nawet offline", () => {
    expect(pickCardText(EMPTY_NEW_SHAPE, "prawda")).toBeNull();
  });

  it("pusty dobór: nie losuje także z paczki", () => {
    content.bundle = bundleWith([card({})]);
    expect(pickCardText(EMPTY_NEW_SHAPE, "prawda")).toBeNull();
  });

  it("brak paczki offline przy włączonym trybie: zostaje fallback do wbudowanych promptów", () => {
    const text = pickCardText(serializeSelection(DEFAULT_SELECTION), "prawda");
    expect(truthPrompts).toContain(text);
  });

  it("z paczką i włączonym trybem losuje kartę z puli", () => {
    content.bundle = bundleWith([card({ textPl: "Karta Classic [grupowe]" })]);
    expect(pickCardText(JSON.stringify({ levels: { classic: 1 } }), "prawda")).toBe(
      "Karta Classic"
    );
  });
});
