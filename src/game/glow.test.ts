import { describe, expect, it } from "vitest";

import { resolveGlow, resolveImageGlow } from "@/game/glow";
import { neon, playerPalette } from "@/theme/colors";

const SPEC = { color: "#A855F7", opacity: 0.8, radius: 26, offsetY: 8 };

const IOS_SHADOW = {
  shadowColor: "#A855F7",
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.8,
  shadowRadius: 26,
};

const OLD_ANDROID_AND_UNKNOWN = [24, 27, undefined, "nie-liczba"];

describe("resolveGlow", () => {
  it.each([28, 31, 36, "28"])("Android %s rysuje poświatę bez elevation", (version) => {
    expect(resolveGlow({ os: "android", version, ...SPEC, elevation: 14 })).toEqual({
      boxShadow: [
        {
          offsetX: 0,
          offsetY: 8,
          blurRadius: 52,
          spreadDistance: 0,
          color: "rgba(168,85,247,0.8)",
        },
      ],
    });
  });

  it.each(OLD_ANDROID_AND_UNKNOWN)("Android %s zostaje przy elevation", (version) => {
    expect(resolveGlow({ os: "android", version, ...SPEC, elevation: 14 })).toEqual({
      elevation: 14,
    });
  });

  it("starszy Android bez podanego elevation dostaje 0", () => {
    expect(resolveGlow({ os: "android", version: 27, ...SPEC })).toStrictEqual({ elevation: 0 });
  });

  it.each(["ios", "web"])("%s dostaje te same wartości shadow* co dotąd", (os) => {
    expect(resolveGlow({ os, version: "18.2", ...SPEC })).toStrictEqual(IOS_SHADOW);
  });

  it.each(["ios", "web"])("%s zachowuje elevation tylko, gdy było podane", (os) => {
    expect(resolveGlow({ os, version: "18.2", ...SPEC, elevation: 14 })).toStrictEqual({
      ...IOS_SHADOW,
      elevation: 14,
    });
  });

  it("przyjmuje małe litery w kolorze", () => {
    expect(resolveGlow({ os: "android", version: 34, ...SPEC, color: "#a855f7" })).toEqual(
      resolveGlow({ os: "android", version: 34, ...SPEC })
    );
  });

  it.each(["#FFF", "#A855F7CC", "A855F7", "#A855FG", "rgba(1,2,3,0.5)", "red", ""])(
    "odrzuca kolor „%s” czytelnym błędem na każdym systemie",
    (color) => {
      for (const os of ["android", "ios"]) {
        expect(() => resolveGlow({ os, version: 34, ...SPEC, color })).toThrow(
          `Kolor poświaty musi mieć postać #RRGGBB, jest: "${color}"`
        );
      }
    }
  );

  it.each([...Object.values(neon), ...Object.values(playerPalette)])(
    "kolor motywu %s jest poprawny",
    (color) => {
      expect(() => resolveGlow({ os: "android", version: 34, ...SPEC, color })).not.toThrow();
    }
  );
});

describe("resolveImageGlow", () => {
  const IMAGE_SPEC = { color: "#FBBF24", opacity: 0.9, radius: 26 };

  it.each([31, 36])("Android %i świeci kształtem obrazka", (version) => {
    expect(
      resolveImageGlow({ os: "android", version, ...IMAGE_SPEC, elevation: 12 })
    ).toStrictEqual({
      filter: [
        {
          dropShadow: {
            offsetX: 0,
            offsetY: 0,
            standardDeviation: 26,
            color: "rgba(251,191,36,0.9)",
          },
        },
      ],
    });
  });

  it.each([24, 28, 30, undefined, "nie-liczba"])("Android %s nie dostaje nic", (version) => {
    expect(
      resolveImageGlow({ os: "android", version, ...IMAGE_SPEC, elevation: 12 })
    ).toStrictEqual({});
  });

  it.each(["ios", "web"])("%s dostaje te same wartości shadow* co dotąd", (os) => {
    const shadow = {
      shadowColor: "#FBBF24",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.9,
      shadowRadius: 26,
    };
    expect(resolveImageGlow({ os, version: "18.2", ...IMAGE_SPEC })).toStrictEqual(shadow);
    expect(resolveImageGlow({ os, version: "18.2", ...IMAGE_SPEC, elevation: 12 })).toStrictEqual({
      ...shadow,
      elevation: 12,
    });
  });

  it("odrzuca zły kolor", () => {
    expect(() =>
      resolveImageGlow({ os: "android", version: 34, ...IMAGE_SPEC, color: "gold" })
    ).toThrow("#RRGGBB");
  });
});
