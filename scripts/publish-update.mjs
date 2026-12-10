// Publikuje informację o nowej wersji gry (ekran „Jest nowa wersja”) w Appwrite.
//
// Użycie:  node scripts/publish-update.mjs store/updates/android-5.json [--dry-run]
// Konfiguracja z .env.local (jak scripts/appwrite-setup.mjs). Dotyka tylko kolekcji app_updates.
//
// UWAGA: błędy nie zawierają treści odpowiedzi ani komunikatów biblioteki sieciowej. Appwrite 1.7.4
// powtarza nagłówki w treści błędu, a fetch cytuje błędny nagłówek — w obu jest klucz API.

import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const COLLECTION = "app_updates";
const PERMISSIONS = ['read("any")'];
const FIELDS = ["platform", "build", "version", "notesPl", "notesEn"];
const PLATFORMS = ["android", "ios"];

const MAX_VERSION = 32;
const MAX_NOTES = 8;
const MAX_NOTE = 200;
const MAX_NOTES_TEXT = 2000;

const REQUEST_TIMEOUT_MS = 15000;
const ATTRIBUTE_POLLS = 30;
const ATTRIBUTE_POLL_MS = 800;

const ATTRIBUTES = [
  { type: "integer", key: "build", required: true },
  { type: "string", key: "version", size: MAX_VERSION, required: true },
  { type: "string", key: "notesPl", size: MAX_NOTES_TEXT, required: true },
  { type: "string", key: "notesEn", size: MAX_NOTES_TEXT, required: false },
];

/** Błąd z treścią bezpieczną do wypisania (bez klucza i bez odpowiedzi serwera). */
export class PublishError extends Error {
  /** @param {string} message @param {number | null} status */
  constructor(message, status = null) {
    super(message);
    this.name = "PublishError";
    this.status = status;
  }
}

function fail(message) {
  throw new PublishError(message);
}

function validateNotes(value, field) {
  if (!Array.isArray(value)) fail(`${field}: oczekiwana lista tekstów`);
  if (value.length > MAX_NOTES) fail(`${field}: najwyżej ${MAX_NOTES} poprawek`);
  const notes = value.map((note, i) => {
    const label = `${field}[${i}]`;
    if (typeof note !== "string" || note.trim() === "") fail(`${label}: pusty tekst`);
    const text = note.trim();
    if (/[\r\n]/.test(text)) fail(`${label}: jedna poprawka to jeden wiersz`);
    if (text.length > MAX_NOTE) fail(`${label}: najwyżej ${MAX_NOTE} znaków`);
    return text;
  });
  if (notes.join("\n").length > MAX_NOTES_TEXT) fail(`${field}: razem ponad ${MAX_NOTES_TEXT} znaków`);
  return notes;
}

/**
 * Sprawdza plik przed wysłaniem czegokolwiek.
 * @param {unknown} input
 * @returns {{platform: string, build: number, version: string, notesPl: string[], notesEn: string[]}}
 */
export function validateUpdate(input) {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new PublishError("Plik: oczekiwany obiekt JSON");
  }
  const data = /** @type {Record<string, unknown>} */ (input);
  const unknownField = Object.keys(data).find((key) => !FIELDS.includes(key));
  if (unknownField !== undefined) fail("Plik: nieznane pole (dozwolone: " + FIELDS.join(", ") + ")");

  const { platform, build } = data;
  if (typeof platform !== "string" || !PLATFORMS.includes(platform)) {
    throw new PublishError("platform: android albo ios");
  }
  if (typeof build !== "number" || !Number.isSafeInteger(build) || build <= 0) {
    throw new PublishError("build: dodatnia liczba całkowita");
  }
  const version = typeof data.version === "string" ? data.version.trim() : "";
  if (version === "" || version.length > MAX_VERSION) fail(`version: od 1 do ${MAX_VERSION} znaków`);

  const notesPl = validateNotes(data.notesPl, "notesPl");
  if (notesPl.length === 0) fail("notesPl: potrzebna co najmniej jedna poprawka");
  return { platform, build, version, notesPl, notesEn: validateNotes(data.notesEn, "notesEn") };
}

