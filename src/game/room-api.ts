// Niskopoziomowe operacje na pokoju w Appwrite (odpowiednik dawnych mutacji Convex,
// teraz po stronie klienta). use-game.ts dokłada React, reaktywność (Realtime) i to,
// że rozstrzygnięcia (spin finalize, liczenie głosów) wykonuje wyłącznie host.

import { Query } from "@/lib/appwrite-sdk";
import { COL_PLAYERS, COL_ROOMS, COL_VOTES, DB_ID, databases } from "@/lib/appwrite";
import {
  cleanCardText,
  DEFAULT_SELECTION,
  hasEnabledModes,
  parseSelection,
  pickCardText,
  serializeSelection,
} from "@/game/content-selection";
import { RoomNotFoundError } from "@/game/error-message";
import { appendHistory } from "@/game/round-history";
import type { ApprovalAction, ApprovalThreshold, ChallengeType, Phase } from "@/game/types";

/** Ile trwa krążenie, zanim host ujawni szczęśliwca. Krótko (~2s), bo klip losowania trwa ~6s
 *  i karta wybrańca ma wyrastać już ~4s przed jego końcem (gdy faza wejdzie w „chosen”). */
export const SPIN_MS = 2000;

const QUERY_LIMIT = 100;

export interface RoomDoc {
  $id: string;
  code: string;
  phase: Phase;
  hostClientId: string;
  luckyClientId: string | null;
  spinSeed: number | null;
  spinStartedAt: number | null;
  challengeType: ChallengeType | null;
  challengeText: string | null;
  // Progi zgody (opcjonalne — starsze pokoje mogą ich nie mieć; czytane z domyślną wartością).
  endTurnApproval?: ApprovalThreshold;
  nextTruthApproval?: ApprovalThreshold;
  nextDareApproval?: ApprovalThreshold;
  autoStart?: boolean;
  // Tryb „1 telefon": jedna osoba obsługuje grę (dodaje graczy lokalnie), bez głosowania.
  singleDevice?: boolean;
  // Czas (s) na odpowiedź/wyzwanie; 0 lub brak = licznik wyłączony.
  truthSeconds?: number;
  dareSeconds?: number;
  // Dobór treści: JSON map modeKey -> poziom 0..3 (patrz content-selection.ts).
  contentSelection?: string;
  // Przebieg gry: JSON tablica zakończonych tur (patrz round-history.ts). Opcjonalne (starsze pokoje).
  history?: string;
  pendingAction: ApprovalAction | null;
  createdAt: number;
}

/** Ilu graczy musi się zgodzić dla danego progu (0 = bez głosowania). */
export function neededForThreshold(mode: ApprovalThreshold, total: number): number {
  switch (mode) {
    case "off":
      return 0;
    case "half":
      return Math.max(1, Math.ceil(total / 2));
    case "all":
      return total;
    case "majority":
    default:
      return Math.floor(total / 2) + 1;
  }
}

/** Próg zgody dla akcji (z domyślnymi wartościami dla starszych pokoi). */
export function thresholdForAction(room: RoomDoc, action: ApprovalAction): ApprovalThreshold {
  if (room.singleDevice) return "off"; // 1 telefon = jedna osoba obsługuje, brak głosowania
  if (action === "endTurn") return room.endTurnApproval ?? "off";
  if (action === "nextTruth") return room.nextTruthApproval ?? "off";
  return room.nextDareApproval ?? "off";
}

export interface PlayerDoc {
  $id: string;
  roomCode: string;
  clientId: string;
  name: string;
  avatarId: string;
  colorId: string;
  joinedAt: number;
}

export interface VoteDoc {
  $id: string;
  roomCode: string;
  action: ApprovalAction;
  clientId: string;
  approved: boolean;
}

export interface RoomState {
  room: RoomDoc;
  players: PlayerDoc[];
  votes: VoteDoc[];
}

export interface EnterRoomParams {
  code: string;
  asHost: boolean;
  clientId: string;
  name: string;
  avatarId: string;
  colorId: string;
  /** Dobór treści (JSON) zapisywany na NOWO tworzonym pokoju. Pomijany przy dołączaniu. */
  contentSelection?: string;
  /** Tryb „1 telefon" — ustawiany tylko przy tworzeniu pokoju. */
  singleDevice?: boolean;
}

