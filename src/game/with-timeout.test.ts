import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { errorMessageKey } from "@/game/error-message";
import { withTimeout } from "@/game/with-timeout";

const LIMIT_MS = 12_000;

const never = (): Promise<never> => new Promise<never>(() => {});

/** Zwraca błąd, którym odrzucono obietnicę (podpina obsługę od razu, przed ruszeniem zegara). */
const errorOf = (promise: Promise<unknown>): Promise<unknown> =>
  promise.then(
    () => undefined,
    (error: unknown) => error
  );

describe("withTimeout", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("oddaje wynik, gdy zdąży przed limitem", async () => {
    const slow = new Promise<string>((resolve) => setTimeout(() => resolve("ok"), LIMIT_MS - 1));
    const result = withTimeout(slow, LIMIT_MS);
    await vi.advanceTimersByTimeAsync(LIMIT_MS - 1);
    await expect(result).resolves.toBe("ok");
  });

  it("oddaje oryginalny błąd, gdy zapytanie padnie przed limitem", async () => {
    const original = new Error("boom");
    await expect(withTimeout(Promise.reject(original), LIMIT_MS)).rejects.toBe(original);
  });

  it("odrzuca dopiero po upływie limitu", async () => {
    const onError = vi.fn();
    void withTimeout(never(), LIMIT_MS).catch(onError);

    await vi.advanceTimersByTimeAsync(LIMIT_MS - 1);
    expect(onError).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("błąd limitu zawiera „timed out” i daje komunikat o braku internetu", async () => {
    const caught = errorOf(withTimeout(never(), LIMIT_MS));
    await vi.advanceTimersByTimeAsync(LIMIT_MS);
    const error = await caught;

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("timed out");
    expect(errorMessageKey(error)).toBe("useGame.offline");
  });

  it("sprząta timer po wyniku", async () => {
    const result = withTimeout(Promise.resolve(1), LIMIT_MS);
    expect(vi.getTimerCount()).toBe(1);
    await result;
    expect(vi.getTimerCount()).toBe(0);
  });

  it("sprząta timer po błędzie", async () => {
    await errorOf(withTimeout(Promise.reject(new Error("boom")), LIMIT_MS));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("późniejsze odrzucenie oryginału nie daje nieobsłużonego błędu", async () => {
    const onUnhandled = vi.fn();
    process.on("unhandledRejection", onUnhandled);
    try {
      const late = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("late")), LIMIT_MS + 30_000)
      );
      const caught = errorOf(withTimeout(late, LIMIT_MS));
      await vi.advanceTimersByTimeAsync(LIMIT_MS + 30_000);
      expect(((await caught) as Error).message).toContain("timed out");

      // Node zgłasza nieobsłużone odrzucenia po mikrozadaniach — potrzebny prawdziwy obrót pętli.
      vi.useRealTimers();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(onUnhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });
});
