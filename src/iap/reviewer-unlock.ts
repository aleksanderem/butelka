// Ukryty kod dla recenzenta sklepu: odblokowuje wszystkie płatne kategorie na tym urządzeniu.
// W kodzie jest WYŁĄCZNIE odcisk SHA-256 (hex) kodu po normalizacji trim().toUpperCase().
// SHA-256 liczone w czystym TS (FIPS 180-4) — bez zależności natywnych.

import AsyncStorage from "@react-native-async-storage/async-storage";

export const REVIEWER_CODE_SHA256 =
  "abf41a0c1a2149e0ee522b2f9f21f39ad9c018cc4967c50accbb87b9765bdec7";

export const REVIEWER_UNLOCK_STORAGE_KEY = "butelka.reviewerUnlock.v1";

const K: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const H0: readonly number[] = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];

const rotr = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

/** Tekst -> bajty UTF-8 (TextEncoder bywa niedostępny w starszych silnikach JS). */
function utf8Bytes(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp < 0x800) {
      out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f)
      );
    }
  }
  return out;
}

/** Dopełnienie wiadomości do wielokrotności 64 bajtów (bit 1, zera, długość w bitach big-endian). */
function pad(bytes: readonly number[]): Uint8Array {
  const len = bytes.length;
  const total = Math.ceil((len + 9) / 64) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const bitLen = len * 8;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(total - 4, bitLen >>> 0);
  return buf;
}

function compressBlock(state: readonly number[], view: DataView, offset: number): number[] {
  const w = new Array<number>(64);
  for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
  for (let i = 16; i < 64; i++) {
    const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
    const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
  }
  let [a, b, c, d, e, f, g, h] = state;
  for (let i = 0; i < 64; i++) {
    const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
    const ch = (e & f) ^ (~e & g);
    const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
    const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
    const maj = (a & b) ^ (a & c) ^ (b & c);
    const t2 = (S0 + maj) >>> 0;
    h = g;
    g = f;
    f = e;
    e = (d + t1) >>> 0;
    d = c;
    c = b;
    b = a;
    a = (t1 + t2) >>> 0;
  }
  return [a, b, c, d, e, f, g, h].map((v, i) => (state[i] + v) >>> 0);
}

/** SHA-256 tekstu (kodowanego jako UTF-8), wynik hex małymi literami. */
export function sha256Hex(text: string): string {
  const buf = pad(utf8Bytes(text));
  const view = new DataView(buf.buffer);
  let state: readonly number[] = H0;
  for (let off = 0; off < buf.length; off += 64) {
    state = compressBlock(state, view, off);
  }
  return state.map((v) => v.toString(16).padStart(8, "0")).join("");
}

/** Czy wpisany tekst jest kodem recenzenta (porównanie odcisku po trim+upper). */
export function isReviewerCode(input: string, hash: string = REVIEWER_CODE_SHA256): boolean {
  const normalized = input.trim().toUpperCase();
  if (!normalized) return false;
  return sha256Hex(normalized) === hash;
}

export async function loadReviewerUnlock(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(REVIEWER_UNLOCK_STORAGE_KEY)) === "1";
  } catch {
    return false;
  }
}

export async function saveReviewerUnlock(): Promise<void> {
  await AsyncStorage.setItem(REVIEWER_UNLOCK_STORAGE_KEY, "1");
}

// --- Licznik stuknięć ukrytego wejścia (czysta funkcja, bez mutacji) ---

export const REVIEWER_TAPS_REQUIRED = 7;
export const REVIEWER_TAP_WINDOW_MS = 3000;

export interface TapState {
  readonly count: number;
  readonly firstAt: number;
}

export const INITIAL_TAP_STATE: TapState = Object.freeze({ count: 0, firstAt: 0 });

/** Rejestruje stuknięcie; `triggered` = 7 stuknięć zmieściło się w oknie 3 s. */
export function registerTap(state: TapState, now: number): { state: TapState; triggered: boolean } {
  const fresh = state.count === 0 || now - state.firstAt > REVIEWER_TAP_WINDOW_MS;
  const next: TapState = fresh
    ? { count: 1, firstAt: now }
    : { count: state.count + 1, firstAt: state.firstAt };
  if (next.count >= REVIEWER_TAPS_REQUIRED) {
    return { state: INITIAL_TAP_STATE, triggered: true };
  }
  return { state: next, triggered: false };
}
