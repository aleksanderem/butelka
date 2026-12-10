import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

interface LottieMotionPlugin {
  applyLottieMotion: (contents: string) => string;
  applyLottieDependency: (contents: string, version: string) => string;
  parseLottieVersion: (contents: string) => string;
  readLottieVersion: (projectRoot: string) => string;
}

interface HttpPingPlugin {
  applyHttpPing: (contents: string) => string;
}

// Pluginy Expo to zwykłe moduły CommonJS uruchamiane w Node podczas prebuild.
const load = createRequire(import.meta.url);
const { applyLottieMotion, applyLottieDependency, parseLottieVersion, readLottieVersion } = load(
  "../../plugins/withAndroidLottieMotion.js"
) as LottieMotionPlugin;
const { applyHttpPing } = load("../../plugins/withAndroidHttpPing.js") as HttpPingPlugin;

const IMPORTS = [
  "import com.airbnb.lottie.L",
  "import com.airbnb.lottie.configurations.reducemotion.IgnoreDisabledSystemAnimationsOption",
];

const SETUP = "    L.setReducedMotionOption(IgnoreDisabledSystemAnimationsOption())\n";
const PING = "OkHttpClientProvider.setOkHttpClientFactory(";
const LOAD = "    loadReactNative(this)\n";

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

const BUILD_GRADLE = `apply plugin: "com.android.application"

android {
    namespace 'com.butelka.game'
}

dependencies {
    implementation("com.facebook.react:react-android")
}
`;

const LOTTIE_GRADLE = `buildscript {
    dependencies {
        classpath("com.android.tools.build:gradle:7.2.2")
    }
}

dependencies {
    implementation 'com.facebook.react:react-native:+'

    implementation "com.airbnb.android:lottie:1.2.3"
}
`;

const count = (contents: string, search: string): number => contents.split(search).length - 1;
const countLine = (contents: string, line: string): number =>
  contents.split("\n").filter((l) => l === line).length;

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const mainApplicationPath = `${projectRoot}android/app/src/main/java/com/butelka/game/MainApplication.kt`;
const buildGradlePath = `${projectRoot}android/app/build.gradle`;

describe("applyLottieMotion", () => {
  it("dodaje każdy import raz, między package a klasą", () => {
    const out = applyLottieMotion(MAIN_APPLICATION);
    for (const line of IMPORTS) {
      expect(countLine(out, line)).toBe(1);
      expect(out.indexOf(line)).toBeGreaterThan(out.indexOf("package com.butelka.game"));
      expect(out.indexOf(line)).toBeLessThan(out.indexOf("class MainApplication"));
    }
  });

  it("wstawia ustawienie raz, w onCreate przed loadReactNative(this)", () => {
    const out = applyLottieMotion(MAIN_APPLICATION);
    expect(count(out, SETUP)).toBe(1);
    expect(count(out, LOAD)).toBe(1);
    expect(out.indexOf(SETUP)).toBeGreaterThan(out.indexOf("super.onCreate()"));
    expect(out.indexOf(SETUP)).toBeLessThan(out.indexOf(LOAD));
  });

  it("nie zmienia niczego poza dodanymi liniami", () => {
    const added = new Set(applyLottieMotion(MAIN_APPLICATION).split("\n"));
    for (const line of MAIN_APPLICATION.split("\n")) {
      expect(added.has(line)).toBe(true);
    }
  });

  it("powtórne użycie nic nie zmienia", () => {
    const once = applyLottieMotion(MAIN_APPLICATION);
    expect(once).not.toBe(MAIN_APPLICATION);
    expect(applyLottieMotion(once)).toBe(once);
  });

  it.each(IMPORTS)("nie powtarza importu, który już jest w pliku: %s", (line) => {
    const out = applyLottieMotion(
      MAIN_APPLICATION.replace("import android.app.Application\n", `import android.app.Application\n${line}\n`)
    );
    for (const expected of IMPORTS) {
      expect(countLine(out, expected)).toBe(1);
    }
    expect(count(out, SETUP)).toBe(1);
  });

  it.each([
    ["najpierw ping", (c: string) => applyLottieMotion(applyHttpPing(c))],
    ["najpierw Lottie", (c: string) => applyHttpPing(applyLottieMotion(c))],
  ])("współistnieje z pluginem ping: %s", (_name, applyBoth) => {
    const out = applyBoth(MAIN_APPLICATION);
    expect(count(out, SETUP)).toBe(1);
    expect(count(out, PING)).toBe(1);
    expect(count(out, LOAD)).toBe(1);
    expect(out.indexOf(SETUP)).toBeLessThan(out.indexOf(LOAD));
    expect(out.indexOf(PING)).toBeLessThan(out.indexOf(LOAD));
    for (const line of IMPORTS) {
      expect(countLine(out, line)).toBe(1);
    }
    expect(countLine(out, "import java.util.concurrent.TimeUnit")).toBe(1);
    expect(applyBoth(out)).toBe(out);
  });

  it("brak onCreate, loadReactNative(this) albo importów rzuca czytelny błąd", () => {
    const broken = [
      MAIN_APPLICATION.replace("override fun onCreate()", "fun start()"),
      MAIN_APPLICATION.replace(LOAD, ""),
      MAIN_APPLICATION.replace(LOAD, "    // loadReactNative(this)\n"),
      MAIN_APPLICATION.replace(/^import .+$/gm, ""),
    ];
    for (const contents of broken) {
      expect(() => applyLottieMotion(contents)).toThrow(
        /\[withAndroidLottieMotion\].*Nie znaleziono w MainApplication\.kt/
      );
    }
  });

  // Folder android/ powstaje z prebuild, więc nie musi istnieć na każdej maszynie.
  it.skipIf(!existsSync(mainApplicationPath))("działa na aktualnym MainApplication.kt", () => {
    const out = applyLottieMotion(readFileSync(mainApplicationPath, "utf8"));
    for (const line of IMPORTS) {
      expect(countLine(out, line)).toBe(1);
    }
    expect(count(out, SETUP)).toBe(1);
    expect(out.indexOf(SETUP)).toBeLessThan(out.indexOf(LOAD));
    expect(applyLottieMotion(out)).toBe(out);
  });
});

