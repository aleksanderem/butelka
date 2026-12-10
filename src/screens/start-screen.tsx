import { Ionicons } from "@expo/vector-icons";
import { BlurTargetView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { InputOTP } from "heroui-native";
import { useRef, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BrandLogo } from "@/components/brand-logo";
import {
  BlurTargetContext,
  GlassBlur,
  SUPPORTS_BLUR_TARGET,
  type BlurTargetRef,
} from "@/components/glass-blur";
import { t } from "@/game/ui-strings";
import { HeroDoodles } from "@/components/hero-doodles";
import { NeonButton } from "@/components/neon-button";
import { NeonCard } from "@/components/neon-card";
import { OnboardingCarousel, type OnboardingSlide } from "@/components/onboarding-carousel";
import { VideoBackdrop } from "@/components/video-backdrop";
import { hapticTap } from "@/lib/haptics";
import type { GameApi } from "@/game/use-game";
import { gradients, neon } from "@/theme/colors";
import { glowStyle } from "@/theme/glow";

/** Styl slotu OTP: domyślnie border w kolorze WYZWANIE, a aktywny (focus) dostaje neonowy glow. */
function otpSlotStyle(isActive: boolean): ViewStyle {
  if (isActive) {
    return {
      borderColor: neon.magenta,
      overflow: "visible",
      ...glowStyle({ color: neon.magenta, elevation: 8, offsetY: 0, opacity: 0.8, radius: 10 }),
    };
  }
  return { borderColor: "rgba(244,63,94,0.55)" };
}

type InfoKind = "rules" | "about";

// Funkcja (nie stała): t() przy renderze, inaczej tytuły/treści zamrażają język z importu.
const infoSlides = (): Record<InfoKind, OnboardingSlide[]> => ({
  rules: [
    {
      icon: require("../../assets/icons/glass/cards.png"),
      title: t("startScreen.rulesSlide1Title"),
      body: t("startScreen.rulesSlide1Body"),
    },
    {
      icon: require("../../assets/icons/glass/crown.png"),
      title: t("startScreen.rulesSlide2Title"),
      body: t("startScreen.rulesSlide2Body"),
    },
    {
      icon: require("../../assets/icons/glass/truth.png"),
      title: t("startScreen.rulesSlide3Title"),
      body: t("startScreen.rulesSlide3Body"),
    },
  ],
  about: [
    {
      icon: require("../../assets/icons/glass/about.png"),
      title: t("startScreen.aboutSlide1Title"),
      body: t("startScreen.aboutSlide1Body"),
    },
    {
      icon: require("../../assets/icons/glass/together.png"),
      title: t("startScreen.aboutSlide2Title"),
      body: t("startScreen.aboutSlide2Body"),
    },
  ],
});

const BACKDROP_BLUR_SOURCE = require("../../assets/animated/bg-loop-blur.webp");

/** Tło startu: iOS/web rozmywa film na żywo, Android gra gotową, rozmytą z góry animację. */
function StartBackdrop({ target }: { target: BlurTargetRef }) {
  if (Platform.OS === "android") {
    return <AndroidBackdrop target={target} />;
  }
  return (
    <>
      <VideoBackdrop opacity={0.6} />
      <GlassBlur
        fallbackColor="transparent"
        intensity={38}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        tint="dark"
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,7,18,0.35)" }]} />
    </>
  );
}

/** Na Androidzie 12+ tło jest też celem rozmycia (`target`) dla szkła nad nim. */
function AndroidBackdrop({ target }: { target: BlurTargetRef }) {
  // Kolor jest osobnym View: na samym BlurTargetView nie trafia do rozmywanego obrazu.
  const layers = (
    <>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: neon.bg }]} />
      <Image
        fadeDuration={0}
        resizeMode="cover"
        source={BACKDROP_BLUR_SOURCE}
        style={[StyleSheet.absoluteFill, { height: "100%", width: "100%" }]}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,7,18,0.64)" }]} />
    </>
  );

  // Dotyk i czytniki ekranu wyłączone na zwykłym View: BlurTargetView tego nie obsługuje.
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      {SUPPORTS_BLUR_TARGET ? (
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          {layers}
        </BlurTargetView>
      ) : (
        layers
      )}
    </View>
  );
}

export function StartScreen({ game }: { game: GameApi }) {
  const bgTarget = useRef<View>(null);

  return (
    <BlurTargetContext.Provider value={bgTarget}>
      <StartScreenBody bgTarget={bgTarget} game={game} />
    </BlurTargetContext.Provider>
  );
}

