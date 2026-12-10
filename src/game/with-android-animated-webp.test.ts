import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

type PropertiesItem =
  | { type: "comment"; value: string }
  | { type: "empty" }
  | { type: "property"; key: string; value: string };

// Plugin Expo to zwykły moduł CommonJS uruchamiany w Node podczas prebuild.
const { applyAnimatedWebp } = createRequire(import.meta.url)(
  "../../plugins/withAndroidAnimatedWebp.js"
) as { applyAnimatedWebp: (items: readonly PropertiesItem[]) => PropertiesItem[] };

const KEY = "expo.webp.animated";
const ENABLED: PropertiesItem = { type: "property", key: KEY, value: "true" };

const OTHERS: PropertiesItem[] = [
  { type: "comment", value: "Enable animated webp support" },
  { type: "empty" },
  { type: "property", key: "expo.webp.enabled", value: "true" },
  { type: "property", key: "expo.gif.enabled", value: "false" },
];

const disabledIn = (items: PropertiesItem[]): PropertiesItem[] => [
  ...items.slice(0, 3),
  { type: "property", key: KEY, value: "false" },
  ...items.slice(3),
];

describe("applyAnimatedWebp", () => {
  it("dopisuje ustawienie, gdy go nie ma, i zostawia resztę", () => {
    expect(applyAnimatedWebp(OTHERS)).toEqual([...OTHERS, ENABLED]);
  });

  it("nadpisuje istniejący wpis w tym samym miejscu i zostawia resztę", () => {
    expect(applyAnimatedWebp(disabledIn(OTHERS))).toEqual([
      ...OTHERS.slice(0, 3),
      ENABLED,
      ...OTHERS.slice(3),
    ]);
  });

  it("powtórne użycie nic nie zmienia", () => {
    const once = applyAnimatedWebp(OTHERS);
    expect(applyAnimatedWebp(once)).toEqual(once);
  });

  it("włącza też każdy powtórzony wpis", () => {
    const items = disabledIn(disabledIn(OTHERS));
    const values = applyAnimatedWebp(items).flatMap((item) =>
      item.type === "property" && item.key === KEY ? [item.value] : []
    );
    expect(values).toEqual(["true", "true"]);
  });

  it("nie zmienia wejścia", () => {
    const items = disabledIn(OTHERS);
    const before = structuredClone(items);
    applyAnimatedWebp(items);
    expect(items).toEqual(before);
  });
});
