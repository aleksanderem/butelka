const fs = require("node:fs");
const path = require("node:path");

const { withAppBuildGradle, withMainApplication } = require("expo/config-plugins");

// Gdy telefon ma włączone „Usuń animacje”, Lottie na Androidzie zatrzymuje wszystkie avatary.
// Każemy bibliotece pominąć to ustawienie, zanim React Native utworzy pierwszy avatar.
const TAG = "[withAndroidLottieMotion]";
const MARKER = "butelka: ruch avatarów Lottie";

const IMPORTS = [
  "import com.airbnb.lottie.L",
  "import com.airbnb.lottie.configurations.reducemotion.IgnoreDisabledSystemAnimationsOption",
];

const SETUP_BLOCK = `    // --- ${MARKER} (plugins/withAndroidLottieMotion.js) ---
    L.setReducedMotionOption(IgnoreDisabledSystemAnimationsOption())
    // --- koniec: butelka ---
`;

const LOTTIE_GRADLE = "node_modules/lottie-react-native/android/build.gradle";
const LOTTIE_VERSION =
  /^[ \t]*(?:implementation|api)[ \t]*\(?[ \t]*["']com\.airbnb\.android:lottie:(\d[\w.-]*)["']/m;
const OWN_DEPENDENCY = /^[ \t]*compileOnly\("com\.airbnb\.android:lottie:[^"]*"\)/m;
// Tylko blok na najwyższym poziomie pliku, nie ten zagnieżdżony w buildscript.
const DEPENDENCIES_BLOCK = /^dependencies[ \t]*\{[ \t]*\r?\n/m;

function findAnchor(contents, pattern, fromIndex, file, what) {
  const match = contents.slice(fromIndex).match(pattern);
  if (!match) {
    throw new Error(
      `${TAG} Nie znaleziono w ${file}: ${what}. Szablon Expo się zmienił — popraw plugin.`
    );
  }
  const start = fromIndex + match.index;
  return { start, end: start + match[0].length };
}

function insertAt(contents, index, text) {
  return contents.slice(0, index) + text + contents.slice(index);
}

function applyLottieMotion(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }
  const file = "MainApplication.kt";

  // 1) Ustawienie w onCreate, tuż przed startem React Native.
  const onCreate = findAnchor(contents, /override fun onCreate\(\)/, 0, file, '"override fun onCreate()"');
  const load = findAnchor(
    contents,
    /^[ \t]*loadReactNative\(this\)/m,
    onCreate.start,
    file,
    '"loadReactNative(this)" w onCreate'
  );
  const withSetup = insertAt(contents, load.start, SETUP_BLOCK);

  // 2) Importy, których jeszcze nie ma.
  const firstImport = findAnchor(withSetup, /^import /m, 0, file, "sekcji importów");
  const existingLines = withSetup.split(/\r?\n/);
  const missingImports = IMPORTS.filter((line) => !existingLines.includes(line));
  return insertAt(withSetup, firstImport.start, missingImports.map((line) => `${line}\n`).join(""));
}

// lottie-react-native nie udostępnia Lottie kodowi aplikacji, więc MainApplication.kt potrzebuje jej
// do kompilacji. Do samej aplikacji trafia nadal kopia z lottie-react-native.
function applyLottieDependency(contents, version) {
  const line = `    compileOnly("com.airbnb.android:lottie:${version}")`;
  if (OWN_DEPENDENCY.test(contents)) {
    return contents.replace(OWN_DEPENDENCY, line);
  }
  const block = findAnchor(contents, DEPENDENCIES_BLOCK, 0, "app/build.gradle", '"dependencies {"');
  return insertAt(contents, block.end, `${line}\n`);
}

function parseLottieVersion(contents) {
  const match = contents.match(LOTTIE_VERSION);
  if (!match) {
    throw new Error(
      `${TAG} Nie znaleziono wersji com.airbnb.android:lottie w ${LOTTIE_GRADLE}. Biblioteka się zmieniła — popraw plugin.`
    );
  }
  return match[1];
}

function readLottieVersion(projectRoot) {
  const file = path.join(projectRoot, LOTTIE_GRADLE);
  if (!fs.existsSync(file)) {
    throw new Error(`${TAG} Nie znaleziono pliku ${file}. Uruchom npm install.`);
  }
  return parseLottieVersion(fs.readFileSync(file, "utf8"));
}

const withLottieSetup = (config) =>
  withMainApplication(config, (cfg) => {
    if (cfg.modResults.language !== "kt") {
      throw new Error(`${TAG} Obsługiwany jest tylko MainApplication w Kotlinie.`);
    }
    cfg.modResults.contents = applyLottieMotion(cfg.modResults.contents);
    return cfg;
  });

const withLottieDependency = (config) =>
  withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") {
      throw new Error(`${TAG} Obsługiwany jest tylko app/build.gradle w Groovy.`);
    }
    const version = readLottieVersion(cfg.modRequest.projectRoot);
    cfg.modResults.contents = applyLottieDependency(cfg.modResults.contents, version);
    return cfg;
  });

const withAndroidLottieMotion = (config) => withLottieDependency(withLottieSetup(config));

module.exports = withAndroidLottieMotion;
module.exports.applyLottieMotion = applyLottieMotion;
module.exports.applyLottieDependency = applyLottieDependency;
module.exports.parseLottieVersion = parseLottieVersion;
module.exports.readLottieVersion = readLottieVersion;
