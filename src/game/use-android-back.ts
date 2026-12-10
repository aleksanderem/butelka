import { useEffect, useEffectEvent, useRef } from "react";
import { BackHandler, Platform, ToastAndroid } from "react-native";

import { backAction, shouldExitApp } from "@/game/back-action";
import { t } from "@/game/ui-strings";
import type { GameApi } from "@/game/use-game";

/**
 * Rejestruje obsługę „wstecz" Androida RAZ przy montowaniu (aktualne dane czyta przez
 * useEffectEvent). Dzięki temu kolejność rejestracji jest stała: handler zarejestrowany
 * później (np. przez ekran otwarty później) ma pierwszeństwo. `handler` zwraca true, gdy
 * zdarzenie obsłużył; false przepuszcza je dalej (ostatecznie: wyjście z aplikacji).
 */
export function useHardwareBack(handler: () => boolean): void {
  const onBack = useEffectEvent(handler);

  useEffect(() => {
    if (Platform.OS !== "android") return undefined;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => onBack());
    return () => sub.remove();
  }, []);
}

/**
 * Globalna obsługa „wstecz" dla stanów trzymanych w grze (use-game) i ekranu aktualizacji.
 * `dismissUpdate` = „Później", gdy ekran aktualizacji jest widoczny, inaczej null. Obsługa jest
 * tutaj, a nie w samym ekranie, żeby nie zależała od kolejności rejestracji: efekty dzieci
 * uruchamiają się przed efektami rodzica, więc ekran zamontowany razem z nim przegrałby z wyjściem.
 */
export function useAndroidBack(game: GameApi, dismissUpdate: (() => void) | null): void {
  // Kiedy ostatnio wciśnięto „wstecz" na ekranie startowym (null = jeszcze nie / wyzerowane).
  const lastExitPressRef = useRef<number | null>(null);

  useHardwareBack(() => {
    const action = backAction({ ...game, updateOpen: dismissUpdate !== null });
    const lastExitPressAt = lastExitPressRef.current;
    lastExitPressRef.current = null;

    switch (action) {
      case "closePlayers":
        game.setPlayersOpen(false);
        return true;
      case "closeLeaveConfirm":
        game.setConfirmLeaveOpen(false);
        return true;
      case "closeRoomSettings":
        game.setSettingsOpen(false);
        return true;
      case "requestLeave":
        game.requestLeave();
        return true;
      case "leaveProfile":
        game.leaveRoom();
        return true;
      case "closeGlobalSettings":
        game.setGlobalSettingsOpen(false);
        return true;
      case "closeCategories":
        game.setCategoriesOpen(false);
        return true;
      case "dismissUpdate":
        dismissUpdate?.();
        return true;
      case "exitApp": {
        const now = Date.now();
        if (shouldExitApp(lastExitPressAt, now)) return false;
        lastExitPressRef.current = now;
        ToastAndroid.show(t("androidBack.pressAgain"), ToastAndroid.SHORT);
        return true;
      }
    }
  });
}
