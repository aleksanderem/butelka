import { describe, expect, it } from "vitest";

import { MAX_PLAYER_NAME_LENGTH, pickFreeAvatar, uniquePlayerName } from "@/game/player-names";

describe("uniquePlayerName", () => {
  it("wolne imię zostaje bez zmian (po trim)", () => {
    expect(uniquePlayerName("  Ola ", ["Ala"])).toBe("Ola");
  });

  it("Ola + Ola -> Ola 2", () => {
    expect(uniquePlayerName("Ola", ["Ola"])).toBe("Ola 2");
  });

  it("trzecia Ola -> Ola 3", () => {
    expect(uniquePlayerName("Ola", ["Ola", "Ola 2"])).toBe("Ola 3");
  });

  it("bierze pierwszy wolny numer", () => {
    expect(uniquePlayerName("Ola", ["Ola", "Ola 3"])).toBe("Ola 2");
  });

  it("nie rozróżnia wielkości liter ani spacji na brzegach", () => {
    expect(uniquePlayerName("ola", [" Ola "])).toBe("ola 2");
    expect(uniquePlayerName("OLA", ["Ola", "ola 2"])).toBe("OLA 3");
  });

  it("wynik mieści się w 20 znakach — przycina bazę, nie numer", () => {
    const long = "Aleksandra Kowalska1"; // 20 znaków
    expect(long).toHaveLength(MAX_PLAYER_NAME_LENGTH);
    const result = uniquePlayerName(long, [long]);
    expect(result).toBe("Aleksandra Kowalsk 2");
    expect(result.length).toBeLessThanOrEqual(MAX_PLAYER_NAME_LENGTH);
  });

  it("dwucyfrowy numer też mieści się w limicie", () => {
    const long = "Aleksandra Kowalska1";
    const taken = [long, ...Array.from({ length: 8 }, (_, i) => `Aleksandra Kowalsk ${i + 2}`)];
    const result = uniquePlayerName(long, taken);
    expect(result).toBe("Aleksandra Kowals 10");
    expect(result.length).toBeLessThanOrEqual(MAX_PLAYER_NAME_LENGTH);
  });

  it("domyślne „Gracz N” też dostaje numer, gdy zajęte", () => {
    expect(uniquePlayerName("Gracz 2", ["Gracz 2"])).toBe("Gracz 2 2");
  });
});

// Kopia kolejności z avatars.ts (tamten moduł ładuje animacje, których vitest nie wczyta).
const avatarOrder = [
  "star",
  "heart",
  "planet",
  "money",
  "gear",
  "cloud",
  "wallet",
  "shield",
  "mail",
  "message",
  "phone",
  "search",
  "paper",
  "pencil",
  "folder",
] as const;

describe("pickFreeAvatar", () => {
  it("pusty pokój -> pierwszy avatar", () => {
    expect(pickFreeAvatar([], avatarOrder)).toBe(avatarOrder[0]);
  });

  it("pomija avatary zajęte w pokoju", () => {
    expect(pickFreeAvatar([avatarOrder[0], avatarOrder[1]], avatarOrder)).toBe(avatarOrder[2]);
  });

  it("host z innym avatarem: bot dostaje pierwszy wolny, nie avatar hosta", () => {
    expect(pickFreeAvatar([avatarOrder[0]], avatarOrder)).toBe(avatarOrder[1]);
    expect(pickFreeAvatar([avatarOrder[1]], avatarOrder)).toBe(avatarOrder[0]);
  });

  it("wszystkie zajęte -> dotychczasowe zachowanie order[i % len]", () => {
    const all = [...avatarOrder];
    expect(pickFreeAvatar(all, avatarOrder)).toBe(avatarOrder[all.length % avatarOrder.length]);
    const more = [...avatarOrder, avatarOrder[0], avatarOrder[1]];
    expect(pickFreeAvatar(more, avatarOrder)).toBe(avatarOrder[more.length % avatarOrder.length]);
  });
});