type RoomPatch = Partial<Omit<RoomDoc, "$id">>;

function statusOf(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    return (error as { code?: number }).code;
  }
  return undefined;
}

function playerId(code: string, clientId: string): string {
  return `${code}_${clientId}`;
}

function voteId(code: string, clientId: string): string {
  return `${code}_${clientId}`;
}

export function resetRoundPatch(): RoomPatch {
  return {
    phase: "lobby",
    luckyClientId: null,
    spinSeed: null,
    spinStartedAt: null,
    challengeType: null,
    challengeText: null,
    pendingAction: null,
  };
}

export async function updateRoom(code: string, patch: RoomPatch): Promise<void> {
  await databases.updateDocument(DB_ID, COL_ROOMS, code, patch);
}

/** Czy pokój o tym kodzie istnieje. 404 -> false; inne błędy (sieć, serwer) rzuca. */
export async function roomExists(code: string): Promise<boolean> {
  try {
    await databases.getDocument(DB_ID, COL_ROOMS, code);
    return true;
  } catch (error) {
    if (statusOf(error) === 404) {
      return false;
    }
    throw error;
  }
}

/** Czy w pokoju jest choć jeden włączony tryb treści (bez niego nie losujemy gracza ani karty). */
export function roomHasContent(room: RoomDoc): boolean {
  return hasEnabledModes(parseSelection(room.contentSelection));
}

/** Wczytuje pełny stan pokoju. Zwraca null, gdy pokój nie istnieje (404). Inne błędy rzuca. */
export async function loadRoomState(code: string): Promise<RoomState | null> {
  let room: RoomDoc;
  try {
    room = (await databases.getDocument(DB_ID, COL_ROOMS, code)) as unknown as RoomDoc;
  } catch (error) {
    if (statusOf(error) === 404) {
      return null;
    }
    throw error;
  }
  const [players, votes] = await Promise.all([
    databases.listDocuments(DB_ID, COL_PLAYERS, [
      Query.equal("roomCode", code),
      Query.limit(QUERY_LIMIT),
    ]),
    databases.listDocuments(DB_ID, COL_VOTES, [
      Query.equal("roomCode", code),
      Query.limit(QUERY_LIMIT),
    ]),
  ]);
  return {
    room,
    players: players.documents as unknown as PlayerDoc[],
    votes: votes.documents as unknown as VoteDoc[],
  };
}

/** Wejście do pokoju: tworzy (gdy asHost i nie istnieje) albo dołącza; upsertuje gracza. */
export async function enterRoom({
  code,
  asHost,
  clientId,
  name,
  avatarId,
  colorId,
  contentSelection,
  singleDevice,
}: EnterRoomParams): Promise<void> {
  // Sprawdzamy ponownie: pokój mógł zniknąć między ekranem startowym a profilem.
  const exists = await roomExists(code);

  if (!exists) {
    if (!asHost) {
      throw new RoomNotFoundError();
    }
    await databases.createDocument(DB_ID, COL_ROOMS, code, {
      code,
      phase: "lobby",
      hostClientId: clientId,
      luckyClientId: null,
      spinSeed: null,
      spinStartedAt: null,
      challengeType: null,
      challengeText: null,
      endTurnApproval: "off",
      nextTruthApproval: "off",
      nextDareApproval: "off",
      autoStart: false,
      singleDevice: singleDevice ?? false,
      truthSeconds: 0,
      dareSeconds: 0,
      contentSelection: contentSelection ?? serializeSelection(DEFAULT_SELECTION),
      pendingAction: null,
      createdAt: Date.now(),
    });
  }

  const id = playerId(code, clientId);
  try {
    await databases.createDocument(DB_ID, COL_PLAYERS, id, {
      roomCode: code,
      clientId,
      name,
      avatarId,
      colorId,
      joinedAt: Date.now(),
    });
  } catch (error) {
    if (statusOf(error) === 409) {
      await databases.updateDocument(DB_ID, COL_PLAYERS, id, { name, avatarId, colorId });
    } else {
      throw error;
    }
  }
}

async function deletePlayerIfRoomEmpty(code: string): Promise<void> {
  const remaining = await databases.listDocuments(DB_ID, COL_PLAYERS, [
    Query.equal("roomCode", code),
    Query.limit(1),
  ]);
  if (remaining.total === 0) {
    await databases.deleteDocument(DB_ID, COL_ROOMS, code).catch(() => {});
  }
}