describe("applyLottieDependency", () => {
  const dependency = (version: string): string =>
    `    compileOnly("com.airbnb.android:lottie:${version}")\n`;

  it("wstawia zależność raz, w bloku dependencies", () => {
    const out = applyLottieDependency(BUILD_GRADLE, "1.2.3");
    expect(count(out, dependency("1.2.3"))).toBe(1);
    expect(out.indexOf(dependency("1.2.3"))).toBeGreaterThan(out.indexOf("\ndependencies {"));
    expect(out.replace(dependency("1.2.3"), "")).toBe(BUILD_GRADLE);
  });

  it("pomija zagnieżdżony blok dependencies w buildscript", () => {
    const nested = `buildscript {\n    dependencies {\n        classpath("a:b:1")\n    }\n}\n${BUILD_GRADLE}`;
    const out = applyLottieDependency(nested, "1.2.3");
    expect(count(out, dependency("1.2.3"))).toBe(1);
    expect(out.indexOf(dependency("1.2.3"))).toBeGreaterThan(out.indexOf("\ndependencies {"));
  });

  it("powtórne użycie nic nie zmienia", () => {
    const once = applyLottieDependency(BUILD_GRADLE, "1.2.3");
    expect(once).not.toBe(BUILD_GRADLE);
    expect(applyLottieDependency(once, "1.2.3")).toBe(once);
  });

  it("po aktualizacji biblioteki podmienia starą wersję zamiast dodawać drugą", () => {
    const out = applyLottieDependency(applyLottieDependency(BUILD_GRADLE, "1.2.3"), "1.3.0");
    expect(out).toBe(applyLottieDependency(BUILD_GRADLE, "1.3.0"));
  });

  it("brak bloku dependencies rzuca czytelny błąd", () => {
    const broken = BUILD_GRADLE.replace("dependencies {", "// dependencies {");
    expect(() => applyLottieDependency(broken, "1.2.3")).toThrow(
      /\[withAndroidLottieMotion\].*Nie znaleziono w app\/build\.gradle/
    );
  });

  it.skipIf(!existsSync(buildGradlePath))("działa na aktualnym app/build.gradle", () => {
    const version = readLottieVersion(projectRoot);
    const out = applyLottieDependency(readFileSync(buildGradlePath, "utf8"), version);
    expect(count(out, dependency(version))).toBe(1);
    expect(applyLottieDependency(out, version)).toBe(out);
  });
});

describe("wersja Lottie", () => {
  it.each([
    ["cudzysłów", LOTTIE_GRADLE],
    ["apostrof", LOTTIE_GRADLE.replace('"com.airbnb.android:lottie:1.2.3"', "'com.airbnb.android:lottie:1.2.3'")],
    ["nawias", LOTTIE_GRADLE.replace('"com.airbnb.android:lottie:1.2.3"', '("com.airbnb.android:lottie:1.2.3")')],
    ["api", LOTTIE_GRADLE.replace("implementation \"com.airbnb", "api \"com.airbnb")],
  ])("odczytuje wersję z build.gradle biblioteki: %s", (_name, contents) => {
    expect(parseLottieVersion(contents)).toBe("1.2.3");
  });

  it("brak wersji, zmienna zamiast wersji albo komentarz rzuca czytelny błąd", () => {
    const broken = [
      LOTTIE_GRADLE.replace(/^.*airbnb.*$/m, ""),
      LOTTIE_GRADLE.replace("1.2.3", "$lottieVersion"),
      LOTTIE_GRADLE.replace("implementation \"com.airbnb", "// implementation \"com.airbnb"),
    ];
    for (const contents of broken) {
      expect(() => parseLottieVersion(contents)).toThrow(
        /\[withAndroidLottieMotion\].*Nie znaleziono wersji/
      );
    }
  });

  it("czyta wersję z zainstalowanego lottie-react-native", () => {
    const installed = readFileSync(
      `${projectRoot}node_modules/lottie-react-native/android/build.gradle`,
      "utf8"
    );
    const version = readLottieVersion(projectRoot);
    expect(version).toMatch(/^\d+\.\d+/);
    expect(installed).toContain(`com.airbnb.android:lottie:${version}"`);
  });

  it("brak pliku biblioteki rzuca czytelny błąd", () => {
    expect(() => readLottieVersion(`${projectRoot}nie-ma-takiego-folderu`)).toThrow(
      /\[withAndroidLottieMotion\].*Nie znaleziono pliku.*lottie-react-native/
    );
  });
});
