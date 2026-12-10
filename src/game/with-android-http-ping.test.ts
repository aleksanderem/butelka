import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Plugin Expo to zwykły moduł CommonJS uruchamiany w Node podczas prebuild.
const { applyHttpPing } = createRequire(import.meta.url)(
  "../../plugins/withAndroidHttpPing.js"
) as { applyHttpPing: (contents: string) => string };

const IMPORTS = [
  "import com.facebook.react.modules.network.OkHttpClientFactory",
  "import com.facebook.react.modules.network.OkHttpClientProvider",
  "import java.util.concurrent.TimeUnit",
];

const MAIN_APPLICATION = `package com.butelka.game

import android.app.Application

import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative

class MainApplication : Application(), ReactApplication {

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
`;

const SETUP = `    OkHttpClientProvider.setOkHttpClientFactory(OkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder(applicationContext)
        .pingInterval(5, TimeUnit.SECONDS)
        .build()
    })
`;

const count = (contents: string, search: string): number => contents.split(search).length - 1;

describe("applyHttpPing", () => {
  it("dodaje każdy import raz, między package a klasą", () => {
    const out = applyHttpPing(MAIN_APPLICATION);
    for (const line of IMPORTS) {
      expect(out.split("\n").filter((l) => l === line)).toHaveLength(1);
      expect(out.indexOf(line)).toBeGreaterThan(out.indexOf("package com.butelka.game"));
      expect(out.indexOf(line)).toBeLessThan(out.indexOf("class MainApplication"));
    }
  });

  it("wstawia ustawienie raz, w onCreate przed loadReactNative(this)", () => {
    const out = applyHttpPing(MAIN_APPLICATION);
    expect(count(out, SETUP)).toBe(1);
    expect(count(out, "    loadReactNative(this)\n")).toBe(1);
    expect(out.indexOf(SETUP)).toBeGreaterThan(out.indexOf("super.onCreate()"));
    expect(out.indexOf(SETUP)).toBeLessThan(out.indexOf("loadReactNative(this)"));
  });

  it("nie zmienia niczego poza dodanymi liniami", () => {
    const added = new Set(applyHttpPing(MAIN_APPLICATION).split("\n"));
    for (const line of MAIN_APPLICATION.split("\n")) {
      expect(added.has(line)).toBe(true);
    }
  });

  it("powtórne użycie nic nie zmienia", () => {
    const once = applyHttpPing(MAIN_APPLICATION);
    expect(once).not.toBe(MAIN_APPLICATION);
    expect(applyHttpPing(once)).toBe(once);
  });

  it("nie powtarza importu, który już jest w pliku", () => {
    const withTimeUnit = MAIN_APPLICATION.replace(
      "import android.app.Application\n",
      `import android.app.Application\n${IMPORTS[2]}\n`
    );
    const out = applyHttpPing(withTimeUnit);
    expect(out.split("\n").filter((l) => l === IMPORTS[2])).toHaveLength(1);
    expect(count(out, SETUP)).toBe(1);
  });

  it("brak onCreate, loadReactNative(this) albo importów rzuca czytelny błąd", () => {
    const broken = [
      MAIN_APPLICATION.replace("override fun onCreate()", "fun start()"),
      MAIN_APPLICATION.replace("    loadReactNative(this)\n", ""),
      MAIN_APPLICATION.replace("    loadReactNative(this)\n", "    // loadReactNative(this)\n"),
      MAIN_APPLICATION.replace(/^import .+$/gm, ""),
    ];
    for (const contents of broken) {
      expect(() => applyHttpPing(contents)).toThrow(/\[withAndroidHttpPing\].*Nie znaleziono/);
    }
  });

  const realPath = fileURLToPath(
    new URL("../../android/app/src/main/java/com/butelka/game/MainApplication.kt", import.meta.url)
  );
  // Folder android/ powstaje z prebuild, więc nie musi istnieć na każdej maszynie.
  it.skipIf(!existsSync(realPath))("działa na aktualnym MainApplication.kt", () => {
    const out = applyHttpPing(readFileSync(realPath, "utf8"));
    for (const line of IMPORTS) {
      expect(out.split("\n").filter((l) => l === line)).toHaveLength(1);
    }
    expect(count(out, SETUP)).toBe(1);
    expect(out.indexOf(SETUP)).toBeLessThan(out.indexOf("    loadReactNative(this)\n"));
    expect(applyHttpPing(out)).toBe(out);
  });
});
