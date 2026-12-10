// Expo's default config finds the monorepo root and the workspace packages by itself.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
