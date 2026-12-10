import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { NeonButton } from "@/components/neon-button";
import { t } from "@/game/ui-strings";
import type { GameApi } from "@/game/use-game";
import { neon } from "@/theme/colors";

/** Zastępuje losowanie, gdy w pokoju nie ma żadnej włączonej kategorii treści. */
export function NoContentNotice({ game }: { game: GameApi }) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-5 py-4">
        <Ionicons color={neon.textMuted} name="layers-outline" size={18} />
        <Text className="flex-1 text-sm font-medium text-foreground">
          {game.amHost ? t("noContent.host") : t("noContent.guest")}
        </Text>
      </View>
      {game.amHost ? (
        <NeonButton
          icon="settings-outline"
          label={t("noContent.openSettings")}
          onPress={() => game.setSettingsOpen(true)}
          variant="ghost"
        />
      ) : null}
    </View>
  );
}
