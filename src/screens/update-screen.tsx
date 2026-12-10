import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NeonButton } from "@/components/neon-button";
import { NeonCard } from "@/components/neon-card";
import type { AppUpdate } from "@/game/app-update";
import type { Lang } from "@/game/language";
import { t } from "@/game/ui-strings";
import { neon } from "@/theme/colors";

interface UpdateScreenProps {
  update: AppUpdate;
  lang: Lang;
  onUpdate: () => void;
  onLater: () => void;
}

/** „Jest nowa wersja”: lista poprawek i przejście do sklepu. Zastępuje ekran startowy.
 *  Android „wstecz” obsługuje useAndroidBack (tak samo jak „Później”). */
export function UpdateScreen({ update, lang, onUpdate, onLater }: UpdateScreenProps) {
  const insets = useSafeAreaInsets();
  const notes = lang === "en" ? update.notesEn : update.notesPl;

  return (
    <View className="flex-1">
      {/* Kryjące tło także pod paskiem statusu i dolnym marginesem (Screen dodaje tam odstępy). */}
      <View
        pointerEvents="none"
        style={{
          backgroundColor: neon.bg,
          bottom: -insets.bottom,
          left: 0,
          position: "absolute",
          right: 0,
          top: -insets.top,
        }}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ gap: 24, paddingBottom: 20, paddingHorizontal: 20, paddingTop: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center gap-4">
          <View
            accessibilityElementsHidden
            className="h-20 w-20 items-center justify-center rounded-3xl"
            importantForAccessibility="no-hide-descendants"
            style={{
              backgroundColor: "rgba(244,63,94,0.14)",
              borderColor: "rgba(244,63,94,0.42)",
              borderWidth: 1,
            }}
          >
            <Ionicons color={neon.pink} name="rocket" size={38} />
          </View>
          <View className="items-center gap-1.5">
            <Text
              accessibilityRole="header"
              className="text-center text-2xl font-extrabold text-foreground"
            >
              {t("updateScreen.title")}
            </Text>
            <Text className="text-center text-sm text-muted">
              {t("updateScreen.version")
                .replace("{version}", update.version)
                .replace("{build}", String(update.build))}
            </Text>
          </View>
        </View>

        <NeonCard className="gap-4">
          <Text accessibilityRole="header" className="text-lg font-extrabold text-foreground">
            {t("updateScreen.fixesHeading")}
          </Text>
          {notes.map((note, i) => (
            <View className="flex-row items-start gap-3" key={i}>
              <View
                accessibilityElementsHidden
                className="h-6 w-6 items-center justify-center rounded-full"
                importantForAccessibility="no-hide-descendants"
                style={{ backgroundColor: "rgba(52,211,153,0.16)" }}
              >
                <Ionicons color={neon.greenBright} name="checkmark" size={15} />
              </View>
              <Text className="flex-1 text-base text-foreground" style={{ lineHeight: 24 }}>
                {note}
              </Text>
            </View>
          ))}
        </NeonCard>
      </ScrollView>

      {/* Poza ScrollView: przyciski są zawsze widoczne. */}
      <View style={{ gap: 12, paddingBottom: 12, paddingHorizontal: 20, paddingTop: 12 }}>
        <NeonButton label={t("updateScreen.update")} onPress={onUpdate} variant="pink" />
        <NeonButton label={t("updateScreen.later")} onPress={onLater} variant="ghost" />
      </View>
    </View>
  );
}
