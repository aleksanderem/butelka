import { describe, expect, it } from "vitest";

import d0 from "@/../assets/flipboard/0.json";
import d1 from "@/../assets/flipboard/1.json";
import d2 from "@/../assets/flipboard/2.json";
import d3 from "@/../assets/flipboard/3.json";
import d4 from "@/../assets/flipboard/4.json";
import d5 from "@/../assets/flipboard/5.json";
import d6 from "@/../assets/flipboard/6.json";
import d7 from "@/../assets/flipboard/7.json";
import d8 from "@/../assets/flipboard/8.json";
import d9 from "@/../assets/flipboard/9.json";
import { withoutTextLayers } from "@/game/lottie-text";

const TEXT_LAYER_TYPE = 5;

type Layer = { ty: number; nm?: string };
type Asset = { id: string; layers?: Layer[] };
type Animation = { layers: Layer[]; assets: Asset[] };

/** Wszystkie warstwy: z głównego poziomu i z zagnieżdżonych kompozycji. */
function allLayers(animation: Animation): Layer[] {
  return [...animation.layers, ...animation.assets.flatMap((asset) => asset.layers ?? [])];
}

function textLayers(animation: Animation): Layer[] {
  return allLayers(animation).filter((layer) => layer.ty === TEXT_LAYER_TYPE);
}

describe("withoutTextLayers", () => {
  const source = {
    v: "4.8.0",
    layers: [{ ty: 4 }, { ty: 5 }, { ty: 0 }],
    assets: [
      { id: "comp", layers: [{ ty: 5 }, { ty: 4, nm: "Top" }] },
      { id: "img", p: "a.png" },
    ],
  };

  it("usuwa warstwy tekstu z głównego poziomu i z assets, resztę zostawia", () => {
    expect(withoutTextLayers(source)).toStrictEqual({
      v: "4.8.0",
      layers: [{ ty: 4 }, { ty: 0 }],
      assets: [
        { id: "comp", layers: [{ ty: 4, nm: "Top" }] },
        { id: "img", p: "a.png" },
      ],
    });
  });

  it("nie zmienia danych wejściowych", () => {
    const before = structuredClone(source);
    withoutTextLayers(source);
    expect(source).toStrictEqual(before);
  });

  it("radzi sobie z animacją bez assets", () => {
    expect(withoutTextLayers({ layers: [{ ty: 5 }, { ty: 4 }] })).toStrictEqual({
      layers: [{ ty: 4 }],
    });
  });
});

describe("withoutTextLayers na prawdziwych klapkach", () => {
  const digits = [d0, d1, d2, d3, d4, d5, d6, d7, d8, d9] as unknown as Animation[];

  it.each(digits.map((animation, digit) => ({ animation, digit })))(
    "$digit.json nie ma już warstwy tekstu",
    ({ animation }) => {
      expect(textLayers(animation)).toHaveLength(1);
      expect(textLayers(withoutTextLayers(animation))).toHaveLength(0);
    }
  );

  it("4.json: znika tylko „Alphabet”, reszta zostaje bez zmian", () => {
    const original = digits[4];
    const result = withoutTextLayers(original);
    const keepShapes = (layers: Layer[]) => layers.filter((layer) => layer.ty !== TEXT_LAYER_TYPE);

    expect(textLayers(original).map((layer) => layer.nm)).toEqual(["Alphabet"]);
    expect(result).toStrictEqual({
      ...original,
      layers: keepShapes(original.layers),
      assets: original.assets.map((asset) =>
        asset.layers ? { ...asset, layers: keepShapes(asset.layers) } : asset
      ),
    });
    expect(allLayers(result)).toHaveLength(allLayers(original).length - 1);
  });
});