function StartScreenBody({ game, bgTarget }: { game: GameApi; bgTarget: BlurTargetRef }) {
  const [info, setInfo] = useState<InfoKind | null>(null);
  const insets = useSafeAreaInsets();
  const cardK = Math.floor((game.contentBundle?.counts?.cards ?? 0) / 1000);

  return (
    <View className="flex-1">
      {/* Tło rozciągnięte pod status bar i dolny inset (ujemne offsety), by cały ekran —
          łącznie z paskiem godziny — miał ten sam frosted-dark, a nie jaśniejszą poświatę. */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: -insets.top,
          bottom: -insets.bottom,
          left: 0,
          right: 0,
        }}
      >
        <StartBackdrop target={bgTarget} />
      </View>
      {/* KeyboardAvoidingView z react-native-keyboard-controller: automaticOffset sam
          wynosi aktywny input (OTP „Dołącz do pokoju") nad klawiaturę. Wzorzec jak w sudoku. */}
      <KeyboardAvoidingView
        behavior="padding"
        automaticOffset
        style={{ flex: 1, paddingHorizontal: 20, paddingTop: 24 }}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ gap: 24, paddingBottom: 12 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View className="items-center pb-2 pt-4">
            {/* Pudełko = rozmiar logo; doodle (HeroDoodles) są pozycjonowane względem niego,
                więc scrollują RAZEM z logiem. overflow widoczny -> korona wystaje nad górę. */}
            <View style={{ height: 176, width: 360 }}>
              <BrandLogo width={360} />
              <HeroDoodles />
            </View>
          </View>

          {cardK >= 1 ? (
            <View className="-mt-3 items-center">
              <View
                className="overflow-hidden rounded-full"
                style={{ borderColor: "rgba(255,255,255,0.16)", borderWidth: 1 }}
              >
                <GlassBlur
                  fallbackColor="rgba(249,249,249,0.11)"
                  intensity={14}
                  style={{
                    alignItems: "center",
                    flexDirection: "row",
                    gap: 6,
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                  }}
                  tint="light"
                >
                  <Ionicons color={neon.pink} name="sparkles" size={13} />
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: "rgba(255,255,255,0.92)" }}
                  >
                    {t("startScreen.cardsBadge").replace("{count}", String(cardK))}
                  </Text>
                </GlassBlur>
              </View>
            </View>
          ) : null}

          {game.lastSession ? (
            <ActiveSessionBanner
              code={game.lastSession.code}
              onDismiss={game.dismissSession}
              onRejoin={game.rejoinSession}
            />
          ) : null}

          <Pressable
            accessibilityLabel={t("startScreen.createRoomA11y")}
            accessibilityRole="button"
            onPress={() => {
              hapticTap();
              game.createRoom();
            }}
            style={({ pressed }) => ({
              borderRadius: 24,
              ...glowStyle({
                color: neon.purple,
                elevation: 10,
                offsetY: 10,
                opacity: 0.5,
                radius: 22,
              }),
              transform: [{ scale: pressed ? 0.99 : 1 }],
            })}
          >
            <View className="overflow-hidden rounded-3xl">
              <LinearGradient colors={gradients.violet} end={{ x: 1, y: 1 }} start={{ x: 0, y: 0 }}>
                <View className="flex-row items-center gap-4 p-5">
                  <View className="h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
                    <Image
                      resizeMode="contain"
                      source={require("../../icons/icons8-user-male-96.png")}
                      style={{ height: 30, width: 30 }}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xl font-extrabold text-white">
                      {t("startScreen.createRoomTitle")}
                    </Text>
                    <Text className="mt-0.5 text-sm text-white/80">
                      {t("startScreen.createRoomSubtitle")}
                    </Text>
                  </View>
                </View>
              </LinearGradient>
            </View>
          </Pressable>

          <NeonCard className="items-center gap-5" glass glow="pink">
            <View className="items-center gap-2">
              <Text className="text-lg font-extrabold text-foreground">
                {t("startScreen.joinRoomTitle")}
              </Text>
              <Text className="text-center text-sm text-muted">
                {t("startScreen.joinRoomSubtitle")}
              </Text>
            </View>

            <InputOTP
              className="w-full"
              inputMode="numeric"
              maxLength={6}
              onChange={(value) => game.setJoinCode(value.replace(/\D/g, ""))}
              value={game.joinCode}
            >
              <InputOTP.Group className="flex-1">
                {({ slots }) =>
                  [0, 1, 2].map((i) => (
                    <InputOTP.Slot
                      className="h-14 w-auto flex-1"
                      index={i}
                      key={i}
                      style={otpSlotStyle(slots[i]?.isActive ?? false)}
                    />
                  ))
                }
              </InputOTP.Group>
              <InputOTP.Separator />
              <InputOTP.Group className="flex-1">
                {({ slots }) =>
                  [3, 4, 5].map((i) => (
                    <InputOTP.Slot
                      className="h-14 w-auto flex-1"
                      index={i}
                      key={i}
                      style={otpSlotStyle(slots[i]?.isActive ?? false)}
                    />
                  ))
                }
              </InputOTP.Group>
            </InputOTP>

            <NeonButton
              className="w-full"
              disabled={game.normalizedJoinCode.length < 6}
              label={t("startScreen.joinButton")}
              loading={game.isCheckingJoin}
              onPress={() => void game.joinRoom()}
              variant="pink"
            />
          </NeonCard>
        </ScrollView>

        <View className="flex-row justify-center gap-8 pb-2 pt-3">
          <FooterLink
            icon="book-outline"
            label={t("startScreen.footerRules")}
            onPress={() => setInfo("rules")}
          />
          <FooterLink
            icon="layers-outline"
            label={t("startScreen.footerCategories")}
            onPress={() => game.setCategoriesOpen(true)}
          />
          <FooterLink
            icon="settings-outline"
            label={t("startScreen.footerSettings")}
            onPress={() => game.setGlobalSettingsOpen(true)}
          />
          <FooterLink
            icon="information-circle-outline"
            label={t("startScreen.footerAbout")}
            onPress={() => setInfo("about")}
          />
        </View>
      </KeyboardAvoidingView>

      {info ? (
        <OnboardingCarousel onClose={() => setInfo(null)} slides={infoSlides()[info]} />
      ) : null}
    </View>
  );
}