/**
 * @param {string[]} args
 * @returns {{file: string, dryRun: boolean}}
 */
export function parseArgs(args) {
  const files = args.filter((arg) => !arg.startsWith("-"));
  const flags = args.filter((arg) => arg.startsWith("-"));
  // Literówka w --dry-run nie może zamienić próby w prawdziwą publikację.
  if (files.length !== 1 || flags.some((flag) => flag !== "--dry-run")) {
    fail("Użycie: node scripts/publish-update.mjs <plik.json> [--dry-run]");
  }
  return { file: files[0], dryRun: flags.length > 0 };
}

/** @param {string} raw treść .env.local */
export function parseEnv(raw) {
  const env = Object.fromEntries(
    raw
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const eq = line.indexOf("=");
        return [line.slice(0, eq).trim(), line.slice(eq + 1).trim()];
      })
  );
  const config = {
    endpoint: env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
    project: env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
    apiKey: env.APPWRITE_API_KEY,
    dbId: env.EXPO_PUBLIC_APPWRITE_DB_ID || "butelka",
  };
  if (!config.endpoint || !config.project || !config.apiKey) {
    fail(
      "Brak EXPO_PUBLIC_APPWRITE_ENDPOINT / EXPO_PUBLIC_APPWRITE_PROJECT_ID / APPWRITE_API_KEY w .env.local"
    );
  }
  return config;
}

