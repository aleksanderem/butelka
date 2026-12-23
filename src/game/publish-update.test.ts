import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { parseUpdate } from "@/game/app-update";

import { parseArgs, parseEnv, publish, PublishError, validateUpdate } from "../../scripts/publish-update.mjs";

const KEY = "tajny-klucz-testowy";
const CONFIG = {
  endpoint: "https://appwrite.example/v1",
  project: "projekt",
  apiKey: KEY,
  dbId: "butelka",
};
const COL = "/databases/butelka/collections/app_updates";
const DOC = `${COL}/documents/android`;

const file = (patch: Record<string, unknown> = {}): Record<string, unknown> => ({
  platform: "android",
  build: 5,
  version: "1.1.0",
  notesPl: ["Pierwsza", "Druga"],
  notesEn: ["First", "Second"],
  ...patch,
});

interface Call {
  method: string;
  path: string;
  hasKey: boolean;
  body: Record<string, unknown> | null;
}

interface State {
  collection: Record<string, unknown> | null;
  attributes: Record<string, unknown>[];
  document: Record<string, unknown> | null;
}

const EMPTY: State = { collection: null, attributes: [], document: null };

/** Udawany serwer: odpowiada jak Appwrite i zapisuje każde zapytanie. */
function fakeServer(initial: State = EMPTY, failing: Record<string, number> = {}) {
  let state = initial;
  const calls: Call[] = [];
  const reply = (status: number, json: unknown) => new Response(JSON.stringify(json), { status });

  const fetchImpl = async (url: string, init: RequestInit): Promise<Response> => {
    const path = url.replace(CONFIG.endpoint, "");
    const method = init.method ?? "GET";
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null;
    const hasKey = new Headers(init.headers).has("x-appwrite-key");
    calls.push({ method, path, hasKey, body });

    const failStatus = failing[`${method} ${path}`];
    // Prawdziwy Appwrite potrafi oddać nagłówki z kluczem w treści błędu.
    if (failStatus) return reply(failStatus, { message: `x-appwrite-key: ${KEY}` });

    if (path === COL && method === "GET") {
      return state.collection ? reply(200, state.collection) : reply(404, {});
    }
    if (path === COL && method === "PUT") {
      state = { ...state, collection: { ...state.collection, ...body } };
      return reply(200, state.collection);
    }
    if (path === "/databases/butelka/collections" && method === "POST") {
      state = { ...state, collection: { ...body, $permissions: body?.permissions } };
      return reply(201, state.collection);
    }
    if (path === `${COL}/attributes`) return reply(200, { attributes: state.attributes });
    if (path.startsWith(`${COL}/attributes/`) && method === "POST") {
      const type = path.split("/").pop();
      state = { ...state, attributes: [...state.attributes, { ...body, type, status: "available" }] };
      return reply(202, {});
    }
    if (path === DOC && method === "GET") {
      return state.document ? reply(200, state.document) : reply(404, {});
    }
    if ((path === `${COL}/documents` && method === "POST") || (path === DOC && method === "PATCH")) {
      state = { ...state, document: { ...state.document, ...(body?.data as object) } };
      return reply(200, state.document);
    }
    return reply(500, {});
  };

  return { calls, fetchImpl, state: () => state };
}

/** Publikuje i zbiera wszystko, co zobaczyłby człowiek: wypisane linie oraz błąd. */
async function run(server: ReturnType<typeof fakeServer>, input = file()) {
  const lines: string[] = [];
  let error: unknown = null;
  try {
    await publish(validateUpdate(input), CONFIG, {
      fetchImpl: server.fetchImpl,
      sleep: async () => undefined,
      log: (line: string) => lines.push(line),
    });
  } catch (caught) {
    error = caught;
  }
  const message = error instanceof Error ? error.message : "";
  return { error, output: [...lines, message].join("\n") };
}

