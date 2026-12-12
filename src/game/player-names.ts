// Unikalne imiona i avatary graczy w pokoju (np. „Jeden telefon”: kilka osób na jednym urządzeniu).
// Czyste funkcje — bez zależności od Reacta i backendu.

/** Limit długości imienia (taki sam jak maxLength pól imienia). */
export const MAX_PLAYER_NAME_LENGTH = 20;

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Zwraca imię po trim; gdy zajęte (bez rozróżniania wielkości liter), dokleja pierwszy wolny
 * numer: „Ola 2”, „Ola 3”… Wynik mieści się w limicie — przycinana jest baza, nie numer.
 */
export function uniquePlayerName(name: string, takenNames: readonly string[]): string {
  const base = name.trim();
  const taken = new Set(takenNames.map(normalize));
  if (!taken.has(normalize(base))) {
    return base.slice(0, MAX_PLAYER_NAME_LENGTH);
  }
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const candidate = `${base.slice(0, MAX_PLAYER_NAME_LENGTH - suffix.length).trimEnd()}${suffix}`;
    if (!taken.has(normalize(candidate))) {
      return candidate;
    }
  }
}

/**
 * Pierwszy avatar z `order`, którego nikt w pokoju nie ma. Gdy wszystkie zajęte —
 * dotychczasowe zachowanie: order[liczba graczy % długość listy].
 */
export function pickFreeAvatar<T extends string>(
  usedAvatarIds: readonly string[],
  order: readonly T[]
): T {
  const used = new Set(usedAvatarIds);
  const free = order.find((id) => !used.has(id));
  return free ?? order[usedAvatarIds.length % order.length];
}
