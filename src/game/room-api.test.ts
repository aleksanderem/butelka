import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Card } from "@/game/content-types";
import {
  applyAction,
  pickChallenge,
  rerollChallenge,
  rerollLucky,
  roomExists,
  startSpin,
  type PlayerDoc,
  type RoomDoc,
} from "@/game/room-api";

const db = vi.hoisted(() => ({
  getDocument: vi.fn(),
  updateDocument: vi.fn(),
  createDocument: vi.fn(),
  deleteDocument: vi.fn(),
  listDocuments: vi.fn(),
}));

vi.mock("@/lib/appwrite", () => ({
  databases: db,
  DB_ID: "db",
  COL_ROOMS: "rooms",
  COL_PLAYERS: "players",
  COL_VOTES: "votes",
}));
vi.mock("@/lib/appwrite-sdk", () => ({ Query: { equal: vi.fn(), limit: vi.fn() } }));
// Offline: brak paczki treści, więc przy włączonym trybie działa fallback do wbudowanych promptów.
vi.mock("@/game/content-client", () => ({ getCachedContent: () => null }));
vi.mock("@/game/language", () => ({ cardText: (card: Card) => card.textPl }));

const EMPTY = JSON.stringify({ levels: {}, disabledCategories: [], filters: {} });
const CLASSIC_MILD = JSON.stringify({
  levels: { classic: 1 },
  disabledCategories: [],
  filters: {},
});

function room(patch: Partial<RoomDoc>): RoomDoc {
  return {
    $id: "123456",
    code: "123456",
    phase: "lobby",
    hostClientId: "host",
    luckyClientId: null,
    spinSeed: null,
    spinStartedAt: null,
    challengeType: null,
    challengeText: null,
    pendingAction: null,
    createdAt: 0,
    contentSelection: CLASSIC_MILD,
    ...patch,
  };
}

function player(clientId: string): PlayerDoc {
  return {
    $id: `123456_${clientId}`,
    roomCode: "123456",
    clientId,
    name: clientId,
    avatarId: "a",
    colorId: "c",
    joinedAt: 0,
  };
}

const PLAYERS = [player("host"), player("guest")];

/** Pola zapisane na pokoju (ostatnie updateDocument na kolekcji pokoi). */
function roomUpdates(): Record<string, unknown>[] {
  return db.updateDocument.mock.calls
    .filter(([, col]) => col === "rooms")
    .map(([, , , patch]) => patch as Record<string, unknown>);
}

beforeEach(() => {
  vi.clearAllMocks();
  db.updateDocument.mockResolvedValue({});
  db.listDocuments.mockResolvedValue({ documents: [], total: 0 });
});

describe("roomExists", () => {
  it("pokój jest -> true", async () => {
    db.getDocument.mockResolvedValue({ $id: "123456" });
    await expect(roomExists("123456")).resolves.toBe(true);
    expect(db.getDocument).toHaveBeenCalledWith("db", "rooms", "123456");
  });

  it("404 -> false", async () => {
    db.getDocument.mockRejectedValue({ code: 404, message: "Document not found" });
    await expect(roomExists("123456")).resolves.toBe(false);
  });

  it("inne błędy rzuca dalej", async () => {
    const offline = new Error("Network request failed");
    db.getDocument.mockRejectedValue(offline);
    await expect(roomExists("123456")).rejects.toBe(offline);
  });

  it("błąd serwera 500 rzuca dalej", async () => {
    db.getDocument.mockRejectedValue({ code: 500, message: "Server error" });
    await expect(roomExists("123456")).rejects.toMatchObject({ code: 500 });
  });
});

describe("blokada losowania przy pustym doborze", () => {
  it("startSpin nie losuje gracza", async () => {
    await startSpin(room({ contentSelection: EMPTY }), PLAYERS);
    expect(roomUpdates()).toEqual([]);
  });

  it("rerollLucky nie losuje gracza", async () => {
    await rerollLucky(room({ phase: "chosen", contentSelection: EMPTY }), PLAYERS);
    expect(roomUpdates()).toEqual([]);
  });

  it("pickChallenge nie losuje karty z wbudowanych promptów", async () => {
    await pickChallenge(room({ phase: "chosen", contentSelection: EMPTY }), "prawda");
    expect(roomUpdates()).toEqual([]);
  });

  it("rerollChallenge nie podmienia karty", async () => {
    await rerollChallenge(
      room({
        phase: "task",
        challengeType: "prawda",
        challengeText: "Stara",
        contentSelection: EMPTY,
      })
    );
    expect(roomUpdates()).toEqual([]);
  });

  it("applyAction(nextTruth) nie losuje karty, tylko zamyka głosowanie", async () => {
    await applyAction(
      room({
        phase: "task",
        challengeType: "wyzwanie",
        challengeText: "Stara",
        pendingAction: "nextTruth",
        contentSelection: EMPTY,
      }),
      "nextTruth",
      PLAYERS
    );
    expect(roomUpdates()).toEqual([{ pendingAction: null }]);
  });

  it("applyAction(endTurn) dalej kończy turę", async () => {
    await applyAction(room({ phase: "task", contentSelection: EMPTY }), "endTurn", PLAYERS);
    expect(roomUpdates()).toHaveLength(1);
    expect(roomUpdates()[0]).toMatchObject({ phase: "lobby" });
  });
});

describe("włączony tryb (offline) działa jak dotąd", () => {
  it("startSpin losuje gracza", async () => {
    await startSpin(room({}), PLAYERS);
    expect(roomUpdates()[0]).toMatchObject({ phase: "spinning" });
  });

  it("pickChallenge losuje kartę z wbudowanych promptów", async () => {
    await pickChallenge(room({ phase: "chosen" }), "prawda");
    expect(roomUpdates()[0]).toMatchObject({ phase: "task", challengeType: "prawda" });
    expect(typeof roomUpdates()[0].challengeText).toBe("string");
  });

  it("applyAction(nextDare) losuje nowe wyzwanie", async () => {
    await applyAction(room({ phase: "task" }), "nextDare", PLAYERS);
    expect(roomUpdates()[0]).toMatchObject({ challengeType: "wyzwanie", pendingAction: null });
  });
});
