import { Fragment, type JSX } from "react";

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
      {/* key: zmiana języka montuje ekrany od nowa. React Compiler zapamiętuje wyniki t(),
          więc zwykły rerender zostawiłby część tekstów w poprzednim języku. */}
      <Fragment key={game.lang}>
        {game.stage === "entry" ? (
          game.globalSettingsOpen ? (
            <GlobalSettingsScreen game={game} />
          ) : game.categoriesOpen ? (
            <CategoriesScreen game={game} />
          ) : visibleUpdate ? (
            <UpdateScreen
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
      </Fragment>
    </Screen>
  );
}
