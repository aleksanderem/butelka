import { describe, expect, it } from "vitest";

import { deriveEntitlements, isCategoryUnlocked } from "@/iap/entitlements";
import { PREMIUM_CATEGORIES } from "@/iap/products";

describe("deriveEntitlements", () => {
  it("brak zakupow => nic nie odblokowane", () => {
    const e = deriveEntitlements([]);
    expect(e.hasPro).toBe(false);
    expect(e.ownedCategories.size).toBe(0);
  });

  it("PRO odblokowuje wszystkie 3 kategorie", () => {
    const e = deriveEntitlements(["com.butelka.game.pro"]);
    expect(e.hasPro).toBe(true);
    expect([...e.ownedCategories].sort()).toEqual(["couple_hot", "group_hot", "party"]);
  });

  it("pojedynczy produkt odblokowuje tylko swoja kategorie", () => {
    const e = deriveEntitlements(["com.butelka.game.party"]);
    expect(e.hasPro).toBe(false);
    expect([...e.ownedCategories]).toEqual(["party"]);
  });

  it("nieznane ID jest ignorowane", () => {
    const e = deriveEntitlements(["com.butelka.game.unknown"]);
    expect(e.hasPro).toBe(false);
    expect(e.ownedCategories.size).toBe(0);
  });
});

describe("deriveEntitlements z reviewerUnlock", () => {
  it("reviewerUnlock = true bez zakupów => PRO i wszystkie kategorie premium", () => {
    const e = deriveEntitlements([], { reviewerUnlock: true });
    expect(e.hasPro).toBe(true);
    expect([...e.ownedCategories].sort()).toEqual([...PREMIUM_CATEGORIES].sort());
  });

  it("reviewerUnlock = false zachowuje się jak bez opcji", () => {
    const e = deriveEntitlements(["com.butelka.game.party"], { reviewerUnlock: false });
    expect(e.hasPro).toBe(false);
    expect([...e.ownedCategories]).toEqual(["party"]);
  });

  it("reviewerUnlock odblokowuje każdą kategorię premium w isCategoryUnlocked", () => {
    const e = deriveEntitlements([], { reviewerUnlock: true });
    for (const cat of PREMIUM_CATEGORIES) {
      expect(isCategoryUnlocked(cat, e)).toBe(true);
    }
  });

  it("nie mutuje wejściowej listy", () => {
    const ids = Object.freeze(["com.butelka.game.party"]);
    expect(() => deriveEntitlements(ids, { reviewerUnlock: true })).not.toThrow();
    expect(ids).toEqual(["com.butelka.game.party"]);
  });
});

describe("isCategoryUnlocked", () => {
  it("kategoria nie-premium jest zawsze odblokowana", () => {
    expect(isCategoryUnlocked("classic", deriveEntitlements([]))).toBe(true);
    expect(isCategoryUnlocked("teen", deriveEntitlements([]))).toBe(true);
    expect(isCategoryUnlocked("couple", deriveEntitlements([]))).toBe(true);
  });

  it("premium zablokowana bez zakupu, odblokowana z PRO lub wlasnym produktem", () => {
    expect(isCategoryUnlocked("party", deriveEntitlements([]))).toBe(false);
    expect(isCategoryUnlocked("party", deriveEntitlements(["com.butelka.game.pro"]))).toBe(true);
    expect(isCategoryUnlocked("party", deriveEntitlements(["com.butelka.game.party"]))).toBe(true);
    expect(isCategoryUnlocked("group_hot", deriveEntitlements(["com.butelka.game.party"]))).toBe(
      false
    );
  });
});
