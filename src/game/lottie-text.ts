/** Typ warstwy tekstu w formacie Lottie. */
const TEXT_LAYER_TYPE = 5;

type LottieLayer = { ty: number };

type LottieAsset = { layers?: readonly LottieLayer[] };

type LottieAnimation = {
  layers: readonly LottieLayer[];
  assets?: readonly LottieAsset[];
};

function isNotText(layer: LottieLayer): boolean {
  return layer.ty !== TEXT_LAYER_TYPE;
}

/** Kopia animacji bez warstw tekstu (główny poziom i zagnieżdżone kompozycje). */
export function withoutTextLayers<T extends LottieAnimation>(animation: T): T {
  const layers = animation.layers.filter(isNotText);
  if (!animation.assets) {
    return { ...animation, layers };
  }
  const assets = animation.assets.map((asset) =>
    asset.layers ? { ...asset, layers: asset.layers.filter(isNotText) } : asset
  );
  return { ...animation, layers, assets };
}