describe("validateUpdate", () => {
  it("poprawny plik przechodzi, a teksty są przycięte", () => {
    expect(validateUpdate(file({ version: " 1.1.0 ", notesPl: [" Raz "] }))).toEqual(
      file({ notesPl: ["Raz"] })
    );
  });

  it("puste EN jest dozwolone (gra pokaże PL)", () => {
    expect(validateUpdate(file({ notesEn: [] })).notesEn).toEqual([]);
  });

  it.each([
    ["nie obiekt", null],
    ["tablica", []],
    ["nieznana platforma", file({ platform: "web" })],
    ["build tekstem", file({ build: "5" })],
    ["build zero", file({ build: 0 })],
    ["build ułamkowy", file({ build: 1.5 })],
    ["pusta wersja", file({ version: " " })],
    ["za długa wersja", file({ version: "1".repeat(33) })],
    ["brak PL", file({ notesPl: [] })],
    ["PL tekstem", file({ notesPl: "Raz" })],
    ["brak pola EN", file({ notesEn: undefined })],
    ["pusta poprawka", file({ notesPl: ["Raz", " "] })],
    ["poprawka z nowym wierszem", file({ notesEn: ["a\nb"] })],
    ["za dużo poprawek", file({ notesPl: Array.from({ length: 9 }, () => "x") })],
    ["za długa poprawka", file({ notesPl: ["x".repeat(201)] })],
    ["nieznane pole", file({ noteEn: [] })],
  ])("odrzuca: %s", (_name, value) => {
    expect(() => validateUpdate(value)).toThrow(PublishError);
  });
});

describe("parseArgs", () => {
  it("czyta plik i --dry-run w dowolnej kolejności", () => {
    expect(parseArgs(["a.json"])).toEqual({ file: "a.json", dryRun: false });
    expect(parseArgs(["--dry-run", "a.json"])).toEqual({ file: "a.json", dryRun: true });
  });

  it.each([[[]], [["a.json", "b.json"]], [["a.json", "--dryrun"]]])("odrzuca %o", (args) => {
    expect(() => parseArgs(args)).toThrow(PublishError);
  });
});

describe("parseEnv", () => {
  it("czyta wartości, pomija komentarze i puste linie", () => {
    expect(
      parseEnv(
        "# opis\n\nEXPO_PUBLIC_APPWRITE_ENDPOINT=https://a/v1\nEXPO_PUBLIC_APPWRITE_PROJECT_ID = p\nAPPWRITE_API_KEY=k=1\n"
      )
    ).toEqual({ endpoint: "https://a/v1", project: "p", apiKey: "k=1", dbId: "butelka" });
  });

  it("brak klucza -> błąd bez wartości", () => {
    expect(() => parseEnv("EXPO_PUBLIC_APPWRITE_ENDPOINT=https://a/v1")).toThrow(PublishError);
  });
});

