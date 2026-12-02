const { withAppBuildGradle } = require("expo/config-plugins");

// Podpis wydania Androida kluczem do wgrywania (Google Play App Signing).
// Dane klucza przychodzą WYŁĄCZNIE z właściwości Gradle (np. zmiennych środowiskowych
// ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_*, ustawianych przez scripts/android-release.sh),
// nigdy z repo. Bez nich build release przerywa się błędem — wydanie nie może zostać
// podpisane kluczem debug z szablonu.
const MARKER = "BUTELKA_UPLOAD_STORE_FILE";

const SETUP_BLOCK = `
// --- butelka: podpis wydania (plugins/withAndroidReleaseSigning.js) ---
def butelkaUploadProps = [
    'BUTELKA_UPLOAD_STORE_FILE',
    'BUTELKA_UPLOAD_STORE_PASSWORD',
    'BUTELKA_UPLOAD_KEY_ALIAS',
    'BUTELKA_UPLOAD_KEY_PASSWORD',
]
def butelkaMissingProps = butelkaUploadProps.findAll { !project.findProperty(it) }
def butelkaSigningReady = butelkaMissingProps.isEmpty()
def butelkaReleaseRequested = gradle.startParameter.taskNames.any { it.toLowerCase().contains('release') }
if (butelkaReleaseRequested && !butelkaSigningReady) {
    throw new GradleException(
        "Build release wymaga klucza do wgrywania. Brakuje właściwości Gradle: " +
        butelkaMissingProps.join(', ') +
        ". Uruchom: bash scripts/android-release.sh (ustawia ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_*)."
    )
}
// --- koniec: butelka ---
`;

const RELEASE_SIGNING_CONFIG = `signingConfigs {
        release {
            if (butelkaSigningReady) {
                storeFile file(project.findProperty('BUTELKA_UPLOAD_STORE_FILE'))
                storePassword project.findProperty('BUTELKA_UPLOAD_STORE_PASSWORD')
                keyAlias project.findProperty('BUTELKA_UPLOAD_KEY_ALIAS')
                keyPassword project.findProperty('BUTELKA_UPLOAD_KEY_PASSWORD')
            }
        }`;

function replaceOnce(contents, search, replacement, fromIndex, what) {
  const idx = contents.indexOf(search, fromIndex);
  if (idx === -1) {
    throw new Error(
      `[withAndroidReleaseSigning] Nie znaleziono w app/build.gradle: ${what}. Szablon Expo się zmienił — popraw plugin.`
    );
  }
  return contents.slice(0, idx) + replacement + contents.slice(idx + search.length);
}

function applyReleaseSigning(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }

  // 1) Blok kontrolny przed "android {" (zmienne widoczne w całym skrypcie).
  let out = replaceOnce(contents, "\nandroid {", `${SETUP_BLOCK}\nandroid {`, 0, '"android {"');

  // 2) signingConfigs.release obok debug.
  out = replaceOnce(out, "signingConfigs {", RELEASE_SIGNING_CONFIG, 0, '"signingConfigs {"');

  // 3) buildTypes.release: zamiast klucza debug -> release (albo brak podpisu, gdy nie ma danych;
  //    sam build release i tak przerywa wtedy krok 1).
  const buildTypesIdx = out.indexOf("buildTypes {");
  const releaseIdx = buildTypesIdx === -1 ? -1 : out.indexOf("release {", buildTypesIdx);
  if (releaseIdx === -1) {
    throw new Error("[withAndroidReleaseSigning] Nie znaleziono buildTypes.release w app/build.gradle.");
  }
  out = replaceOnce(
    out,
    "signingConfig signingConfigs.debug",
    "signingConfig butelkaSigningReady ? signingConfigs.release : null",
    releaseIdx,
    "signingConfig w buildTypes.release"
  );
  return out;
}

const withAndroidReleaseSigning = (config) =>
  withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== "groovy") {
      throw new Error("[withAndroidReleaseSigning] Obsługiwany jest tylko app/build.gradle w Groovy.");
    }
    cfg.modResults.contents = applyReleaseSigning(cfg.modResults.contents);
    return cfg;
  });

module.exports = withAndroidReleaseSigning;
module.exports.applyReleaseSigning = applyReleaseSigning;
