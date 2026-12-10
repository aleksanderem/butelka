const { withGradleProperties } = require("expo/config-plugins");

// Szablon Expo wyłącza animowany WebP na Androidzie, a tło ekranu startowego jest takim plikiem.
const KEY = "expo.webp.animated";
const VALUE = "true";

const isTarget = (item) => item.type === "property" && item.key === KEY;

function applyAnimatedWebp(items) {
  if (!items.some(isTarget)) {
    return [...items, { type: "property", key: KEY, value: VALUE }];
  }
  return items.map((item) => (isTarget(item) ? { ...item, value: VALUE } : item));
}

const withAndroidAnimatedWebp = (config) =>
  withGradleProperties(config, (cfg) => ({
    ...cfg,
    modResults: applyAnimatedWebp(cfg.modResults),
  }));

module.exports = withAndroidAnimatedWebp;
module.exports.applyAnimatedWebp = applyAnimatedWebp;