describe("publish", () => {
  it("zakłada kolekcję tylko do odczytu, atrybuty i dokument", async () => {
    const server = fakeServer();
    expect((await run(server)).error).toBeNull();
    expect(server.state().collection).toMatchObject({
      collectionId: "app_updates",
      permissions: ['read("any")'],
      documentSecurity: false,
    });
    expect(server.state().attributes.map((a) => [a.key, a.type, a.size])).toEqual([
      ["build", "integer", undefined],
      ["version", "string", 32],
      ["notesPl", "string", 2000],
      ["notesEn", "string", 2000],
    ]);
    expect(server.state().document).toEqual({
      build: 5,
      version: "1.1.0",
      notesPl: "Pierwsza\nDruga",
      notesEn: "First\nSecond",
    });
  });

  it("drugi raz niczego nie zakłada, tylko aktualizuje dokument", async () => {
    const first = fakeServer();
    await run(first);
    const second = fakeServer(first.state());
    expect((await run(second, file({ build: 6 }))).error).toBeNull();
    const writes = second.calls.filter((c) => c.method !== "GET");
    expect(writes.map((c) => [c.method, c.path])).toEqual([["PATCH", DOC]]);
    expect(second.state().document?.build).toBe(6);
  });

  it("naprawia zbyt szerokie uprawnienia istniejącej kolekcji", async () => {
    const server = fakeServer({
      ...EMPTY,
      collection: {
        $permissions: ['read("any")', 'update("any")'],
        documentSecurity: true,
        enabled: true,
      },
    });
    expect((await run(server)).error).toBeNull();
    expect(server.calls.find((c) => c.method === "PUT")?.body).toMatchObject({
      permissions: ['read("any")'],
      documentSecurity: false,
    });
  });

  it("dotyka wyłącznie kolekcji app_updates", async () => {
    const server = fakeServer();
    await run(server);
    for (const call of server.calls) {
      const createsCollection =
        call.method === "POST" && call.path === "/databases/butelka/collections";
      expect(createsCollection || call.path === COL || call.path.startsWith(`${COL}/`)).toBe(true);
    }
  });

  it("ostatni odczyt jest bez klucza, wcześniejsze z kluczem", async () => {
    const server = fakeServer();
    await run(server);
    expect(server.calls.at(-1)).toMatchObject({ method: "GET", path: DOC, hasKey: false });
    expect(server.calls.slice(0, -1).every((c) => c.hasKey)).toBe(true);
  });

  it("inny dokument po odczycie -> błąd", async () => {
    const server = fakeServer();
    const fetchImpl = async (url: string, init: RequestInit) => {
      const res = await server.fetchImpl(url, init);
      const isPublicRead = !new Headers(init.headers).has("x-appwrite-key");
      return isPublicRead ? new Response(JSON.stringify({ build: 4 }), { status: 200 }) : res;
    };
    const result = await run({ ...server, fetchImpl });
    expect(result.error).toBeInstanceOf(PublishError);
  });

  it("czeka, aż atrybuty będą gotowe", async () => {
    const server = fakeServer();
    let reads = 0;
    const fetchImpl = async (url: string, init: RequestInit) => {
      const res = await server.fetchImpl(url, init);
      if (init.method !== "GET" || !url.endsWith("/attributes")) return res;
      reads += 1;
      // Pierwszy odczyt to lista, drugi trafia jeszcze na niegotowe atrybuty.
      if (reads !== 2) return res;
      const { attributes } = (await res.json()) as { attributes: object[] };
      const processing = attributes.map((a) => ({ ...a, status: "processing" }));
      return new Response(JSON.stringify({ attributes: processing }), { status: 200 });
    };
    expect((await run({ ...server, fetchImpl })).error).toBeNull();
    expect(reads).toBe(3);
  });

  it.each(["failed", "stuck"])("atrybut w stanie „%s” -> błąd zamiast czekania", async (status) => {
    const first = fakeServer();
    await run(first);
    const attributes = first.state().attributes.map((a) => ({ ...a, status }));
    const server = fakeServer({ ...first.state(), attributes });
    expect((await run(server)).error).toBeInstanceOf(PublishError);
    expect(server.calls.every((c) => c.method === "GET")).toBe(true);
  });

  it("istniejący atrybut złego typu -> błąd, bez zapisu dokumentu", async () => {
    const first = fakeServer();
    await run(first);
    const attributes = first
      .state()
      .attributes.map((a) => (a.key === "build" ? { ...a, type: "string" } : a));
    const server = fakeServer({ ...first.state(), attributes });
    expect((await run(server)).error).toBeInstanceOf(PublishError);
    expect(server.calls.every((c) => c.method === "GET")).toBe(true);
  });

  it.each([
    `GET ${COL}`,
    "POST /databases/butelka/collections",
    `POST ${COL}/attributes/string`,
    `GET ${DOC}`,
    `POST ${COL}/documents`,
  ])("błąd serwera (%s) nie ujawnia klucza ani treści odpowiedzi", async (request) => {
    const result = await run(fakeServer(EMPTY, { [request]: 500 }));
    expect(result.error).toBeInstanceOf(PublishError);
    expect(result.output).not.toContain(KEY);
    expect(result.output).not.toContain("x-appwrite-key");
  });

  it("błąd sieci i nieczytelna odpowiedź nie ujawniają klucza", async () => {
    const broken = [
      async () => {
        throw new TypeError(`Headers.append: "${KEY}" is an invalid header value.`);
      },
      async () => new Response(`<html>${KEY}</html>`, { status: 200 }),
    ];
    for (const fetchImpl of broken) {
      const result = await run({ ...fakeServer(), fetchImpl });
      expect(result.error).toBeInstanceOf(PublishError);
      expect(result.output).not.toContain(KEY);
    }
  });
});

describe.each([5, 6, 7, 8])("store/updates/android-%i.json", (build) => {
  const path = fileURLToPath(new URL(`../../store/updates/android-${build}.json`, import.meta.url));

  it("przechodzi sprawdzenie skryptu i daje w grze wszystkie poprawki w obu językach", () => {
    const data = validateUpdate(JSON.parse(readFileSync(path, "utf8")));
    expect(data).toMatchObject({ platform: "android", build, version: "1.1.0" });
    const parsed = parseUpdate({
      ...data,
      notesPl: data.notesPl.join("\n"),
      notesEn: data.notesEn.join("\n"),
    });
    expect(parsed?.notesPl).toHaveLength(data.notesPl.length);
    expect(parsed?.notesEn).toHaveLength(data.notesEn.length);
    expect(data.notesPl.length).toBe(data.notesEn.length);
  });
});
