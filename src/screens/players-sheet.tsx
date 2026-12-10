import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { GlassBlur, useBlurMode, type BlurTargetRef } from "@/components/glass-blur";
import { NeonButton } from "@/components/neon-button";
import { AvatarVisual } from "@/components/player-avatar";
import { t } from "@/game/ui-strings";
import type { Player } from "@/game/types";
import type { GameApi } from "@/game/use-game";
import { androidSolid, dialogBackdrop, neon } from "@/theme/colors";

export function PlayersSheet({
  game,
  blurTarget,
}: {
  game: GameApi;
  /** Cel rozmycia (Android). Prop, bo okno jest w portalu i kontekst tu nie dochodzi. */
  blurTarget?: BlurTargetRef;
}) {
  const blurMode = useBlurMode(blurTarget);

  return (
    <Dialog isOpen={game.playersOpen} onOpenChange={game.setPlayersOpen}>
      {/* disableFullWindowOverlay: na iOS render w glownym oknie, nie w osobnym (RNScreens
          FullWindowOverlay). Inaczej BlurView nie ma czego rozmywac (osobne okno) i blur znika. */}
      <Dialog.Portal disableFullWindowOverlay>
        <Dialog.Overlay />
        <Dialog.Content
          className="w-full max-w-xl gap-4 overflow-hidden"
          style={{
            backgroundColor: "rgba(13,10,24,0.38)",
            borderColor: "rgba(255,255,255,0.1)",
            borderWidth: 1,
          }}
        >
          {/* Frosted glass: mocniejsze rozmycie + lżejsza tafla, by blur był wyraźnie widoczny. */}
          <GlassBlur
            fallbackColor={androidSolid.sheet}
            intensity={55}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            target={blurTarget}
            tint="dark"
          />
          {/* Android: cel rozmycia to pokój BEZ Dialog.Overlay, więc jego przyciemnienie dokładamy. */}
          {blurMode === "target" ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: dialogBackdrop }]}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(6,4,14,0.12)" }]}
          />

          <View className="flex-row items-center justify-between">
            <Dialog.Title>
              {t("playersSheet.title")} ({game.players.length})
            </Dialog.Title>
            <Dialog.Close
              accessibilityLabel={t("playersSheet.close")}
              className="h-9 w-9 rounded-full p-0"
              variant="tertiary"
            />
          </View>

          {game.testMode ? (
            <Text className="text-xs leading-5 text-muted">{t("playersSheet.testModeHint")}</Text>
          ) : null}

          <ScrollView
            className="max-h-80"
            contentContainerStyle={{ gap: 8 }}
            showsVerticalScrollIndicator={false}
          >
            {game.players.map((player) => (
              <PlayerRow
                key={player.id}
                player={player}
                canImpersonate={game.testMode}
                canKick={game.amHost && !player.isHost && !player.isSelf}
                onView={() => game.setActingAs(player.clientId ?? null)}
                onKick={() => player.clientId && game.kickPlayer(player.clientId)}
              />
            ))}
          </ScrollView>

          {game.amHost && game.testMode ? (
            <NeonButton
              icon="person-add-outline"
              label={t("playersSheet.addTestPlayer")}
              onPress={game.addDemoPlayer}
              variant="ghost"
            />
          ) : null}

          <Pressable
            accessibilityRole="button"
            className="flex-row items-center justify-center gap-2 rounded-2xl py-3.5"
            onPress={game.requestLeave}
            style={{ borderColor: "rgba(244,63,94,0.5)", borderWidth: 1.5 }}
          >
            <Ionicons color={neon.magenta} name="exit-outline" size={18} />
            <Text className="text-base font-bold" style={{ color: neon.magenta }}>
              {t("playersSheet.leaveRoom")}
            </Text>
          </Pressable>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog>
  );
}

function PlayerRow({
  player,
  canKick,
  canImpersonate,
  onView,
  onKick,
}: {
  player: Player;
  canKick: boolean;
  canImpersonate: boolean;
  onView: () => void;
  onKick: () => void;
}) {
  const info = (
    <>
      <AvatarVisual avatarId={player.avatarId} colorId={player.colorId} size="sm" />
      <View className="flex-1">
        <View className="flex-row items-center gap-1.5">
          <Text numberOfLines={1} className="text-base font-bold text-foreground">
            {player.name}
          </Text>
          {player.isHost ? <Text style={{ fontSize: 13 }}>👑</Text> : null}
        </View>
        {canImpersonate ? (
          player.isSelf ? (
            <View className="mt-0.5 flex-row items-center gap-1">
              <Ionicons color={neon.green} name="eye" size={13} />
              <Text className="text-xs font-semibold" style={{ color: neon.green }}>
                {t("playersSheet.watchingThisView")}
              </Text>
            </View>
          ) : (
            <Text className="mt-0.5 text-xs text-muted">
              {t("playersSheet.tapToViewPerspective")}
            </Text>
          )
        ) : null}
      </View>
    </>
  );

  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5"
      style={{
        backgroundColor: player.isSelf ? "rgba(139,92,246,0.16)" : "rgba(255,255,255,0.04)",
      }}
    >
      {canImpersonate ? (
        <Pressable
          accessibilityLabel={`${t("playersSheet.viewPerspectiveOf")} ${player.name}`}
          accessibilityRole="button"
          className="flex-1 flex-row items-center gap-3"
          onPress={onView}
        >
          {info}
        </Pressable>
      ) : (
        <View className="flex-1 flex-row items-center gap-3">{info}</View>
      )}

      {canKick ? (
        <Pressable
          accessibilityLabel={`${t("playersSheet.kick")} ${player.name}`}
          accessibilityRole="button"
          className="h-9 w-9 items-center justify-center rounded-full"
          hitSlop={6}
          onPress={onKick}
          style={{ backgroundColor: "rgba(244,63,94,0.12)" }}
        >
          <Ionicons color={neon.magenta} name="close" size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}
