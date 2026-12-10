/**
 * Wynik `promise` albo błąd „timed out" po `ms`. Samego zapytania nie przerywa, ale jego późniejszy
 * wynik (także odrzucenie) jest już obsłużony i ignorowany.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Request timed out after ${ms} ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}
