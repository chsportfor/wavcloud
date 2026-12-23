'use strict';
const path = require('node:path');
require('dotenv').config();

const INSECURE_SECRET = 'change-this-to-a-random-string';
const INSECURE_PASSWORD = 'changeme';
const INSECURE_TEST_PASSWORD = 'test1234';

const libraryCacheDir = process.env.LIBRARY_CACHE_DIR || path.resolve('.library-cache');
const sessionDays = Number(process.env.SESSION_DAYS);
const testPassword = process.env.AUTH_TEST_PASSWORD || '';

const config = {
  PORT: parseInt(process.env.PORT || '3000', 10),
  MUSIC_DIR: process.env.MUSIC_DIR || './music',
  LIBRARY_CACHE_DIR: libraryCacheDir,
  USER_DATA_DIR: process.env.USER_DATA_DIR || path.join(libraryCacheDir, 'user-data'),
  JWT_SECRET: process.env.JWT_SECRET || INSECURE_SECRET,
  AUTH_USERNAME: process.env.AUTH_USERNAME || 'admin',
  AUTH_PASSWORD: process.env.AUTH_PASSWORD || INSECURE_PASSWORD,
  AUTH_TEST_USERNAME: process.env.AUTH_TEST_USERNAME || 'test',
  // An empty password disables the test login. The old public default never enables it.
  AUTH_TEST_PASSWORD: testPassword === INSECURE_TEST_PASSWORD ? '' : testPassword,
  SESSION_DAYS: sessionDays >= 1 && sessionDays <= 365 ? sessionDays : 90,
  // Tokens issued before SESSION_DAYS existed last ten years. Turn this on once
  // every device has opened an updated app and exchanged its token.
  REJECT_LEGACY_TOKENS: process.env.REJECT_LEGACY_TOKENS === 'true',
  CORS_ORIGINS: (process.env.CORS_ORIGINS || 'https://wavcloud.duckdns.org')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};

// These values are in a public repository: anyone could sign in or forge a token.
function configProblems(settings = config) {
  const problems = [];
  if (settings.JWT_SECRET === INSECURE_SECRET) problems.push('JWT_SECRET is not set');
  if (settings.AUTH_PASSWORD === INSECURE_PASSWORD) problems.push('AUTH_PASSWORD is not set');
  return problems;
}

module.exports = { config, configProblems };