export async function leaveRoom(code: string, clientId: string): Promise<void> {
  await databases.deleteDocument(DB_ID, COL_PLAYERS, playerId(code, clientId)).catch(() => {});
  await deletePlayerIfRoomEmpty(code);
}

export async function kickPlayer(
  room: RoomDoc,
  requesterClientId: string,
  targetClientId: string
): Promise<void> {
  if (room.hostClientId !== requesterClientId) {
    return; // tylko host wyrzuca
  }
  if (targetClientId === room.hostClientId) {
    return; // host nie wyrzuca samego siebie
  }
  await databases
    .deleteDocument(DB_ID, COL_PLAYERS, playerId(room.code, targetClientId))
    .catch(() => {});
  if (room.luckyClientId === targetClientId) {
    await clearVotes(room.code);
    await updateRoom(room.code, resetRoundPatch());
  }
  await deletePlayerIfRoomEmpty(room.code);
}

export async function clearVotes(code: string): Promise<void> {
  const list = await databases.listDocuments(DB_ID, COL_VOTES, [
    Query.equal("roomCode", code),
    Query.limit(QUERY_LIMIT),
  ]);
  await Promise.all(
    list.documents.map((doc) => databases.deleteDocument(DB_ID, COL_VOTES, doc.$id).catch(() => {}))
  );
}

export async function upsertVote(
  code: string,
  action: ApprovalAction,
  clientId: string,
  approved: boolean
): Promise<void> {
  const id = voteId(code, clientId);
  try {
    await databases.createDocument(DB_ID, COL_VOTES, id, {
      roomCode: code,
      action,
      clientId,
      approved,
    });
  } catch (error) {
    if (statusOf(error) === 409) {
      await databases.updateDocument(DB_ID, COL_VOTES, id, { action, approved });
    } else {
      throw error;
    }
  }
}

function spinPatch(targetClientId: string): RoomPatch {
  return {
    phase: "spinning",
    luckyClientId: targetClientId,
    spinSeed: Math.floor(Math.random() * 1_000_000),
    spinStartedAt: Date.now(),
    challengeType: null,
    challengeText: null,
    pendingAction: null,
  };
}

export async function startSpin(room: RoomDoc, players: PlayerDoc[]): Promise<void> {
  if (room.phase !== "lobby" || players.length < 2 || !roomHasContent(room)) {
    return;
  }
  const target = players[Math.floor(Math.random() * players.length)];
  await updateRoom(room.code, spinPatch(target.clientId));
}

export async function rerollLucky(room: RoomDoc, players: PlayerDoc[]): Promise<void> {
  if (players.length < 2 || !roomHasContent(room)) {
    return;
  }
  await clearVotes(room.code);
  const target = players[Math.floor(Math.random() * players.length)];
  await updateRoom(room.code, spinPatch(target.clientId));
}

/** Host: po SPIN_MS ujawnia szczęśliwca (spinning -> chosen), o ile to wciąż ta sama tura. */
export async function finalizeSpin(code: string, seed: number | null): Promise<void> {
  let fresh: RoomDoc;
  try {
    fresh = (await databases.getDocument(DB_ID, COL_ROOMS, code)) as unknown as RoomDoc;
  } catch {
    return;
  }
  if (fresh.phase === "spinning" && fresh.spinSeed === seed) {
    await updateRoom(code, { phase: "chosen" });
  }
}

export async function pickChallenge(room: RoomDoc, type: ChallengeType): Promise<void> {
  if (room.phase !== "chosen") {
    return;
  }
  const challengeText = pickCardText(room.contentSelection, type);
  if (challengeText === null) {
    return; // gospodarz wyłączył wszystkie tryby — nie ma z czego losować
  }
  await updateRoom(room.code, { challengeType: type, challengeText, phase: "task" });
}

export async function rerollChallenge(room: RoomDoc): Promise<void> {
  if (room.phase !== "task" || !room.challengeType) {
    return;
  }
  const challengeText = pickCardText(room.contentSelection, room.challengeType, room.challengeText);
  if (challengeText === null) {
    return;
  }
  await updateRoom(room.code, { challengeText });
}

