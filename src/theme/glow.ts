import { Platform, type ViewStyle } from "react-native";

import { resolveGlow, resolveImageGlow, type GlowSpec, type ImageGlowSpec } from "@/game/glow";

const PLATFORM = { os: Platform.OS, version: Platform.Version };

/** Poświata kształtu. Element musi mieć borderRadius taki, jak to, co ma świecić. */
export function glowStyle(spec: GlowSpec): ViewStyle {
  return resolveGlow({ ...PLATFORM, ...spec });
}

/** Poświata w kształcie obrazka PNG bez tła. */
export function imageGlowStyle(spec: ImageGlowSpec): ViewStyle {
  return resolveImageGlow({ ...PLATFORM, ...spec });
}
