import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  INITIAL_TAP_STATE,
  REVIEWER_UNLOCK_STORAGE_KEY,
  isReviewerCode,
  loadReviewerUnlock,
  registerTap,
  saveReviewerUnlock,
  sha256Hex,
} from "@/iap/reviewer-unlock";

// vi.mock jest wynoszone nad importy przez vitest — kolejność w pliku nie ma znaczenia.

const store = new Map<string, string>();

vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(async (k: string) => store.get(k) ?? null),
    setItem: vi.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
  },
}));

describe("sha256Hex — wektory NIST", () => {
  it("pusty tekst", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });

  it('"abc"', () => {
    expect(sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });

  it("448-bitowy tekst (dwa bloki)", () => {
    expect(sha256Hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq")).toBe(
      "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1"
    );
  });

  it("896-bitowy tekst", () => {
    expect(
      sha256Hex(
        "abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu"
      )
    ).toBe("cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1");
  });

  it("milion znaków 'a'", () => {
    expect(sha256Hex("a".repeat(1_000_000))).toBe(
      "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0"
    );
  });

  it("UTF-8 (polskie znaki, emoji) zgodne z node:crypto", () => {
    for (const s of ["zażółć gęślą jaźń", "ŻÓŁW 🐢", "日本語", "€"]) {
      expect(sha256Hex(s)).toBe(createHash("sha256").update(s, "utf8").digest("hex"));
    }
  });

  it("dowolne długości 0..200 zgodne z node:crypto (granice bloków)", () => {
    for (let n = 0; n <= 200; n++) {
      const s = "x".repeat(n);
      expect(sha256Hex(s)).toBe(createHash("sha256").update(s, "utf8").digest("hex"));
    }
  });
});

describe("isReviewerCode", () => {
  const SAMPLE = "PROBA-TESTOWA-42";
  const sampleHash = (): string => sha256Hex(SAMPLE);

  it("pusty i białe znaki => false", () => {
    expect(isReviewerCode("")).toBe(false);
    expect(isReviewerCode("   ")).toBe(false);
  });

  it("zły kod => false", () => {
    expect(isReviewerCode("XXXX-0000-0000")).toBe(false);
    expect(isReviewerCode(SAMPLE)).toBe(false);
  });

  it("wstrzyknięty odcisk: zgodny tekst => true, po normalizacji trim+upper", () => {
    expect(isReviewerCode(SAMPLE, sampleHash())).toBe(true);
    expect(isReviewerCode("  proba-testowa-42 \n", sampleHash())).toBe(true);
    expect(isReviewerCode("PROBA-TESTOWA-43", sampleHash())).toBe(false);
  });
});

describe("utrwalenie flagi", () => {
  beforeEach(() => store.clear());

  it("domyślnie false", async () => {
    expect(await loadReviewerUnlock()).toBe(false);
  });

  it("save -> load zwraca true", async () => {
    await saveReviewerUnlock();
    expect(store.get(REVIEWER_UNLOCK_STORAGE_KEY)).toBe("1");
    expect(await loadReviewerUnlock()).toBe(true);
  });

  it("inna wartość w storage => false", async () => {
    store.set(REVIEWER_UNLOCK_STORAGE_KEY, "0");
    expect(await loadReviewerUnlock()).toBe(false);
  });
});

describe("registerTap (7 stuknięć w ~3 s)", () => {
  const tapAt = (times: readonly number[]) => {
    let state = INITIAL_TAP_STATE;
    const fired: boolean[] = [];
    for (const t of times) {
      const r = registerTap(state, t);
      state = r.state;
      fired.push(r.triggered);
    }
    return { state, fired };
  };

  it("7 stuknięć w 3 s => wyzwala dokładnie na 7.", () => {
    const { fired } = tapAt([0, 300, 600, 900, 1200, 1500, 1800]);
    expect(fired).toEqual([false, false, false, false, false, false, true]);
  });

  it("6 stuknięć => nie wyzwala", () => {
    expect(tapAt([0, 100, 200, 300, 400, 500]).fired.some(Boolean)).toBe(false);
  });

  it("za wolno (okno > 3 s) => nie wyzwala", () => {
    expect(tapAt([0, 600, 1200, 1800, 2400, 3000, 3600]).fired.some(Boolean)).toBe(false);
  });

  it("po wyzwoleniu licznik startuje od zera", () => {
    const { state } = tapAt([0, 1, 2, 3, 4, 5, 6]);
    expect(state).toEqual(INITIAL_TAP_STATE);
  });

  it("nie mutuje poprzedniego stanu", () => {
    const s = Object.freeze({ ...INITIAL_TAP_STATE });
    expect(() => registerTap(s, 10)).not.toThrow();
  });
});
