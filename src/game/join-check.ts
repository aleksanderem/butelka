// Sprawdzenie kodu pokoju na ekranie startowym, ZANIM gracz przejdzie do tworzenia postaci.
// Czysta funkcja: zapytanie o pokój wstrzykiwane (w aplikacji roomApi.roomExists).

import { errorMessageKey, type ErrorMessageKey } from "@/game/error-message";
import { withTimeout } from "@/game/with-timeout";

export type JoinCheckResult = { ok: true } | { ok: false; messageKey: ErrorMessageKey };

/** Czy można dołączyć do pokoju o tym kodzie. Brak pokoju, błąd sieci i limit czasu -> komunikat. */
export async function checkJoinCode(
  code: string,
  roomExists: (code: string) => Promise<boolean>,
  timeoutMs: number
): Promise<JoinCheckResult> {
  try {
    const exists = await withTimeout(roomExists(code), timeoutMs);
    return exists ? { ok: true } : { ok: false, messageKey: "useGame.roomNotFound" };
  } catch (error) {
    return { ok: false, messageKey: errorMessageKey(error) };
  }
}
