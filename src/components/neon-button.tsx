import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Spinner } from "heroui-native";
import type { ReactNode } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { hapticTap } from "@/lib/haptics";
import { gradients, neon } from "@/theme/colors";
import { glowStyle } from "@/theme/glow";

export type NeonVariant = "violet" | "pink" | "ghost";

type NeonButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: NeonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  disabled?: boolean;
  /** Trwa akcja: pokazuje spinner i blokuje ponowne kliknięcie (bez wyszarzania). */
  loading?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const glowByVariant: Record<Exclude<NeonVariant, "ghost">, string> = {
  violet: neon.purple,
  pink: neon.magenta,
};

/**
 * Android: Pressable bywa wyższy od powierzchni (rząd z przyciskiem ghost), a boxShadow wycina
 * środek swojego widoku — poświata na Pressable zostawiałaby ciemny pasek pod powierzchnią.
 */
const GLOW_ON_SURFACE = Platform.OS === "android";

export function NeonButton({
  label,
  onPress,
  variant = "violet",
  icon,
  iconRight,
  disabled = false,
  loading = false,
  className,
  style,
  accessibilityLabel,
}: NeonButtonProps) {
  const isGhost = variant === "ghost";
  const tint = isGhost ? neon.white : "#FFFFFF";
  // loading blokuje klik (jak disabled), ale NIE wyszarza — przycisk zostaje żywy ze spinnerem.
  const blocked = disabled || loading;
  const glow =
    variant !== "ghost" && !disabled
      ? glowStyle({
          color: glowByVariant[variant],
          elevation: 10,
          offsetY: 8,
          opacity: 0.55,
          radius: 18,
        })
      : null;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      className={className}
      disabled={blocked}
      onPress={
        onPress
          ? () => {
              hapticTap();
              onPress();
            }
          : undefined
      }
      style={({ pressed }) => [
        {
          borderRadius: 16,
          opacity: disabled ? 0.45 : pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        GLOW_ON_SURFACE ? null : glow,
        style,
      ]}
    >
      <ButtonSurface glow={GLOW_ON_SURFACE ? glow : null} isGhost={isGhost} variant={variant}>
        <View className="h-14 flex-row items-center justify-center gap-2 px-4">
          {loading ? (
            <Spinner color={tint} size="sm" />
          ) : (
            <>
              {icon ? <Ionicons color={tint} name={icon} size={20} /> : null}
              <Text
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                numberOfLines={1}
                style={{ color: tint, flexShrink: 1 }}
                className="text-base font-extrabold"
              >
                {label}
              </Text>
              {iconRight ? <Ionicons color={tint} name={iconRight} size={20} /> : null}
            </>
          )}
        </View>
      </ButtonSurface>
    </Pressable>
  );
}

function ButtonSurface({
  children,
  glow,
  isGhost,
  variant,
}: {
  children: ReactNode;
  glow: ViewStyle | null;
  isGhost: boolean;
  variant: NeonVariant;
}) {
  if (isGhost) {
    return (
      <View
        style={{
          borderColor: "rgba(168,85,247,0.45)",
          borderRadius: 16,
          borderWidth: 1.5,
          overflow: "hidden",
        }}
      >
        {children}
      </View>
    );
  }

  const colors = variant === "pink" ? gradients.pink : gradients.violet;

  return (
    <View style={[{ borderRadius: 16, overflow: "hidden" }, glow]}>
      <LinearGradient colors={colors} end={{ x: 1, y: 1 }} start={{ x: 0, y: 0 }}>
        <LinearGradient
          colors={["rgba(255,255,255,0.28)", "rgba(255,255,255,0)"]}
          end={{ x: 0.5, y: 1 }}
          locations={[0, 0.55]}
          pointerEvents="none"
          start={{ x: 0.5, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        {children}
      </LinearGradient>
    </View>
  );
}
