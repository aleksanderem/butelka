#!/usr/bin/env bash
# Lokalny build Androida butelki -> podpisany .aab do Google Play, bez kolejki EAS.
# Podpis kluczem do wgrywania (upload key) z ~/.android-keys; hasło z pęku kluczy macOS.
# Konfigurację podpisu w Gradle dokłada plugins/withAndroidReleaseSigning.js.
#
# Wyjście: build/android/butelka-<versionName>-<versionCode>.aab
# (wgraj ręcznie w Play Console -> Testy wewnętrzne)
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

KEYSTORE="$HOME/.android-keys/butelka-upload.jks"
KEY_ALIAS="upload"
KEYCHAIN_SERVICE="butelka-android-upload"
EXPECTED_SHA256_PREFIX="DA:7E:BC:2B"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
[[ -d "$ANDROID_HOME" ]] || { echo "❌ Brak Android SDK w $ANDROID_HOME (ustaw ANDROID_HOME)."; exit 1; }
[[ -f "$KEYSTORE" ]] || { echo "❌ Brak klucza do wgrywania: $KEYSTORE"; exit 1; }

VERSION_NAME=$(node -p 'require("./app.json").expo.version')
VERSION_CODE=$(node -e 'const v=require("./app.json").expo.android?.versionCode; if(!Number.isInteger(v)){process.exit(2)} console.log(v)') || {
  echo "❌ Ustaw expo.android.versionCode w app.json (liczba całkowita, wyższa niż ostatnio wgrana)."; exit 1; }
echo "▶ wersja $VERSION_NAME (versionCode $VERSION_CODE)"

echo "▶ 1/5 zmienne EXPO_PUBLIC_* z eas.json (build.production.env)"
while IFS= read -r line; do
  export "$line"
  echo "   ${line%%=*}"
done < <(node -e '
  const env = require("./eas.json").build?.production?.env ?? {};
  const keys = Object.keys(env).filter((k) => k.startsWith("EXPO_PUBLIC_"));
  if (keys.length === 0) { console.error("brak EXPO_PUBLIC_* w eas.json"); process.exit(2); }
  for (const k of keys) console.log(`${k}=${env[k]}`);
')

echo "▶ 2/5 expo prebuild (generuje android/)"
npx expo prebuild --platform android --clean

echo "▶ 3/5 hasło klucza z pęku kluczy -> właściwości Gradle (bez wypisywania)"
UPLOAD_PASSWORD=$(security find-generic-password -s "$KEYCHAIN_SERVICE" -a "$KEY_ALIAS" -w) || {
  echo "❌ Brak hasła w pęku kluczy (usługa $KEYCHAIN_SERVICE, konto $KEY_ALIAS)."; exit 1; }
export ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_STORE_FILE="$KEYSTORE"
export ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_STORE_PASSWORD="$UPLOAD_PASSWORD"
export ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_KEY_ALIAS="$KEY_ALIAS"
export ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_KEY_PASSWORD="$UPLOAD_PASSWORD"
unset UPLOAD_PASSWORD

echo "▶ 4/5 gradlew bundleRelease"
# --no-daemon: hasło nie zostaje w środowisku procesu Gradle po zakończeniu builda.
(cd android && ./gradlew bundleRelease --no-daemon)
unset ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_STORE_PASSWORD ORG_GRADLE_PROJECT_BUTELKA_UPLOAD_KEY_PASSWORD

SRC="android/app/build/outputs/bundle/release/app-release.aab"
OUT_DIR="build/android"
OUT="$OUT_DIR/butelka-$VERSION_NAME-$VERSION_CODE.aab"
mkdir -p "$OUT_DIR"
cp "$SRC" "$OUT"

echo "▶ 5/5 weryfikacja podpisu"
if ! jarsigner -verify "$OUT" | grep -q "jar verified"; then
  echo "❌ jarsigner: podpis AAB nieprawidłowy."; exit 1
fi
SHA256=$(keytool -printcert -jarfile "$OUT" | awk '/SHA256:/ {print $2; exit}')
if [[ "$SHA256" != "$EXPECTED_SHA256_PREFIX"* ]]; then
  echo "❌ AAB podpisany innym certyfikatem (SHA-256 $SHA256, oczekiwano $EXPECTED_SHA256_PREFIX…)."; exit 1
fi
echo "   jar verified, SHA-256 certyfikatu: $SHA256"

SIZE=$(du -h "$OUT" | cut -f1)
echo "✅ $OUT gotowe ($SIZE, wersja $VERSION_NAME, versionCode $VERSION_CODE)"
echo "   Wgraj w Play Console -> Testy -> Testy wewnętrzne -> Utwórz wersję."
