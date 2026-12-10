/** Klucz tekstu z ui-strings pokazywany graczowi zamiast surowej treści błędu. */
export type ErrorMessageKey = "useGame.offline" | "useGame.roomNotFound" | "useGame.genericError";

/** Próba dołączenia do pokoju, którego nie ma. */
export class RoomNotFoundError extends Error {
  constructor() {
    super("Room not found");
    this.name = "RoomNotFoundError";
  }
}

const NETWORK_ERROR_PATTERN =
  /fetch failed|network request failed|failed to fetch|unknownhost|unable to resolve host|timeout|timed out|connection (?:refused|reset|abort)|offline/i;

function rawMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : "";
  }
  return "";
}

/** Dobiera czytelny komunikat do błędu. Surowa treść służy tylko do rozpoznania rodzaju błędu. */
export function errorMessageKey(error: unknown): ErrorMessageKey {
  if (error instanceof RoomNotFoundError) return "useGame.roomNotFound";
  if (NETWORK_ERROR_PATTERN.test(rawMessage(error))) return "useGame.offline";
  return "useGame.genericError";
}
