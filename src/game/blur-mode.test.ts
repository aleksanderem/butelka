import { describe, expect, it } from "vitest";

import {
  cardFilterRadius,
  darkTintColor,
  resolveBlurMode,
  resolveCardBlurMode,
} from "@/game/blur-mode";

describe("resolveBlurMode", () => {
  it.each([
    { os: "ios", version: "18.2", hasTarget: false },
    { os: "ios", version: "18.2", hasTarget: true },
    { os: "web", version: undefined, hasTarget: false },
    { os: "web", version: undefined, hasTarget: true },
  ])("$os (cel: $hasTarget) zawsze używa zwykłego rozmycia", (input) => {
    expect(resolveBlurMode(input)).toBe("native");
  });

  it.each([31, 34, 36])("Android %i z celem rozmywa cel", (version) => {
    expect(resolveBlurMode({ os: "android", version, hasTarget: true })).toBe("target");
  });

  it("Android bez celu dostaje pełne tło", () => {
    expect(resolveBlurMode({ os: "android", version: 34, hasTarget: false })).toBe("fallback");
  });

  it.each([24, 30])("Android %i dostaje pełne tło nawet z celem", (version) => {
    expect(resolveBlurMode({ os: "android", version, hasTarget: true })).toBe("fallback");
  });

  it.each([undefined, "nie-liczba"])("Android z nieznaną wersją (%s) dostaje pełne tło", (version) => {
    expect(resolveBlurMode({ os: "android", version, hasTarget: true })).toBe("fallback");
  });
});

describe("resolveCardBlurMode", () => {
  it.each(["ios", "web"])("%s zostaje przy zwykłym rozmyciu", (os) => {
    expect(resolveCardBlurMode({ os, version: "18.2" })).toBe("native");
  });

  it("Android 31+ używa filtra na treści karty", () => {
    expect(resolveCardBlurMode({ os: "android", version: 31 })).toBe("filter");
  });

  it("starszy Android tylko przyciemnia", () => {
    expect(resolveCardBlurMode({ os: "android", version: 30 })).toBe("dim");
  });
});

describe("cardFilterRadius", () => {
  it("dzieli siłę rozmycia przez 8", () => {
    expect(cardFilterRadius(30)).toBe(3.75);
    expect(cardFilterRadius(0)).toBe(0);
  });
});

describe("darkTintColor", () => {
  it.each([
    [0, "rgba(25,25,25,0)"],
    [38, "rgba(25,25,25,0.262)"],
    [100, "rgba(25,25,25,0.69)"],
  ])("siła %i daje ten sam kolor co expo-blur", (intensity, color) => {
    expect(darkTintColor(intensity)).toBe(color);
  });
});
