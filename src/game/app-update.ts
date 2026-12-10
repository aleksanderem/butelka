import type { BackState } from "@/game/back-action";

/** Nowa wersja gry gotowa do pokazania (poprawki już podzielone na linie). */
export interface AppUpdate {
  readonly build: number;
  readonly version: string;
  readonly notesPl: readonly string[];
  readonly notesEn: readonly string[];
}

/** Zapis „Później”: który build gracz odłożył i kiedy. */
export interface DismissedUpdate {
  readonly build: number;
  readonly at: number;
}

/** Na jak długo (ms) „Później” ukrywa dany build. */
export const LATER_MS = 24 * 60 * 60 * 1000;
/** Nie częściej niż co tyle (ms) pytamy serwer o nową wersję. */
export const CHECK_INTERVAL_MS = 60 * 60 * 1000;

const MAX_NOTES = 8;

const STORE_URLS: Readonly<Record<string, readonly string[]>> = {
  android: [
    "market://details?id=com.butelka.game",
    "https://play.google.com/store/apps/details?id=com.butelka.game",
  ],
  ios: ["https://apps.apple.com/app/id6780188325"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBuild(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/** Czy od `since` minęło co najmniej `ms`. Cofnięty zegar telefonu liczy się jak „minęło”. */
function hasElapsed(since: number, now: number, ms: number): boolean {
  const elapsed = now - since;
  return elapsed < 0 || elapsed >= ms;
}

/** Linie poprawek; brak pola = pusta lista, zły typ = null. */
function parseNotes(value: unknown): string[] | null {
  if (value === undefined || value === null) return [];
  if (typeof value !== "string") return null;
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, MAX_NOTES);
}

/** Dokument z serwera -> dane do pokazania; null przy złym kształcie albo braku poprawek. */
export function parseUpdate(doc: unknown): AppUpdate | null {
  if (!isRecord(doc) || !isBuild(doc.build) || typeof doc.version !== "string") return null;

  const version = doc.version.trim();
  const notesPl = parseNotes(doc.notesPl);
  const notesEn = parseNotes(doc.notesEn);
  if (version.length === 0 || notesPl === null || notesEn === null) return null;
  if (notesPl.length === 0 && notesEn.length === 0) return null;

  return {
    build: doc.build,
    version,
    notesPl: notesPl.length > 0 ? notesPl : notesEn,
    notesEn: notesEn.length > 0 ? notesEn : notesPl,
  };
}

/** Numer własnego buildu: liczba (Android) albo tekst z cyframi (iOS); inaczej null. */
export function parseBuild(value: unknown): number | null {
  const build = typeof value === "string" ? Number(value) : value;
  return isBuild(build) ? build : null;
}

export function isUpdateAvailable(update: AppUpdate | null, currentBuild: number | null): boolean {
  return update !== null && currentBuild !== null && update.build > currentBuild;
}

/** Czy pokazać ekran: jest nowszy build i gracz nie odłożył go w ciągu ostatniej doby. */
export function shouldPrompt(
  update: AppUpdate | null,
  currentBuild: number | null,
  dismissed: DismissedUpdate | null,
  now: number
): boolean {
  if (!isUpdateAvailable(update, currentBuild)) return false;
  if (dismissed === null || dismissed.build !== update?.build) return true;
  return hasElapsed(dismissed.at, now, LATER_MS);
}

/** Odczyt zapisu „Później” z pamięci telefonu; uszkodzony zapis = null. */
export function parseDismissed(raw: string | null): DismissedUpdate | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || !isBuild(value.build)) return null;
    const { build, at } = value;
    return typeof at === "number" && Number.isFinite(at) && at >= 0 ? { build, at } : null;
  } catch {
    return null;
  }
}

export function shouldCheck(lastCheckAt: number | null, now: number): boolean {
  return lastCheckAt === null || hasElapsed(lastCheckAt, now, CHECK_INTERVAL_MS);
}

/** Ekran aktualizacji tylko na czystym ekranie startowym, nigdy w pokoju ani przy profilu. */
export function canShowUpdateScreen(
  state: Readonly<Pick<BackState, "stage" | "globalSettingsOpen" | "categoriesOpen">>
): boolean {
  return state.stage === "entry" && !state.globalSettingsOpen && !state.categoriesOpen;
}

/** Adresy sklepu w kolejności prób. */
export function storeUrls(platform: string): readonly string[] {
  return STORE_URLS[platform] ?? [];
}

/** Otwiera pierwszy działający adres; false, gdy żaden się nie udał. */
export async function openFirst(
  urls: readonly string[],
  open: (url: string) => Promise<unknown>
): Promise<boolean> {
  for (const url of urls) {
    try {
      await open(url);
      return true;
    } catch {
      // ten adres nie działa (np. telefon bez aplikacji sklepu) — próbujemy następny
    }
  }
  return false;
}
