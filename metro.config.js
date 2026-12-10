const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Migrations .sql do drizzle-kit.
config.resolver.sourceExts.push('sql');

module.exports = config;
