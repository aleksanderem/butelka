import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { FlipCountdown } from "@/components/flip-countdown";
import { NeonButton } from "@/components/neon-button";
import { NeonCard } from "@/components/neon-card";
import { cleanCardText } from "@/game/content-selection";
import { playTimeUp } from "@/lib/sounds";
import { t } from "@/game/ui-strings";
import type { GameApi } from "@/game/use-game";
import { neon } from "@/theme/colors";

export function ChallengeView({ game }: { game: GameApi }) {
  const isTruth = game.challengeType === "prawda";
  const accent = isTruth ? neon.purpleBright : neon.magenta;
  const amLucky = game.amLucky;
  const luckyName = game.luckyPlayer?.name ?? "";
  // Tryb „1 telefon": host obsługuje turę (wybory/przyciski) za wylosowanego, nawet gdy to nie on.
  const controls = amLucky || (game.singleDevice && game.amHost);
  // Czas na odpowiedź (prawda) / wykonanie (wyzwanie); 0 = licznik wyłączony.
  const countdown = isTruth ? game.settings.truthSeconds : game.settings.dareSeconds;

  // Przegrana: czas minął, a szczęśliwiec nie przeszedł dalej. Reset przy nowej karcie.
  const [timedOut, setTimedOut] = useState(false);
  // Która akcja sieciowa trwa (loader na przycisku): losowanie innego pytania / przejście dalej.
  const [pending, setPending] = useState<"reroll" | "pass" | null>(null);
  useEffect(() => {
    setTimedOut(false);
    setPending(null);
  }, [game.challengeText]);

  return (
    <View className="gap-5 pt-2">
      <View className="flex-row items-center justify-center gap-2">
        <Ionicons color={accent} name={isTruth ? "help-circle" : "flash"} size={22} />
        <Text style={{ color: accent }} className="text-lg font-extrabold uppercase tracking-wider">
          {isTruth ? t("challengeView.truth") : t("challengeView.dare")}
        </Text>
      </View>

      <NeonCard className="items-center gap-5" glow={isTruth ? "violet" : "pink"}>
        <Text className="text-center text-xl font-bold leading-8 text-foreground">
          {game.challengeText ? cleanCardText(game.challengeText) : null}
        </Text>
      </NeonCard>

      {countdown > 0 && !timedOut ? (
        <FlipCountdown
          accent={accent}
          onExpire={() => {
            setTimedOut(true);
            playTimeUp();
          }}
          restartKey={game.challengeText ?? ""}
          seconds={countdown}
        />
      ) : null}

      {timedOut ? (
        <View className="flex-row items-center justify-center gap-2">
          <Ionicons color={neon.magenta} name="alarm" size={18} />
          <Text className="text-base font-extrabold" style={{ color: neon.magenta }}>
            {amLucky
              ? t("challengeView.timeUpYouLost")
              : `${t("challengeView.timeUpPlayerLost")} ${luckyName}!`}
          </Text>
        </View>
      ) : (
        <Text className="text-center text-sm font-medium text-muted">
          {controls
            ? isTruth
              ? t("challengeView.answerHonestly")
              : t("challengeView.cantDoIt")
            : isTruth
              ? `${luckyName} ${t("challengeView.playerAnswering")}`
              : `${luckyName} ${t("challengeView.playerDoing")}`}
        </Text>
      )}

      {controls ? (
        timedOut ? (
          <NeonButton
            icon="people"
            label={t("challengeView.nextPlayer")}
            loading={pending === "pass"}
            onPress={() => {
              setPending("pass");
              game.passTurn().finally(() => setPending(null));
            }}
            variant="pink"
          />
        ) : (
          <>
            <View className="flex-row gap-3">
              <NeonButton
                className="flex-1"
                disabled={pending === "pass" || !game.hasContent}
                icon="dice-outline"
                label={t("challengeView.reroll")}
                loading={pending === "reroll"}
                onPress={() => {
                  setPending("reroll");
                  game.nextChallenge().finally(() => setPending(null));
                }}
                variant="ghost"
              />
              <NeonButton
                className="flex-1"
                disabled={pending === "reroll"}
                icon="people"
                label={t("challengeView.nextPlayer")}
                loading={pending === "pass"}
                onPress={() => {
                  setPending("pass");
                  game.passTurn().finally(() => setPending(null));
                }}
                variant="violet"
              />
            </View>
            <Text className="text-center text-xs text-muted">
              {t("challengeView.nextPlayerHint")}
            </Text>
          </>
        )
      ) : null}
    </View>
  );
}
