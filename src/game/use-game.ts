import { useToast } from "heroui-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { avatarOrder } from "@/game/avatars";
import { ensureContent } from "@/game/content-client";
import {
  cancelAttempt,
  finishAttempt,
  IDLE_ENTER_STATE,
  isCurrentAttempt,
  startAttempt,
} from "@/game/enter-attempt";
import { errorMessageKey } from "@/game/error-message";
import { checkJoinCode } from "@/game/join-check";
import { initLang, setLang as applyLang, type Lang } from "@/game/language";
import { setSoundsEnabled as applySoundsEnabled } from "@/lib/sounds";
import { t } from "@/game/ui-strings";
import {
  hasEnabledModes,
  parseSelection,
  serializeSelection,
  withCategoryEnabled,
  withFilter,
  withLevel,
  type ContentFilterId,
  type ContentLevel,
  type ContentSelection,
} from "@/game/content-selection";
import type { ContentBundle } from "@/game/content-types";
import {
  EMPTY_GLOBAL_SETTINGS,
  loadGlobalSettings,
  saveGlobalSettings,
  type GlobalSettings,
} from "@/game/global-settings";
import { colorOrder, defaultSettings, makeRoomCode } from "@/game/data";
import * as roomApi from "@/game/room-api";
import { SPIN_MS } from "@/game/room-api";
import type { EnterRoomParams, PlayerDoc, RoomDoc, VoteDoc } from "@/game/room-api";
import { pickFreeAvatar, uniquePlayerName } from "@/game/player-names";
import { parseHistory } from "@/game/round-history";
import { withTimeout } from "@/game/with-timeout";
import type {
  ApprovalState,
  AvatarId,
  ChallengeType,
  Phase,
  Player,
  RoomSettings,
  RoomTab,
} from "@/game/types";
import { useClientId } from "@/lib/client-id";
import type { PlayerColorId } from "@/theme/colors";

export type Stage = "entry" | "profile" | "room";

const SPIN_TICK_MS = 110;
/** Odliczanie przed automatycznym losowaniem (gdy włączony auto-start). */
const AUTO_START_MS = 2500;
/** Ile najdłużej czekamy na wejście do pokoju, zanim pokażemy brak internetu. */
const ENTER_ROOM_TIMEOUT_MS = 12000;
/** Ukryty kod w polu „numer pokoju”, który przełącza tryb testowy (funkcje deweloperskie). */
const TEST_MODE_CODE = "100704";

function botClientId(): string {
  return `bot_${Math.random().toString(36).slice(2, 9)}`;
}

/** Pochłania przejściowy błąd sieci akcji „strzel i zapomnij" na pokoju, żeby nieobsłużony
 *  promise (np. AppwriteException „fetch failed/offline") nie wywalił UI. Polling co 2,5 s
 *  i tak dociągnie aktualny stan, więc cicho ignorujemy. */
function ignoreNetworkError(): void {
  // celowo nic
}

/**
 * Cały stan i logika gry „Butelka”. Profil i nawigacja są lokalne, a stan pokoju
 * pochodzi z Appwrite (Realtime) — ekrany konsumują niezmieniony interfejs GameApi.
 * Rozstrzygnięcia (spin finalize, liczenie głosów) wykonuje wyłącznie host.
 */
