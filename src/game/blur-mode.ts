/** Najniższa wersja Androida, na której rozmycie liczy karta graficzna (RenderEffect). */
const MIN_ANDROID_BLUR_VERSION = 31;

/** Ile razy słabszy promień filtra odpowiada sile rozmycia z iOS. */
const CARD_FILTER_DIVISOR = 8;

/** Krycie ciemnej warstwy przy pełnej sile — jak tint "dark" w expo-blur na Androidzie. */
const DARK_TINT_MAX_ALPHA = 0.69;

/** native: zwykły BlurView; target: BlurView rozmywający wskazany cel; fallback: samo tło. */
export type BlurMode = "native" | "target" | "fallback";

/** native: BlurView nad treścią karty; filter: filtr na treści karty; dim: samo przyciemnienie. */
export type CardBlurMode = "native" | "filter" | "dim";

type PlatformInfo = {
  os: string;
  version: number | string | undefined;
};

function isModernAndroid(version: PlatformInfo["version"]): boolean {
  return Number(version) >= MIN_ANDROID_BLUR_VERSION;
}

export function resolveBlurMode({
  os,
  version,
  hasTarget,
}: PlatformInfo & { hasTarget: boolean }): BlurMode {
  if (os !== "android") {
    return "native";
  }
  return hasTarget && isModernAndroid(version) ? "target" : "fallback";
}

export function resolveCardBlurMode({ os, version }: PlatformInfo): CardBlurMode {
  if (os !== "android") {
    return "native";
  }
  return isModernAndroid(version) ? "filter" : "dim";
}

export function cardFilterRadius(intensity: number): number {
  return intensity / CARD_FILTER_DIVISOR;
}

export function darkTintColor(intensity: number): string {
  const alpha = Number(((intensity / 100) * DARK_TINT_MAX_ALPHA).toFixed(3));
  return `rgba(25,25,25,${alpha})`;
}
