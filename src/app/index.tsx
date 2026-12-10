import type { JSX } from "react";

import { Screen } from "@/components/screen";
import { canShowUpdateScreen } from "@/game/app-update";
import { useAndroidBack } from "@/game/use-android-back";
import { useAppUpdate } from "@/game/use-app-update";
import { useGame } from "@/game/use-game";
import { ApprovalModal } from "@/screens/approval-modal";
import { CategoriesScreen } from "@/screens/categories-screen";
import { GlobalSettingsScreen } from "@/screens/global-settings-screen";
import { LeaveConfirmDialog } from "@/screens/leave-confirm-dialog";
import { OnboardingScreen } from "@/screens/onboarding-screen";
import { RoomScreen } from "@/screens/room-screen";
import { SettingsScreen } from "@/screens/settings-screen";
import { StartScreen } from "@/screens/start-screen";
import { UpdateScreen } from "@/screens/update-screen";

export default function HomeScreen(): JSX.Element {
  const game = useGame();
  const { update, openStore, dismiss } = useAppUpdate();
  const visibleUpdate = canShowUpdateScreen(game) ? update : null;
  useAndroidBack(game, visibleUpdate ? dismiss : null);

  return (
    <Screen>
      {game.stage === "entry" ? (
        game.globalSettingsOpen ? (
          <GlobalSettingsScreen game={game} />
        ) : game.categoriesOpen ? (
          <CategoriesScreen game={game} />
        ) : visibleUpdate ? (
          // key: zmiana języka montuje ekran od nowa, żeby wszystkie teksty były w jednym języku.
          <UpdateScreen
            key={game.lang}
            lang={game.lang}
            onLater={dismiss}
            onUpdate={openStore}
            update={visibleUpdate}
          />
        ) : (
          <StartScreen game={game} />
        )
      ) : game.stage === "profile" ? (
        <OnboardingScreen game={game} />
      ) : game.settingsOpen ? (
        <SettingsScreen game={game} />
      ) : (
        <RoomScreen game={game} />
      )}

      <ApprovalModal game={game} />
      <LeaveConfirmDialog game={game} />
    </Screen>
  );
}
