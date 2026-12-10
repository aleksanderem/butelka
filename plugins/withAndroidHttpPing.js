const { withMainApplication } = require("expo/config-plugins");

// Klient HTTP React Native nie ma limitów czasu ani pingów, więc po powrocie internetu potrafi
// minutami trzymać martwe połączenie HTTP/2. Ping co 5 s zamyka takie połączenie i następne
// zapytanie otwiera nowe. Ustawiamy to przed startem React Native, zanim powstanie klient.
const MARKER = "butelka: ping HTTP/2";

const IMPORTS = [
  "import com.facebook.react.modules.network.OkHttpClientFactory",
  "import com.facebook.react.modules.network.OkHttpClientProvider",
  "import java.util.concurrent.TimeUnit",
];

const SETUP_BLOCK = `    // --- ${MARKER} (plugins/withAndroidHttpPing.js) ---
    OkHttpClientProvider.setOkHttpClientFactory(OkHttpClientFactory {
      OkHttpClientProvider.createClientBuilder(applicationContext)
        .pingInterval(5, TimeUnit.SECONDS)
        .build()
    })
    // --- koniec: butelka ---
`;

function indexOfAnchor(contents, pattern, fromIndex, what) {
  const offset = contents.slice(fromIndex).search(pattern);
  if (offset === -1) {
    throw new Error(
      `[withAndroidHttpPing] Nie znaleziono w MainApplication.kt: ${what}. Szablon Expo się zmienił — popraw plugin.`
    );
  }
  return fromIndex + offset;
}

function insertAt(contents, index, text) {
  return contents.slice(0, index) + text + contents.slice(index);
}

function applyHttpPing(contents) {
  if (contents.includes(MARKER)) {
    return contents;
  }

  // 1) Ustawienie klienta w onCreate, tuż przed startem React Native.
  const onCreateIdx = indexOfAnchor(contents, /override fun onCreate\(\)/, 0, '"override fun onCreate()"');
  const loadIdx = indexOfAnchor(
    contents,
    /^[ \t]*loadReactNative\(this\)/m,
    onCreateIdx,
    '"loadReactNative(this)" w onCreate'
  );
  const withSetup = insertAt(contents, loadIdx, SETUP_BLOCK);

  // 2) Importy, których jeszcze nie ma.
  const importIdx = indexOfAnchor(withSetup, /^import /m, 0, "sekcji importów");
  const existingLines = withSetup.split(/\r?\n/);
  const missingImports = IMPORTS.filter((line) => !existingLines.includes(line));
  return insertAt(withSetup, importIdx, missingImports.map((line) => `${line}\n`).join(""));
}

const withAndroidHttpPing = (config) =>
  withMainApplication(config, (cfg) => {
    if (cfg.modResults.language !== "kt") {
      throw new Error("[withAndroidHttpPing] Obsługiwany jest tylko MainApplication w Kotlinie.");
    }
    cfg.modResults.contents = applyHttpPing(cfg.modResults.contents);
    return cfg;
  });

module.exports = withAndroidHttpPing;
module.exports.applyHttpPing = applyHttpPing;
