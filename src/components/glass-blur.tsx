import { BlurView, type BlurTint } from "expo-blur";
import { createContext, useContext, type ReactNode, type RefObject } from "react";
import { Platform, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

import { resolveBlurMode, type BlurMode } from "@/game/blur-mode";

/** Ref do BlurTargetView, czyli warstwy, którą szkło rozmywa na Androidzie. */
export type BlurTargetRef = RefObject<View | null>;

/** Osłabienie rozmycia na Androidzie względem iOS — do strojenia na urządzeniu. */
const ANDROID_BLUR_REDUCTION = 2;

/** Cel rozmycia dla szkła w poddrzewie (tylko Android; nie przechodzi przez portale). */
export const BlurTargetContext = createContext<BlurTargetRef | null>(null);

/** Czy na tym urządzeniu warto budować warstwy BlurTargetView (Android 12+). */
export const SUPPORTS_BLUR_TARGET =
  resolveBlurMode({ os: Platform.OS, version: Platform.Version, hasTarget: true }) === "target";

function modeFor(target: BlurTargetRef | null): BlurMode {
  return resolveBlurMode({
    os: Platform.OS,
    version: Platform.Version,
    hasTarget: target !== null,
  });
}

/** Sposób rysowania szkła w tym miejscu drzewa (cel z propa albo z kontekstu). */
export function useBlurMode(target?: BlurTargetRef): BlurMode {
  const contextTarget = useContext(BlurTargetContext);
  return modeFor(target ?? contextTarget);
}

type GlassBlurProps = {
  intensity: number;
  tint: BlurTint;
  /** Cel rozmycia; bez niego brany jest z BlurTargetContext. Cel nie może zawierać tego szkła. */
  target?: BlurTargetRef;
  /** Tło tam, gdzie rozmycia nie ma: Android poniżej 12 albo brak celu. */
  fallbackColor: string;
  pointerEvents?: ViewProps["pointerEvents"];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/** Szkło: na iOS/web zwykły BlurView, na Androidzie rozmycie wskazanego celu albo samo tło. */
export function GlassBlur({
  intensity,
  tint,
  target,
  fallbackColor,
  pointerEvents,
  style,
  children,
}: GlassBlurProps) {
  const contextTarget = useContext(BlurTargetContext);
  const blurTarget = target ?? contextTarget;
  const mode = modeFor(blurTarget);

  if (mode === "fallback") {
    return (
      <View pointerEvents={pointerEvents} style={[{ backgroundColor: fallbackColor }, style]}>
        {children}
      </View>
    );
  }

  const androidProps =
    mode === "target" && blurTarget
      ? ({
          blurMethod: "dimezisBlurViewSdk31Plus",
          blurReductionFactor: ANDROID_BLUR_REDUCTION,
          blurTarget,
        } as const)
      : null;

  return (
    <BlurView
      {...androidProps}
      intensity={intensity}
      pointerEvents={pointerEvents}
      style={style}
      tint={tint}
    >
      {children}
    </BlurView>
  );
}