function createApi(config, fetchImpl) {
  return async function api(method, path, { body, withKey = true } = {}) {
    const label = `${method} ${path}`;
    let res;
    try {
      res = await fetchImpl(`${config.endpoint}${path}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-Appwrite-Project": config.project,
          ...(withKey ? { "X-Appwrite-Key": config.apiKey } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        redirect: "error", // przekierowanie mogłoby wysłać klucz na inny adres
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new PublishError(`${label} -> brak połączenia`);
    }
    if (!res.ok) throw new PublishError(`${label} -> ${res.status}`, res.status);
    try {
      return await res.json();
    } catch {
      throw new PublishError(`${label} -> nieczytelna odpowiedź`);
    }
  };
}

/** GET, w którym brak zasobu to null, a nie błąd. */
async function getOrNull(api, path) {
  try {
    return await api("GET", path);
  } catch (error) {
    if (error instanceof PublishError && error.status === 404) return null;
    throw error;
  }
}

async function ensureCollection(api, dbPath, log) {
  const settings = {
    name: "App updates",
    permissions: PERMISSIONS,
    documentSecurity: false,
    enabled: true,
  };
  const current = await getOrNull(api, `${dbPath}/${COLLECTION}`);
  if (current === null) {
    await api("POST", dbPath, { body: { collectionId: COLLECTION, ...settings } });
    log(`Kolekcja ${COLLECTION}: utworzona`);
    return;
  }
  const permissions = current.$permissions ?? [];
  const isReadOnly = permissions.length === 1 && permissions[0] === PERMISSIONS[0];
  if (isReadOnly && current.documentSecurity === false && current.enabled !== false) {
    log(`Kolekcja ${COLLECTION}: istnieje`);
    return;
  }
  await api("PUT", `${dbPath}/${COLLECTION}`, { body: settings });
  log(`Kolekcja ${COLLECTION}: poprawione uprawnienia`);
}

async function listAttributes(api, colPath) {
  const list = await api("GET", `${colPath}/attributes`);
  return new Map((list.attributes ?? []).map((attribute) => [attribute.key, attribute]));
}

function matchesSpec(attribute, spec) {
  const sizeOk = spec.size === undefined || attribute.size >= spec.size;
  return attribute.type === spec.type && attribute.array !== true && sizeOk;
}

async function ensureAttributes(api, colPath, log) {
  const existing = await listAttributes(api, colPath);
  const wrong = ATTRIBUTES.find(
    (spec) => existing.has(spec.key) && !matchesSpec(existing.get(spec.key), spec)
  );
  if (wrong) fail(`Atrybut ${wrong.key} ma inny typ lub rozmiar — popraw go w konsoli Appwrite`);

  for (const { type, ...body } of ATTRIBUTES.filter((spec) => !existing.has(spec.key))) {
    await api("POST", `${colPath}/attributes/${type}`, { body });
    log(`Atrybut ${body.key}: utworzony`);
  }
}

async function waitForAttributes(api, colPath, sleep) {
  for (let attempt = 0; attempt < ATTRIBUTE_POLLS; attempt++) {
    const current = await listAttributes(api, colPath);
    const statuses = ATTRIBUTES.map(({ key }) => current.get(key)?.status);
    if (statuses.every((status) => status === "available")) return;
    if (statuses.some((status) => status === "failed" || status === "stuck")) {
      fail("Serwer nie utworzył atrybutów — sprawdź kolekcję w konsoli Appwrite");
    }
    await sleep(ATTRIBUTE_POLL_MS);
  }
  fail("Atrybuty nie są gotowe na czas — uruchom skrypt ponownie");
}

async function saveDocument(api, colPath, id, data, log) {
  const docPath = `${colPath}/documents/${id}`;
  if ((await getOrNull(api, docPath)) === null) {
    await api("POST", `${colPath}/documents`, { body: { documentId: id, data } });
    log(`Dokument ${id}: utworzony`);
  } else {
    await api("PATCH", docPath, { body: { data } });
    log(`Dokument ${id}: zaktualizowany`);
  }
}

/**
 * @param {ReturnType<typeof validateUpdate>} update
 * @param {ReturnType<typeof parseEnv>} config
 * @param {{
 *   fetchImpl: (url: string, init: RequestInit) => Promise<Response>,
 *   sleep: (ms: number) => Promise<unknown>,
 *   log: (line: string) => void,
 * }} deps
 */
export async function publish(update, config, { fetchImpl, sleep, log }) {
  const api = createApi(config, fetchImpl);
  const dbPath = `/databases/${config.dbId}/collections`;
  const colPath = `${dbPath}/${COLLECTION}`;
  const data = {
    build: update.build,
    version: update.version,
    notesPl: update.notesPl.join("\n"),
    notesEn: update.notesEn.join("\n"),
  };

  await ensureCollection(api, dbPath, log);
  await ensureAttributes(api, colPath, log);
  await waitForAttributes(api, colPath, sleep);
  await saveDocument(api, colPath, update.platform, data, log);

  // Odczyt bez klucza, czyli tak jak zrobi to gra.
  const saved = await api("GET", `${colPath}/documents/${update.platform}`, { withKey: false });
  const different = Object.keys(data).filter((key) => saved[key] !== data[key]);
  if (different.length > 0) fail(`Odczyt bez klucza różni się w polach: ${different.join(", ")}`);
  log("Odczyt bez klucza: zgodny");
}

function readText(path, label) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    throw new PublishError(`Nie można odczytać: ${label}`);
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    // Komunikat JSON.parse cytuje plik, więc go nie pokazujemy (ktoś mógł podać .env.local).
    throw new PublishError("Plik nie jest poprawnym JSON-em");
  }
}

async function main() {
  const { file, dryRun } = parseArgs(process.argv.slice(2));
  const update = validateUpdate(parseJson(readText(file, file)));
  console.log(
    `${update.platform}: wersja ${update.version} (${update.build}), poprawek PL ${update.notesPl.length}, EN ${update.notesEn.length}`
  );
  if (dryRun) {
    console.log("--dry-run: plik poprawny, nic nie wysłano.");
    return;
  }

  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const config = parseEnv(readText(join(root, ".env.local"), ".env.local"));
  await publish(update, config, {
    fetchImpl: fetch,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    log: (line) => console.log(line),
  });
  console.log("Gotowe.");
}

// Uruchom tylko z wiersza poleceń; import (testy) niczego nie wysyła.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    const message = error instanceof PublishError ? error.message : "nieoczekiwany błąd";
    console.error("PUBLIKACJA NIEUDANA:", message);
    process.exit(1);
  });
}