function settingRequiresApproval(room: RoomDoc, action: ApprovalAction): boolean {
  return thresholdForAction(room, action) !== "off";
}

/** Wykonuje akcję (koniec tury / następna prawda / następne wyzwanie) i czyści głosy.
 *  Na koniec tury dopisuje wpis do przebiegu gry (kto był szczęśliwcem + co wybrał). */
export async function applyAction(
  room: RoomDoc,
  action: ApprovalAction,
  players: PlayerDoc[]
): Promise<void> {
  await clearVotes(room.code);
  if (action === "endTurn") {
    const patch = resetRoundPatch();
    const lucky = players.find((p) => p.clientId === room.luckyClientId);
    if (lucky && room.challengeType) {
      patch.history = appendHistory(room.history, {
        name: lucky.name,
        avatarId: lucky.avatarId,
        colorId: lucky.colorId,
        type: room.challengeType,
        text: room.challengeText ? cleanCardText(room.challengeText) : "",
        at: Date.now(),
      });
    }
    await updateRoom(room.code, patch);
    return;
  }
  const type: ChallengeType = action === "nextTruth" ? "prawda" : "wyzwanie";
  const challengeText = pickCardText(room.contentSelection, type);
  if (challengeText === null) {
    // Pusty dobór: karta zostaje bez zmian, tylko zamykamy głosowanie.
    await updateRoom(room.code, { pendingAction: null });
    return;
  }
  await updateRoom(room.code, {
    challengeType: type,
    challengeText,
    phase: "task",
    pendingAction: null,
  });
}

/**
 * Inicjator prosi o akcję. Gdy ustawienie nie wymaga zgody — wykonuje od razu.
 * Gdy wymaga — ustawia pendingAction, czyści głosy i sam głosuje „za” (resztę rozstrzyga host).
 */
export async function requestAction(
  room: RoomDoc,
  clientId: string,
  action: ApprovalAction,
  players: PlayerDoc[]
): Promise<void> {
  if (!settingRequiresApproval(room, action)) {
    await applyAction(room, action, players);
    return;
  }
  await clearVotes(room.code);
  await updateRoom(room.code, { pendingAction: action });
  await upsertVote(room.code, action, clientId, true);
}

export async function cancelAction(code: string): Promise<void> {
  await clearVotes(code);
  await updateRoom(code, { pendingAction: null });
}

/**
 * Host rozstrzyga głosowanie: gdy „za” osiągnie większość — wykonuje akcję;
 * gdy większość już niemożliwa — anuluje. Idempotentne dzięki sprawdzeniu pendingAction.
 * Zwraca true, jeśli faktycznie coś zmienił (apply/cancel) — wtedy host przeładowuje stan.
 */
export async function resolveVotes(
  room: RoomDoc,
  players: PlayerDoc[],
  votes: VoteDoc[]
): Promise<boolean> {
  const action = room.pendingAction;
  if (!action) {
    return false;
  }
  const relevant = votes.filter((vote) => vote.action === action);
  const total = players.length;
  const needed = neededForThreshold(thresholdForAction(room, action), total);
  const approved = relevant.filter((vote) => vote.approved).length;
  const rejected = relevant.filter((vote) => !vote.approved).length;

  if (approved >= needed) {
    // Świeży odczyt chroni przed podwójnym wykonaniem przy nakładających się eventach.
    const fresh = (await databases.getDocument(DB_ID, COL_ROOMS, room.code)) as unknown as RoomDoc;
    if (fresh.pendingAction === action) {
      await applyAction(room, action, players);
      return true;
    }
    return false;
  }
  if (total - rejected < needed) {
    await cancelAction(room.code);
    return true;
  }
  return false;
}

export async function updateSettings(
  code: string,
  settings: {
    endTurnApproval: ApprovalThreshold;
    nextTruthApproval: ApprovalThreshold;
    nextDareApproval: ApprovalThreshold;
    autoStart: boolean;
    truthSeconds: number;
    dareSeconds: number;
  }
): Promise<void> {
  await updateRoom(code, settings);
}

/** Zapisuje dobór treści (JSON map modeKey -> poziom) na pokoju. */
export async function updateContentSelection(code: string, selectionJson: string): Promise<void> {
  await updateRoom(code, { contentSelection: selectionJson });
}
