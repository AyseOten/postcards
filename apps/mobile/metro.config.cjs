// Expo's default config finds the monorepo root and the workspace packages by itself.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

/**
 * One React for the whole bundle. Shared packages (packages/app) resolve `react` from their own
 * folder, which pnpm links to the web's version; the phone must use the one React Native was
 * built with, or hooks break ("Invalid hook call").
 */
const SINGLE = ['react', 'react-native'];
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const root = moduleName.split('/')[0];
  const next = upstream ?? context.resolveRequest;
  if (SINGLE.includes(root)) {
    return next(
      { ...context, originModulePath: path.join(__dirname, 'package.json') },
      moduleName,
      platform,
    );
  }
  return next(context, moduleName, platform);
};

module.exports = config;
