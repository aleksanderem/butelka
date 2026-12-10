import { describe, expect, it } from "vitest";

import {
  cancelAttempt,
  finishAttempt,
  IDLE_ENTER_STATE,
  isCurrentAttempt,
  startAttempt,
  type EnterState,
} from "@/game/enter-attempt";

/** Startuje próbę, która w danym teście na pewno ma się udać. */
function started(state: EnterState): EnterState {
  const next = startAttempt(state);
  if (next === null) throw new Error("próba powinna wystartować");
  return next;
}

describe("próba wejścia do pokoju", () => {
  it("start włącza stan łączenia i czyni próbę aktualną", () => {
    const first = started(IDLE_ENTER_STATE);
    expect(first.entering).toBe(true);
    expect(isCurrentAttempt(first, first.attempt)).toBe(true);
  });

  it("drugie stuknięcie w trakcie łączenia nic nie robi", () => {
    expect(startAttempt(started(IDLE_ENTER_STATE))).toBeNull();
  });

  it("po zakończeniu można zacząć kolejną próbę z nowym numerem", () => {
    const first = started(IDLE_ENTER_STATE);
    const done = finishAttempt(first, first.attempt);
    expect(done.entering).toBe(false);
    expect(started(done).attempt).not.toBe(first.attempt);
  });

  it("wyjście wstecz gasi łączenie i unieważnia próbę", () => {
    const first = started(IDLE_ENTER_STATE);
    const cancelled = cancelAttempt(first);
    expect(cancelled.entering).toBe(false);
    expect(isCurrentAttempt(cancelled, first.attempt)).toBe(false);
  });

  it("koniec starej próby nie gasi nowej", () => {
    const first = started(IDLE_ENTER_STATE);
    const second = started(cancelAttempt(first));
    const afterOldFinally = finishAttempt(second, first.attempt);
    expect(afterOldFinally).toEqual(second);
    expect(isCurrentAttempt(afterOldFinally, second.attempt)).toBe(true);
    expect(isCurrentAttempt(afterOldFinally, first.attempt)).toBe(false);
  });

  it("nie zmienia stanu wejściowego", () => {
    const state = Object.freeze({ ...started(IDLE_ENTER_STATE) });
    expect(() => {
      startAttempt(state);
      cancelAttempt(state);
      finishAttempt(state, state.attempt);
    }).not.toThrow();
  });
});
