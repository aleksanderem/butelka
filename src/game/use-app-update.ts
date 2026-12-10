import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { useToast } from "heroui-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform } from "react-native";

import {
  openFirst,
  parseBuild,
  parseDismissed,
  parseUpdate,
  shouldCheck,
  shouldPrompt,
  storeUrls,
  type AppUpdate,
  type DismissedUpdate,
} from "@/game/app-update";
import { t } from "@/game/ui-strings";
import { withTimeout } from "@/game/with-timeout";
import { COL_APP_UPDATES, databases, DB_ID } from "@/lib/appwrite";

const DISMISSED_KEY = "butelka.update.dismissed.v1";
const FETCH_TIMEOUT_MS = 8000;

export interface AppUpdateApi {
  /** Nowa wersja do pokazania; null = nic nie pokazuj. */
  update: AppUpdate | null;
  openStore: () => void;
  dismiss: () => void;
}

/** Numer zainstalowanej wersji; null (np. web) wyłącza całe sprawdzanie. */
function readCurrentBuild(): number | null {
  if (Platform.OS === "android") return parseBuild(Constants.expoConfig?.android?.versionCode);
  if (Platform.OS === "ios") return parseBuild(Constants.expoConfig?.ios?.buildNumber);
  return null;
}

/** Brak dokumentu, brak sieci i złe dane znaczą to samo: nie ma czego pokazać. */
async function fetchUpdate(): Promise<AppUpdate | null> {
  try {
    const doc: unknown = await withTimeout(
      databases.getDocument(DB_ID, COL_APP_UPDATES, Platform.OS),
      FETCH_TIMEOUT_MS
    );
    return parseUpdate(doc);
  } catch {
    return null;
  }
}

async function loadDismissed(): Promise<DismissedUpdate | null> {
  try {
    return parseDismissed(await AsyncStorage.getItem(DISMISSED_KEY));
  } catch {
    return null;
  }
}

async function saveDismissed(dismissed: DismissedUpdate): Promise<void> {
  try {
    await AsyncStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissed));
  } catch {
    // brak dostępu do pamięci telefonu — „Później” działa do końca tej sesji
  }
}

/** Sprawdza po starcie i po powrocie z tła, czy w sklepie jest nowsza wersja gry. */
export function useAppUpdate(): AppUpdateApi {
  const { toast } = useToast();
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  // „Później” z tej sesji: działa od razu, także gdy sprawdzanie właśnie trwa.
  const dismissedRef = useRef<DismissedUpdate | null>(null);

  useEffect(() => {
    const currentBuild = readCurrentBuild();
    if (currentBuild === null) return undefined;

    let alive = true;
    let lastCheckAt: number | null = null;

    const check = async (): Promise<void> => {
      const startedAt = Date.now();
      if (!shouldCheck(lastCheckAt, startedAt)) return;
      lastCheckAt = startedAt;

      const next = await fetchUpdate();
      const stored = await loadDismissed();
      if (!alive) return;
      const dismissed = dismissedRef.current ?? stored;
      setUpdate(shouldPrompt(next, currentBuild, dismissed, Date.now()) ? next : null);
    };

    void check();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  const openStore = useCallback(() => {
    void openFirst(storeUrls(Platform.OS), (url) => Linking.openURL(url)).then((opened) => {
      if (opened) return;
      toast.show({
        variant: "danger",
        label: t("updateScreen.openStoreFailed"),
        description: t("updateScreen.openStoreFailedHint"),
      });
    });
  }, [toast]);

  const dismiss = useCallback(() => {
    if (!update) return;
    const dismissed: DismissedUpdate = { build: update.build, at: Date.now() };
    dismissedRef.current = dismissed;
    setUpdate(null);
    void saveDismissed(dismissed);
  }, [update]);

  return { update, openStore, dismiss };
}
