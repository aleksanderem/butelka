import { describe, expect, it } from "vitest";

import { errorMessageKey, RoomNotFoundError } from "@/game/error-message";

describe("errorMessageKey", () => {
  it.each([
    'fetch failed: java.net.UnknownHostException: Unable to resolve host "api.example.com"',
    "fetch failed",
    "Network request failed",
    "TypeError: Failed to fetch",
    "java.net.UnknownHostException",
    "Unable to resolve host",
    "java.net.SocketTimeoutException: timeout",
    "The request timed out.",
    "Connection refused",
    "Connection reset by peer",
    "Software caused connection abort",
    "The Internet connection appears to be offline.",
  ])("błąd sieci „%s” -> brak internetu", (message) => {
    expect(errorMessageKey(new Error(message))).toBe("useGame.offline");
  });

  it("nie zwraca uwagi na wielkość liter", () => {
    expect(errorMessageKey(new Error("NETWORK REQUEST FAILED"))).toBe("useGame.offline");
    expect(errorMessageKey(new Error("unknownhostexception"))).toBe("useGame.offline");
  });

  it("rozpoznaje błąd sieci rzucony jako tekst lub zwykły obiekt", () => {
    expect(errorMessageKey("fetch failed")).toBe("useGame.offline");
    expect(errorMessageKey({ message: "fetch failed" })).toBe("useGame.offline");
  });

  it("brak pokoju -> osobny komunikat", () => {
    expect(errorMessageKey(new RoomNotFoundError())).toBe("useGame.roomNotFound");
  });

  it("zwykły błąd z podobną treścią nie udaje braku pokoju", () => {
    expect(errorMessageKey(new Error(new RoomNotFoundError().message))).toBe(
      "useGame.genericError"
    );
  });

  it.each([
    new Error("Invalid document structure: missing attribute"),
    new Error(""),
    "cokolwiek",
    { message: 42 },
    { code: 500 },
    null,
    undefined,
    7,
  ])("inny błąd (%o) -> komunikat ogólny", (error) => {
    expect(errorMessageKey(error)).toBe("useGame.genericError");
  });
});

describe("RoomNotFoundError", () => {
  it("jest błędem z własną nazwą", () => {
    const error = new RoomNotFoundError();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("RoomNotFoundError");
  });
});