function FooterLink({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className="items-center gap-1.5"
      onPress={() => {
        hapticTap();
        onPress();
      }}
    >
      {/* Szklany, bezbarwny chip: PRZEZROCZYSTY mrożony blur + cienka jasna ramka + biała ikona. */}
      <View
        className="overflow-hidden rounded-2xl"
        style={{ borderColor: "rgba(255,255,255,0.14)", borderWidth: 1 }}
      >
        <GlassBlur
          fallbackColor="rgba(249,249,249,0.09)"
          intensity={12}
          style={{ alignItems: "center", height: 46, justifyContent: "center", width: 46 }}
          tint="light"
        >
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(255,255,255,0.03)" }]}
          />
          <Ionicons color="rgba(255,255,255,0.9)" name={icon} size={22} />
        </GlassBlur>
      </View>
      <Text className="text-xs font-medium text-muted">{label}</Text>
    </Pressable>
  );
}

function ActiveSessionBanner({
  code,
  onRejoin,
  onDismiss,
}: {
  code: string;
  onRejoin: () => void;
  onDismiss: () => void;
}) {
  return (
    <View
      className="gap-3 overflow-hidden rounded-3xl p-4"
      style={{
        backgroundColor: "rgba(244,63,94,0.1)",
        borderColor: "rgba(244,63,94,0.42)",
        borderWidth: 1,
      }}
    >
      <View className="flex-row items-center gap-3">
        <View
          className="h-11 w-11 items-center justify-center rounded-2xl"
          style={{ backgroundColor: "rgba(244,63,94,0.18)" }}
        >
          <Ionicons color={neon.magenta} name="game-controller" size={22} />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-bold text-foreground">
            {t("startScreen.activeSessionTitle")}
          </Text>
          <Text className="text-xs text-muted">
            {t("startScreen.activeSessionRoom")} <Text style={{ color: neon.pink }}>{code}</Text>
          </Text>
        </View>
        <Pressable
          accessibilityLabel={t("startScreen.dismissSessionA11y")}
          accessibilityRole="button"
          className="h-8 w-8 items-center justify-center rounded-full"
          hitSlop={8}
          onPress={onDismiss}
        >
          <Ionicons color={neon.textMuted} name="close" size={18} />
        </Pressable>
      </View>
      <NeonButton
        className="w-full"
        icon="enter-outline"
        label={t("startScreen.rejoinButton")}
        onPress={onRejoin}
        variant="pink"
      />
    </View>
  );
}
