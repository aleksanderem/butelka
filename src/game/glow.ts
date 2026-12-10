/** Najniższa wersja Androida, na której React Native rysuje boxShadow na zewnątrz kształtu. */
const MIN_ANDROID_BOX_SHADOW_VERSION = 28;

/** Najniższa wersja Androida z filtrem dropShadow (RenderEffect). */
const MIN_ANDROID_DROP_SHADOW_VERSION = 31;

/** shadowRadius z iOS to sigma rozmycia, a blurRadius w boxShadow to dwie sigmy. */
const BLUR_RADIUS_PER_SIGMA = 2;

const HEX_COLOR = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

type PlatformInfo = {
  os: string;
  version: number | string | undefined;
};

export type ImageGlowSpec = {
  /** Kolor #RRGGBB (krycie osobno, w `opacity`). */
  color: string;
  opacity: number;
  /** Promień jak shadowRadius na iOS. */
  radius: number;
  /** Cień systemowy: zostaje na iOS/web, jeśli już był; na starym Androidzie to jedyny cień. */
  elevation?: number;
};

export type GlowSpec = ImageGlowSpec & { offsetY: number };

type ShadowStyle = {
  shadowColor: string;
  shadowOffset: { width: number; height: number };
  shadowOpacity: number;
  shadowRadius: number;
  elevation?: number;
};

type BoxShadowStyle = {
  boxShadow: {
    offsetX: number;
    offsetY: number;
    blurRadius: number;
    spreadDistance: number;
    color: string;
  }[];
};

type DropShadowStyle = {
  filter: {
    dropShadow: { offsetX: number; offsetY: number; standardDeviation: number; color: string };
  }[];
};

export type GlowStyle = ShadowStyle | BoxShadowStyle | { elevation: number };

export type ImageGlowStyle = ShadowStyle | DropShadowStyle | Record<string, never>;

function toRgba(color: string, opacity: number): string {
  const match = HEX_COLOR.exec(color);
  if (!match) {
    throw new Error(`Kolor poświaty musi mieć postać #RRGGBB, jest: "${color}"`);
  }
  const [red, green, blue] = match.slice(1).map((channel) => parseInt(channel, 16));
  return `rgba(${red},${green},${blue},${opacity})`;
}

function shadowStyle({ color, opacity, radius, offsetY, elevation }: GlowSpec): ShadowStyle {
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: offsetY },
    shadowOpacity: opacity,
    shadowRadius: radius,
    ...(elevation === undefined ? null : { elevation }),
  };
}

/** Poświata kształtu (prostokąt z zaokrągleniem borderRadius tego samego elementu). */
export function resolveGlow({ os, version, ...spec }: PlatformInfo & GlowSpec): GlowStyle {
  const rgba = toRgba(spec.color, spec.opacity);
  if (os !== "android") {
    return shadowStyle(spec);
  }
  if (!(Number(version) >= MIN_ANDROID_BOX_SHADOW_VERSION)) {
    return { elevation: spec.elevation ?? 0 };
  }
  return {
    boxShadow: [
      {
        offsetX: 0,
        offsetY: spec.offsetY,
        blurRadius: spec.radius * BLUR_RADIUS_PER_SIGMA,
        spreadDistance: 0,
        color: rgba,
      },
    ],
  };
}

/** Poświata w kształcie obrazka PNG bez tła. */
export function resolveImageGlow({
  os,
  version,
  ...spec
}: PlatformInfo & ImageGlowSpec): ImageGlowStyle {
  const rgba = toRgba(spec.color, spec.opacity);
  if (os !== "android") {
    return shadowStyle({ ...spec, offsetY: 0 });
  }
  if (!(Number(version) >= MIN_ANDROID_DROP_SHADOW_VERSION)) {
    return {};
  }
  return {
    filter: [
      {
        dropShadow: { offsetX: 0, offsetY: 0, standardDeviation: spec.radius, color: rgba },
      },
    ],
  };
}
