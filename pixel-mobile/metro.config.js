// https://docs.expo.dev/guides/customizing-metro/
// Pixel sans Pi: LocalPixel.tsx requires assets/pixel-local.html and assets/pixel-ancien.html, the phone's own Pixel (new and
// former page), built from pixel-app/web by "npm run bundle:web" (not in git). Metro bundles them as assets (html in assetExts). When one is missing, a page that
// says how to build it stands in, with a warning, so that "npx expo start" still runs; a release bundle stops instead.
const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const BUNDLES = /(^|\/)(pixel-(?:local|ancien)\.html)$/;
config.resolver.assetExts = [...config.resolver.assetExts, 'html'];
let warned = false;
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const next = resolve || context.resolveRequest;
  const file = BUNDLES.exec(moduleName)?.[2];
  if (file && !fs.existsSync(path.join(__dirname, 'assets', file))) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`assets/${file} is missing: run "npm run bundle:web" in pixel-mobile before building the app.`);
    }
    if (!warned) { warned = true; console.warn(`\n[Pixel] assets/${file} is missing: the phone's own Pixel shows how to build it. Run "npm run bundle:web".\n`); }
    return next(context, moduleName.replace(file, 'pixel-local-missing.html'), platform);
  }
  return next(context, moduleName, platform);
};

module.exports = config;
