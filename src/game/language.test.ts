import { beforeEach, describe, expect, it, vi } from "vitest";

const device = vi.hoisted(() => ({
  os: "android",
  locale: undefined as string | undefined,
  settings: {} as Record<string, unknown>,
  stored: null as string | null,
}));

// Kształt jak w React Native 0.85: stałe modułów natywnych są tylko w getConstants()/Settings.get(),
// a NativeModules.X nie ma ich jako pól.
vi.mock("react-native", () => ({
  Platform: {
    get OS() {
      return device.os;
    },
  },
  NativeModules: { I18nManager: {}, SettingsManager: {} },
  I18nManager: { getConstants: () => ({ isRTL: false, localeIdentifier: device.locale }) },
  Settings: { get: (key: string) => device.settings[key] },
}));
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: async () => device.stored,
    setItem: async (_key: string, value: string) => {
      device.stored = value;
    },
  },
}));

import { getLang, initLang } from "@/game/language";

beforeEach(() => {
  device.os = "android";
  device.locale = undefined;
  device.settings = {};
  device.stored = null;
});

describe("język przy pierwszym uruchomieniu", () => {
  it.each([
    ["en_US", "en"],
    ["en_GB", "en"],
    ["pl_PL", "pl"],
    ["de_DE", "pl"],
    [undefined, "pl"],
  ])("Android z językiem %s startuje w %s", async (locale, expected) => {
    device.locale = locale;
    expect(await initLang()).toBe(expected);
    expect(getLang()).toBe(expected);
  });

  it.each([
    [{ AppleLocale: "en_US" }, "en"],
    [{ AppleLanguages: ["en-GB", "pl-PL"] }, "en"],
    [{ AppleLocale: "pl_PL" }, "pl"],
    [{}, "pl"],
  ])("iPhone z ustawieniami %o startuje w %s", async (settings, expected) => {
    device.os = "ios";
    device.settings = settings;
    expect(await initLang()).toBe(expected);
  });

  it("zapisany wybór gracza wygrywa z językiem telefonu", async () => {
    device.locale = "en_US";
    device.stored = "pl";
    expect(await initLang()).toBe("pl");
  });
});
