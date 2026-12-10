import { afterEach, describe, expect, it, vi } from "vitest";

import { checkJoinCode } from "@/game/join-check";

const TIMEOUT_MS = 12000;

afterEach(() => {
  vi.useRealTimers();
});

describe("checkJoinCode", () => {
  it("pokój istnieje -> można przejść do profilu", async () => {
    const exists = vi.fn().mockResolvedValue(true);
    await expect(checkJoinCode("123456", exists, TIMEOUT_MS)).resolves.toEqual({ ok: true });
    expect(exists).toHaveBeenCalledWith("123456");
  });

  it("brak pokoju -> komunikat „Pokój o tym kodzie nie istnieje”", async () => {
    const exists = vi.fn().mockResolvedValue(false);
    await expect(checkJoinCode("123456", exists, TIMEOUT_MS)).resolves.toEqual({
      ok: false,
      messageKey: "useGame.roomNotFound",
    });
  });

  it("błąd sieci -> komunikat o braku internetu", async () => {
    const exists = vi.fn().mockRejectedValue(new Error("Network request failed"));
    await expect(checkJoinCode("123456", exists, TIMEOUT_MS)).resolves.toEqual({
      ok: false,
      messageKey: "useGame.offline",
    });
  });

  it("inny błąd -> ogólny komunikat", async () => {
    const exists = vi.fn().mockRejectedValue({ code: 500, message: "Server error" });
    await expect(checkJoinCode("123456", exists, TIMEOUT_MS)).resolves.toEqual({
      ok: false,
      messageKey: "useGame.genericError",
    });
  });

  it("brak odpowiedzi w limicie czasu -> komunikat o braku internetu", async () => {
    vi.useFakeTimers();
    const exists = vi.fn(() => new Promise<boolean>(() => {}));
    const result = checkJoinCode("123456", exists, TIMEOUT_MS);
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS);
    await expect(result).resolves.toEqual({ ok: false, messageKey: "useGame.offline" });
  });
});