export function useGame() {
  const clientId = useClientId();
  const { toast } = useToast();

  // Lokalny stan profilu i nawigacji (zanim gracz dołączy do pokoju).
  const [stage, setStage] = useState<Stage>("entry");
  const [roomTab, setRoomTab] = useState<RoomTab>("create");
  // Wybrany tryb przy ZAKŁADANIU pokoju: true = „1 telefon" (operator dodaje graczy, bez głosowania).
  const [newRoomSingleDevice, setNewRoomSingleDevice] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [avatarId, setAvatarId] = useState<AvatarId>(avatarOrder[0]);
  const [colorId, setColorId] = useState<PlayerColorId>(colorOrder[0]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [playersOpen, setPlayersOpen] = useState(false);
  const [spinTick, setSpinTick] = useState(0);
  // Testowanie na jednym urządzeniu: tożsamość, jako którą oglądamy/gramy.
  // null = realne urządzenie; inaczej clientId wybranego gracza testowego.
  const [actingClientId, setActingClientId] = useState<string | null>(null);
  // Potwierdzenie wyjścia z pokoju + zapamiętana sesja do ponownego dołączenia z ekranu głównego.
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [lastSession, setLastSession] = useState<{
    code: string;
    name: string;
    avatarId: AvatarId;
    colorId: PlayerColorId;
  } | null>(null);

  // Surowy stan pokoju z Appwrite: undefined = ładowanie, null = pokój nie istnieje.
  const [roomDoc, setRoomDoc] = useState<RoomDoc | null | undefined>(undefined);
  const [playerDocs, setPlayerDocs] = useState<PlayerDoc[]>([]);
  const [voteDocs, setVoteDocs] = useState<VoteDoc[]>([]);

  // Paczka treści z content API (modes/categories/cards) — ładowana raz, cache na dysku.
  const [contentBundle, setContentBundle] = useState<ContentBundle | null>(null);
  useEffect(() => {
    let alive = true;
    void ensureContent()
      .then((bundle) => {
        if (alive && bundle) setContentBundle(bundle);
      })
      .catch(ignoreNetworkError);
    return () => {
      alive = false;
    };
  }, []);

  // Globalne ustawienia gracza (domyślne imię/avatar/kolor + domyślny dobór treści) — z dysku.
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(EMPTY_GLOBAL_SETTINGS);
  const [globalSettingsOpen, setGlobalSettingsOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadGlobalSettings()
      .then((loaded) => {
        if (alive) setGlobalSettings(loaded);
      })
      .catch(ignoreNetworkError);
    return () => {
      alive = false;
    };
  }, []);

  // Synchronizuj runtime'owy przełącznik dźwięków z zapisanym ustawieniem (init + każda zmiana).
  useEffect(() => {
    applySoundsEnabled(globalSettings.soundsEnabled);
  }, [globalSettings.soundsEnabled]);

  // Język treści (PL/EN). Moduł language trzyma stan dla pickera; tu mirror w stanie Reacta,
  // żeby zmiana języka przerenderowała ekrany czytające helpery (catName/cardText itd.).
  const [lang, setLangState] = useState<Lang>("pl");
  useEffect(() => {
    let alive = true;
    void initLang().then((l) => {
      if (alive) setLangState(l);
    });
    return () => {
      alive = false;
    };
  }, []);
  const setLanguage = useCallback(async (next: Lang) => {
    await applyLang(next);
    setLangState(next);
  }, []);

  // Tożsamość, którą traktujemy jako „Ty” (umożliwia podgląd jako gracz testowy).
  const effectiveClientId = actingClientId ?? clientId;

  // Pełne przeładowanie stanu pokoju (po evencie Realtime albo własnej akcji).
  const reload = useCallback(async (code: string) => {
    try {
      const next = await roomApi.loadRoomState(code);
      if (next === null) {
        setRoomDoc(null);
        setPlayerDocs([]);
        setVoteDocs([]);
      } else {
        setRoomDoc(next.room);
        setPlayerDocs(next.players);
        setVoteDocs(next.votes);
      }
    } catch {
      // Przejściowy błąd sieci — zostaw poprzedni stan; Realtime ponowi.
    }
  }, []);

  // Synchronizacja stanu pokoju przez polling (co 2,5 s) po wejściu do pokoju.
  // Świadomie NIE używamy Appwrite Realtime: na natywie WebSocket nie dostarcza eventów,
  // a po opuszczeniu pokoju SDK nie czyści heartbeatu — osierocony ping (socket.send co 20 s
  // na zamkniętym sockecie) rzuca asynchroniczny, nieprzechwytywalny INVALID_STATE_ERR i wywala
  // aplikację. Polling jest niezawodny i wystarczający dla tej tury-po-turze gry.
  useEffect(() => {
    if (stage !== "room" || roomCode.length === 0) {
      return;
    }
    const code = roomCode;
    // Pierwsze wczytanie odraczamy (setState poza ciałem efektu).
    const first = setTimeout(() => void reload(code), 0);
    const poll = setInterval(() => void reload(code), 2500);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
    };
  }, [stage, roomCode, reload]);

  // Host: po SPIN_MS ujawnia szczęśliwca (spinning -> chosen) na podstawie spinStartedAt.
  useEffect(() => {
    if (!roomDoc || roomDoc.phase !== "spinning" || roomDoc.hostClientId !== clientId) {
      return;
    }
    const code = roomDoc.code;
    const seed = roomDoc.spinSeed;
    const startedAt = roomDoc.spinStartedAt ?? Date.now();
    const remaining = Math.max(0, SPIN_MS - (Date.now() - startedAt));
    const id = setTimeout(() => {
      void roomApi
        .finalizeSpin(code, seed)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }, remaining);
    return () => clearTimeout(id);
  }, [roomDoc, clientId, reload]);

  // Host: rozstrzyga głosowanie, gdy pojawiają się głosy. Ref chroni przed nakładaniem się.
  const resolvingRef = useRef(false);
  useEffect(() => {
    if (!roomDoc || !roomDoc.pendingAction || roomDoc.hostClientId !== clientId) {
      return;
    }
    if (resolvingRef.current) {
      return;
    }
    const code = roomDoc.code;
    resolvingRef.current = true;
    void roomApi
      .resolveVotes(roomDoc, playerDocs, voteDocs)
      .then((acted) => {
        // Host po realnym rozstrzygnięciu przeładowuje swój stan — nie czeka tylko na Realtime
        // (inaczej jego własny dialog mógłby nie zniknąć). Reload tylko gdy coś zmieniono => brak pętli.
        if (acted) {
          return reload(code);
        }
      })
      .catch(ignoreNetworkError)
      .finally(() => {
        resolvingRef.current = false;
      });
  }, [clientId, playerDocs, reload, roomDoc, voteDocs]);

  const sortedPlayers = useMemo(
    () => [...playerDocs].sort((a, b) => a.joinedAt - b.joinedAt),
    [playerDocs]
  );

  const pendingApproval = roomDoc?.pendingAction ?? null;

  const approvedClientIds = useMemo(() => {
    if (!pendingApproval) {
      return new Set<string>();
    }
    return new Set(
      voteDocs.filter((v) => v.action === pendingApproval && v.approved).map((v) => v.clientId)
    );
  }, [voteDocs, pendingApproval]);

  const players: Player[] = useMemo(
    () =>
      sortedPlayers.map((p) => ({
        id: p.$id,
        name: p.name,
        avatarId: p.avatarId as AvatarId,
        colorId: p.colorId as PlayerColorId,
        isSelf: p.clientId === effectiveClientId,
        isHost: p.clientId === roomDoc?.hostClientId,
        clientId: p.clientId,
        approved: approvedClientIds.has(p.clientId),
      })),
    [sortedPlayers, effectiveClientId, roomDoc, approvedClientIds]
  );

  const amHost = players.some((p) => p.isSelf && p.isHost);

  // Podgląd jako gracz testowy: kogo oglądamy i czy to ktoś inny niż my.
  const viewAsPlayer = players.find((p) => p.isSelf) ?? null;
  const isImpersonating =
    actingClientId !== null &&
    actingClientId !== clientId &&
    players.some((p) => p.clientId === actingClientId);

  // Jeśli oglądany gracz testowy zniknął (wyleciał/wyszedł) — wróć do swojego widoku.
  useEffect(() => {
    if (actingClientId === null) {
      return;
    }
    if (players.length > 0 && !players.some((p) => p.clientId === actingClientId)) {
      const id = setTimeout(() => setActingClientId(null), 0);
      return () => clearTimeout(id);
    }
  }, [actingClientId, players]);

  const phase: Phase = roomDoc?.phase ?? "lobby";
  const settings: RoomSettings = useMemo(
    () =>
      roomDoc
        ? {
            endTurnApproval: roomDoc.endTurnApproval ?? "off",
            nextTruthApproval: roomDoc.nextTruthApproval ?? "off",
            nextDareApproval: roomDoc.nextDareApproval ?? "off",
            autoStart: roomDoc.autoStart ?? false,
            truthSeconds: roomDoc.truthSeconds ?? 0,
            dareSeconds: roomDoc.dareSeconds ?? 0,
          }
        : defaultSettings,
    [roomDoc]
  );
  const challengeType = (roomDoc?.challengeType ?? null) as ChallengeType | null;
  const challengeText = roomDoc?.challengeText ?? null;
  // Tryb pokoju: „1 telefon" (operator dodaje graczy, bez głosowania).
  const singleDevice = roomDoc?.singleDevice ?? false;

  // Przebieg gry: log zakończonych tur (parsowany z roomDoc.history).
  const roundHistory = useMemo(() => parseHistory(roomDoc?.history), [roomDoc?.history]);

  // Dobór treści pokoju (modeKey -> poziom 0..3), czytany z roomDoc.
  const contentSelection: ContentSelection = useMemo(
    () => parseSelection(roomDoc?.contentSelection),
    [roomDoc?.contentSelection]
  );
  // Czy w pokoju jest choć jeden włączony tryb. Bez niego nie losujemy ani gracza, ani karty.
  const hasContent = hasEnabledModes(contentSelection);

  // Auto-start: host losuje automatycznie po krótkim odliczaniu, gdy włączone i są ≥2 gracze.
  // Refy (synchronizowane w efekcie), żeby polling (reload co 2,5 s) nie resetował timera —
  // deps efektu to stabilne prymitywy.
  const roomDocRef = useRef(roomDoc);
  const playerDocsRef = useRef(playerDocs);
  useEffect(() => {
    roomDocRef.current = roomDoc;
    playerDocsRef.current = playerDocs;
  });
  const isHostDevice = !!roomDoc && roomDoc.hostClientId === clientId;
  useEffect(() => {
    if (
      !isHostDevice ||
      !settings.autoStart ||
      phase !== "lobby" ||
      players.length < 2 ||
      !hasContent
    ) {
      return;
    }
    const id = setTimeout(() => {
      const rd = roomDocRef.current;
      if (rd) {
        void roomApi
          .startSpin(rd, playerDocsRef.current)
          .then(() => reload(rd.code))
          .catch(ignoreNetworkError);
      }
    }, AUTO_START_MS);
    return () => clearTimeout(id);
  }, [isHostDevice, settings.autoStart, phase, players.length, hasContent, reload]);

  const approval: ApprovalState | null = useMemo(() => {
    if (!pendingApproval) {
      return null;
    }
    const total = sortedPlayers.length;
    const rejected = voteDocs.filter((v) => v.action === pendingApproval && !v.approved).length;
    const myVote = voteDocs.find(
      (v) => v.action === pendingApproval && v.clientId === effectiveClientId
    );
    const mode =
      pendingApproval === "endTurn"
        ? settings.endTurnApproval
        : pendingApproval === "nextTruth"
          ? settings.nextTruthApproval
          : settings.nextDareApproval;
    return {
      action: pendingApproval,
      approved: approvedClientIds.size,
      rejected,
      total,
      needed: roomApi.neededForThreshold(mode, total),
      myVote: myVote ? myVote.approved : null,
    };
  }, [
    pendingApproval,
    sortedPlayers.length,
    voteDocs,
    effectiveClientId,
    approvedClientIds,
    settings,
  ]);

  const luckyClientId = roomDoc?.luckyClientId ?? null;
  const luckyMatch = luckyClientId ? players.findIndex((p) => p.clientId === luckyClientId) : -1;
  const luckyIndex = luckyMatch >= 0 ? luckyMatch : null;
  const luckyPlayer = luckyIndex === null ? null : (players[luckyIndex] ?? null);
  const amLucky = luckyPlayer?.isSelf ?? false;

  // Test na jednym urządzeniu: gdy zaczyna się głosowanie, zapamiętaj widok, którym
  // sterujesz (np. szczęśliwiec klikający „Następne”). Po zakończeniu głosowania wróć do niego.
  const viewBeforeApprovalRef = useRef<string | null>(null);
  const prevPendingRef = useRef<typeof pendingApproval>(pendingApproval);
  useEffect(() => {
    const prev = prevPendingRef.current;
    prevPendingRef.current = pendingApproval;
    if (prev === null && pendingApproval !== null) {
      viewBeforeApprovalRef.current = actingClientId;
      return;
    }
    if (prev !== null && pendingApproval === null) {
      const restore = viewBeforeApprovalRef.current;
      const id = setTimeout(() => setActingClientId(restore), 0);
      return () => clearTimeout(id);
    }
  }, [pendingApproval, actingClientId]);

  // Animacja krążenia karty (czysto kliencka): podczas „spinning” migamy graczami.
  useEffect(() => {
    if (phase !== "spinning" || players.length === 0) {
      return;
    }
    const id = setInterval(() => setSpinTick((tick) => tick + 1), SPIN_TICK_MS);
    return () => clearInterval(id);
  }, [phase, players.length]);

  const activeIndex = useMemo(() => {
    if (phase === "spinning" && players.length > 0) {
      return spinTick % players.length;
    }
    if (phase === "chosen" || phase === "task") {
      return luckyIndex;
    }
    return null;
  }, [phase, players.length, spinTick, luckyIndex]);

  const activePlayer = activeIndex === null ? null : (players[activeIndex] ?? null);

  // Jeśli pokój zniknął (wszyscy wyszli) — wróć do ekranu startowego (poza ciałem efektu).
  const roomMissing = stage === "room" && roomCode.length > 0 && roomDoc === null;
  useEffect(() => {
    if (!roomMissing) {
      return;
    }
    const id = setTimeout(() => {
      setStage("entry");
      setRoomCode("");
    }, 0);
    return () => clearTimeout(id);
  }, [roomMissing]);

  const normalizedName = playerName.trim();
  const normalizedJoinCode = joinCode.replace(/\D/g, "");
  const canEnterRoom = normalizedName.length >= 2;
  const canSpin = phase === "lobby" && players.length >= 2 && hasContent;

  const approvalCount = useMemo(
    () =>
      [settings.endTurnApproval, settings.nextTruthApproval, settings.nextDareApproval].filter(
        (mode) => mode !== "off"
      ).length,
    [settings]
  );

  // Wchodzenie do pokoju: ref działa od razu (blokuje drugie stuknięcie), stan odświeża przycisk.
  const enterStateRef = useRef(IDLE_ENTER_STATE);
  const [isEntering, setIsEntering] = useState(false);
  // Sprawdzanie kodu pokoju na ekranie startowym (loader na przycisku „Dołącz”).
  const [isCheckingJoin, setIsCheckingJoin] = useState(false);

  /** Gracz zrezygnował z wchodzenia — spóźniony wynik trwającej próby zostanie zignorowany. */
  const cancelEntering = useCallback(() => {
    enterStateRef.current = cancelAttempt(enterStateRef.current);
    setIsEntering(false);
    setIsCheckingJoin(false);
  }, []);

  /** Wchodzi do pokoju z limitem czasu. true = udało się i gracz w międzyczasie nie zrezygnował. */
  const tryEnterRoom = useCallback(
    async (params: EnterRoomParams, failedLabel: string): Promise<boolean> => {
      const started = startAttempt(enterStateRef.current);
      if (!started) {
        return false;
      }
      enterStateRef.current = started;
      setIsEntering(true);
      const isCurrent = () => isCurrentAttempt(enterStateRef.current, started.attempt);
      try {
        await withTimeout(roomApi.enterRoom(params), ENTER_ROOM_TIMEOUT_MS);
        return isCurrent();
      } catch (error) {
        if (isCurrent()) {
          toast.show({
            variant: "danger",
            label: failedLabel,
            description: t(errorMessageKey(error)),
          });
        }
        return false;
      } finally {
        // Stara próba nie może zgasić nowej.
        enterStateRef.current = finishAttempt(enterStateRef.current, started.attempt);
        if (isCurrent()) {
          setIsEntering(false);
        }
      }
    },
    [toast]
  );

  /** Auto-wypełnia onboarding domyślnym profilem z globalnych ustawień (jeśli ustawiony). */
  const seedProfileFromGlobals = useCallback(() => {
    const defaultName = globalSettings.name.trim();
    if (defaultName) setPlayerName(defaultName);
    if (globalSettings.avatarId) setAvatarId(globalSettings.avatarId);
    if (globalSettings.colorId) setColorId(globalSettings.colorId);
  }, [globalSettings]);

  const createRoom = useCallback(() => {
    // Kod generujemy lokalnie — przejście do onboardingu jest natychmiastowe,
    // a pokój powstaje w backendzie dopiero przy wejściu do gry (completeProfile).
    cancelEntering(); // ewentualny powrót do sesji w toku przestaje obowiązywać
    setRoomCode(makeRoomCode());
    setRoomTab("create");
    setNewRoomSingleDevice(false);
    seedProfileFromGlobals();
    setStage("profile");
  }, [cancelEntering, seedProfileFromGlobals]);

  const joinRoom = useCallback(async (): Promise<void> => {
    // Ukryty przełącznik trybu testowego — kod „100704” nie dołącza do pokoju, tylko przełącza tryb.
    // Tylko w buildzie deweloperskim; w produkcji kod jest bezczynny (funkcje testowe niedostępne).
    if (normalizedJoinCode === TEST_MODE_CODE) {
      if (__DEV__) {
        const next = !globalSettings.testMode;
        setGlobalSettings((prev) => {
          const updated = { ...prev, testMode: next };
          void saveGlobalSettings(updated);
          return updated;
        });
        toast.show({
          variant: next ? "success" : "default",
          label: t("useGame.testModeLabel"),
          description: next ? t("useGame.testModeOn") : t("useGame.testModeOff"),
        });
      }
      setJoinCode("");
      return;
    }
    if (normalizedJoinCode.length < 6) {
      return;
    }
    // Najpierw sprawdzamy, czy pokój istnieje — dopiero potem tworzenie postaci.
    // Ta sama próba co wejście do pokoju: drugie stuknięcie nic nie robi, cancelEntering unieważnia.
    const started = startAttempt(enterStateRef.current);
    if (!started) {
      return;
    }
    enterStateRef.current = started;
    setIsEntering(true);
    setIsCheckingJoin(true);
    const code = normalizedJoinCode;
    const result = await checkJoinCode(code, roomApi.roomExists, ENTER_ROOM_TIMEOUT_MS);
    const current = isCurrentAttempt(enterStateRef.current, started.attempt);
    enterStateRef.current = finishAttempt(enterStateRef.current, started.attempt);
    if (!current) {
      return; // gracz w międzyczasie zrezygnował (np. „Utwórz pokój”) — spóźniony wynik ignorujemy
    }
    setIsEntering(false);
    setIsCheckingJoin(false);
    if (!result.ok) {
      // Gracz zostaje na ekranie startowym.
      toast.show({
        variant: "danger",
        label: t("useGame.joinFailed"),
        description: t(result.messageKey),
      });
      return;
    }
    setRoomCode(code);
    setRoomTab("join");
    seedProfileFromGlobals();
    setStage("profile");
  }, [globalSettings.testMode, normalizedJoinCode, seedProfileFromGlobals, toast]);

  const completeProfile = useCallback(async () => {
    if (!canEnterRoom || !clientId || !roomCode) {
      return;
    }
    const entered = await tryEnterRoom(
      {
        code: roomCode,
        asHost: roomTab === "create",
        clientId,
        name: normalizedName,
        avatarId,
        colorId,
        // Przy zakładaniu pokoju startujemy z globalnego domyślnego doboru treści.
        contentSelection: serializeSelection(globalSettings.contentSelection),
        singleDevice: newRoomSingleDevice,
      },
      roomTab === "create" ? t("useGame.createRoomFailed") : t("useGame.joinFailed")
    );
    if (!entered) {
      // Najczęściej: dołączanie do nieistniejącego pokoju. Zostajemy na onboardingu.
      return;
    }
    setRoomDoc(undefined);
    setPlayerDocs([]);
    setVoteDocs([]);
    setStage("room");
  }, [
    avatarId,
    canEnterRoom,
    clientId,
    colorId,
    globalSettings,
    newRoomSingleDevice,
    normalizedName,
    roomCode,
    roomTab,
    tryEnterRoom,
  ]);

  const leaveRoom = useCallback(() => {
    // Zamknij dialog i wróć NATYCHMIAST (synchronicznie) — usunięcie gracza leci w tle.
    // Sesję zapamiętujemy, żeby można było dołączyć ponownie z ekranu głównego.
    cancelEntering();
    setConfirmLeaveOpen(false);
    setPlayersOpen(false);
    setSettingsOpen(false);
    // Tylko z pokoju: na etapie profilu gracz jeszcze nie wszedł, więc nie ma do czego wracać.
    if (stage === "room" && roomCode && clientId) {
      setLastSession({ code: roomCode, name: playerName, avatarId, colorId });
      void roomApi.leaveRoom(roomCode, clientId).catch(ignoreNetworkError);
    }
    setActingClientId(null);
    setStage("entry");
    setRoomCode("");
    setJoinCode("");
    setPlayerName("");
    setRoomDoc(undefined);
    setPlayerDocs([]);
    setVoteDocs([]);
  }, [avatarId, cancelEntering, clientId, colorId, playerName, roomCode, stage]);

  /** Powrót do ekranu głównego BEZ wychodzenia (sesja zostaje aktywna) — strzałka „wstecz". */
  const requestLeave = useCallback(() => {
    setPlayersOpen(false);
    setSettingsOpen(false);
    setConfirmLeaveOpen(true);
  }, []);

  /** Ponowne dołączenie do ostatniej sesji (z ekranu głównego). */
  const rejoinSession = useCallback(async () => {
    if (!lastSession || !clientId || enterStateRef.current.entering) {
      return;
    }
    const session = lastSession;
    setPlayerName(session.name);
    setAvatarId(session.avatarId);
    setColorId(session.colorId);
    setRoomCode(session.code);
    const entered = await tryEnterRoom(
      {
        code: session.code,
        asHost: true,
        clientId,
        name: session.name,
        avatarId: session.avatarId,
        colorId: session.colorId,
      },
      t("useGame.rejoinFailed")
    );
    if (!entered) {
      return;
    }
    setRoomDoc(undefined);
    setPlayerDocs([]);
    setVoteDocs([]);
    setLastSession(null);
    setStage("room");
  }, [clientId, lastSession, tryEnterRoom]);

  const dismissSession = useCallback(() => setLastSession(null), []);

  /** Podgląd jako wybrany gracz (null = wróć do własnego widoku). */
  const setActingAs = useCallback(
    (target: string | null) => {
      setActingClientId(target === clientId ? null : target);
    },
    [clientId]
  );

  const kickPlayer = useCallback(
    (targetClientId: string) => {
      if (roomDoc && effectiveClientId) {
        const code = roomDoc.code;
        void roomApi
          .kickPlayer(roomDoc, effectiveClientId, targetClientId)
          .then(() => reload(code))
          .catch(ignoreNetworkError);
      }
    },
    [effectiveClientId, reload, roomDoc]
  );

  const addDemoPlayer = useCallback(
    (name?: string): Promise<void> => {
      if (!roomCode) {
        return Promise.resolve();
      }
      const i = playerDocs.length;
      const trimmed = name?.trim();
      // Imię i avatar unikalne w pokoju — inaczej na jednym telefonie nie wiadomo, czyja tura.
      const takenNames = playerDocs.map((p) => p.name);
      const wanted = trimmed && trimmed.length > 0 ? trimmed : `Gracz ${i + 1}`;
      return roomApi
        .enterRoom({
          code: roomCode,
          asHost: false,
          clientId: botClientId(),
          name: uniquePlayerName(wanted, takenNames),
          avatarId: pickFreeAvatar(
            playerDocs.map((p) => p.avatarId),
            avatarOrder
          ),
          colorId: colorOrder[i % colorOrder.length],
        })
        .then(() => reload(roomCode))
        .catch(ignoreNetworkError);
    },
    [playerDocs, reload, roomCode]
  );

  const spin = useCallback((): Promise<void> => {
    if (!roomDoc) {
      return Promise.resolve();
    }
    const code = roomDoc.code;
    return roomApi
      .startSpin(roomDoc, playerDocs)
      .then(() => reload(code))
      .catch(ignoreNetworkError);
  }, [playerDocs, reload, roomDoc]);

  const pickChallenge = useCallback(
    (type: ChallengeType): Promise<void> => {
      if (!roomDoc) {
        return Promise.resolve();
      }
      const code = roomDoc.code;
      return roomApi
        .pickChallenge(roomDoc, type)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    },
    [reload, roomDoc]
  );

  const rerollChallenge = useCallback(() => {
    if (roomDoc) {
      const code = roomDoc.code;
      void roomApi
        .rerollChallenge(roomDoc)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }
  }, [reload, roomDoc]);

  const rerollLucky = useCallback(() => {
    if (roomDoc) {
      const code = roomDoc.code;
      void roomApi
        .rerollLucky(roomDoc, playerDocs)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }
  }, [playerDocs, reload, roomDoc]);

  const nextChallenge = useCallback((): Promise<void> => {
    if (!roomDoc || !effectiveClientId || !challengeType) {
      return Promise.resolve();
    }
    const code = roomDoc.code;
    const action = challengeType === "prawda" ? "nextTruth" : "nextDare";
    return roomApi
      .requestAction(roomDoc, effectiveClientId, action, playerDocs)
      .then(() => reload(code))
      .catch(ignoreNetworkError);
  }, [challengeType, effectiveClientId, playerDocs, reload, roomDoc]);

  const passTurn = useCallback((): Promise<void> => {
    if (!roomDoc || !effectiveClientId) {
      return Promise.resolve();
    }
    const code = roomDoc.code;
    return roomApi
      .requestAction(roomDoc, effectiveClientId, "endTurn", playerDocs)
      .then(() => reload(code))
      .catch(ignoreNetworkError);
  }, [effectiveClientId, playerDocs, reload, roomDoc]);

  const confirmApproval = useCallback(() => {
    if (roomDoc && roomDoc.pendingAction && effectiveClientId) {
      const code = roomDoc.code;
      void roomApi
        .upsertVote(code, roomDoc.pendingAction, effectiveClientId, true)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }
  }, [effectiveClientId, reload, roomDoc]);

  const rejectApproval = useCallback(() => {
    if (roomDoc && roomDoc.pendingAction && effectiveClientId) {
      const code = roomDoc.code;
      void roomApi
        .upsertVote(code, roomDoc.pendingAction, effectiveClientId, false)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }
  }, [effectiveClientId, reload, roomDoc]);

  /** Zamknięcie dialogu głosowania = anulowanie akcji (czyści pendingAction i głosy dla wszystkich). */
  const cancelApproval = useCallback(() => {
    if (roomDoc && roomDoc.pendingAction) {
      const code = roomDoc.code;
      void roomApi
        .cancelAction(code)
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    }
  }, [reload, roomDoc]);

  const updateSettings = useCallback(
    (patch: Partial<RoomSettings>) => {
      if (roomDoc) {
        const code = roomDoc.code;
        const merged = {
          endTurnApproval: settings.endTurnApproval,
          nextTruthApproval: settings.nextTruthApproval,
          nextDareApproval: settings.nextDareApproval,
          autoStart: settings.autoStart,
          truthSeconds: settings.truthSeconds,
          dareSeconds: settings.dareSeconds,
          ...patch,
        };
        void roomApi
          .updateSettings(code, merged)
          .then(() => reload(code))
          .catch(ignoreNetworkError);
      }
    },
    [reload, roomDoc, settings]
  );

  // --- Dobór treści POKOJU (host zapisuje na roomDoc.contentSelection) ---
  const mutateRoomSelection = useCallback(
    (fn: (sel: ContentSelection) => ContentSelection) => {
      if (!roomDoc) return;
      const code = roomDoc.code;
      const next = fn(parseSelection(roomDoc.contentSelection));
      void roomApi
        .updateContentSelection(code, serializeSelection(next))
        .then(() => reload(code))
        .catch(ignoreNetworkError);
    },
    [reload, roomDoc]
  );
  const setContentLevel = useCallback(
    (modeGroup: string, level: ContentLevel) =>
      mutateRoomSelection((s) => withLevel(s, modeGroup, level)),
    [mutateRoomSelection]
  );
  const setRoomCategoryEnabled = useCallback(
    (categoryId: string, enabled: boolean) =>
      mutateRoomSelection((s) => withCategoryEnabled(s, categoryId, enabled)),
    [mutateRoomSelection]
  );
  const setRoomFilter = useCallback(
    (filterId: ContentFilterId, on: boolean) =>
      mutateRoomSelection((s) => withFilter(s, filterId, on)),
    [mutateRoomSelection]
  );

  /** Aktualizuje globalne ustawienia (imię/avatar/kolor/wiek) i zapisuje na dysk. */
  const updateGlobalSettings = useCallback((patch: Partial<GlobalSettings>) => {
    setGlobalSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveGlobalSettings(next);
      return next;
    });
  }, []);

  // --- Domyślny dobór treści GLOBALNY (urządzeniowy; stosowany przy zakładaniu pokoju) ---
  const mutateGlobalSelection = useCallback((fn: (sel: ContentSelection) => ContentSelection) => {
    setGlobalSettings((prev) => {
      const next = { ...prev, contentSelection: fn(prev.contentSelection) };
      void saveGlobalSettings(next);
      return next;
    });
  }, []);
  const setGlobalContentLevel = useCallback(
    (modeGroup: string, level: ContentLevel) =>
      mutateGlobalSelection((s) => withLevel(s, modeGroup, level)),
    [mutateGlobalSelection]
  );
  const setGlobalCategoryEnabled = useCallback(
    (categoryId: string, enabled: boolean) =>
      mutateGlobalSelection((s) => withCategoryEnabled(s, categoryId, enabled)),
    [mutateGlobalSelection]
  );
  const setGlobalFilter = useCallback(
    (filterId: ContentFilterId, on: boolean) =>
      mutateGlobalSelection((s) => withFilter(s, filterId, on)),
    [mutateGlobalSelection]
  );

  // --- Bramka wieku + akceptacje kategorii (per-urządzenie) ---
  const verifyAge = useCallback(
    () => updateGlobalSettings({ ageVerified: true }),
    [updateGlobalSettings]
  );

  const setSoundsEnabled = useCallback(
    (on: boolean) => updateGlobalSettings({ soundsEnabled: on }),
    [updateGlobalSettings]
  );
  const acceptCategory = useCallback((categoryId: string) => {
    setGlobalSettings((prev) => {
      if (prev.acceptedCategories.includes(categoryId)) return prev;
      const next = { ...prev, acceptedCategories: [...prev.acceptedCategories, categoryId] };
      void saveGlobalSettings(next);
      return next;
    });
  }, []);

  return {
    // stan
    stage,
    roomTab,
    newRoomSingleDevice,
    singleDevice,
    roomCode,
    joinCode,
    playerName,
    avatarId,
    colorId,
    players,
    phase,
    activeIndex,
    activePlayer,
    luckyIndex,
    luckyPlayer,
    amHost,
    amLucky,
    challengeType,
    challengeText,
    roundHistory,
    settings,
    contentBundle,
    contentSelection,
    globalSettings,
    globalSettingsOpen,
    categoriesOpen,
    lang,
    setLanguage,
    // __DEV__-gated: nawet jeśli flaga została zapisana, w produkcji funkcje testowe są ukryte.
    testMode: __DEV__ && globalSettings.testMode,
    soundsEnabled: globalSettings.soundsEnabled,
    setSoundsEnabled,
    ageVerified: globalSettings.ageVerified,
    acceptedCategories: globalSettings.acceptedCategories,
    settingsOpen,
    pendingApproval,
    approval,
    approvalCount,
    canEnterRoom,
    isEntering,
    isCheckingJoin,
    canSpin,
    hasContent,
    normalizedName,
    normalizedJoinCode,
    // podgląd jako gracz testowy
    playersOpen,
    actingClientId,
    isImpersonating,
    viewAsPlayer,
    // wyjście z pokoju + zapamiętana sesja
    confirmLeaveOpen,
    lastSession,
    // settery pól formularza
    setRoomTab,
    setNewRoomSingleDevice,
    setJoinCode,
    setPlayerName,
    setAvatarId,
    setColorId,
    setSettingsOpen,
    setPlayersOpen,
    setConfirmLeaveOpen,
    setGlobalSettingsOpen,
    setCategoriesOpen,
    // akcje
    createRoom,
    joinRoom,
    leaveRoom,
    requestLeave,
    rejoinSession,
    dismissSession,
    completeProfile,
    addDemoPlayer,
    setActingAs,
    kickPlayer,
    spin,
    pickChallenge,
    rerollLucky,
    rerollChallenge,
    nextChallenge,
    passTurn,
    confirmApproval,
    rejectApproval,
    cancelApproval,
    updateSettings,
    setContentLevel,
    setRoomCategoryEnabled,
    setRoomFilter,
    updateGlobalSettings,
    setGlobalContentLevel,
    setGlobalCategoryEnabled,
    setGlobalFilter,
    verifyAge,
    acceptCategory,
  };
}

export type GameApi = ReturnType<typeof useGame>;
