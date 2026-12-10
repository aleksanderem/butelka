/** Stan wchodzenia do pokoju: numer próby rośnie przy starcie i przy rezygnacji gracza. */
export interface EnterState {
  readonly attempt: number;
  readonly entering: boolean;
}

export const IDLE_ENTER_STATE: EnterState = { attempt: 0, entering: false };

/** Zaczyna nową próbę; null, gdy poprzednia jeszcze trwa (drugie stuknięcie nic nie robi). */
export function startAttempt(state: EnterState): EnterState | null {
  return state.entering ? null : { attempt: state.attempt + 1, entering: true };
}

/** Gracz zrezygnował: trwająca próba przestaje być aktualna. */
export function cancelAttempt(state: EnterState): EnterState {
  return { attempt: state.attempt + 1, entering: false };
}

/** Koniec próby; spóźniony koniec starej próby nie zmienia stanu nowej. */
export function finishAttempt(state: EnterState, attempt: number): EnterState {
  return isCurrentAttempt(state, attempt) ? { ...state, entering: false } : state;
}

export function isCurrentAttempt(state: EnterState, attempt: number): boolean {
  return state.attempt === attempt;
}
