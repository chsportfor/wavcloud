'use strict';

// Counts failed logins per address. Successful logins clear the count.
function createLoginLimiter({
  maxFailures = 10,
  windowMs = 15 * 60 * 1000,
  maxEntries = 10000,
  now = Date.now,
} = {}) {
  const failures = new Map();
  const current = (key) => {
    const entry = failures.get(key);
    if (entry && entry.resetAt <= now()) {
      failures.delete(key);
      return null;
    }
    return entry || null;
  };
  return {
    retryAfterSeconds(key) {
      const entry = current(key);
      if (!entry || entry.count < maxFailures) return 0;
      return Math.max(1, Math.ceil((entry.resetAt - now()) / 1000));
    },
    fail(key) {
      const entry = current(key);
      if (entry) {
        entry.count++;
        return;
      }
      if (failures.size >= maxEntries) failures.delete(failures.keys().next().value);
      failures.set(key, { count: 1, resetAt: now() + windowMs });
    },
    succeed(key) {
      failures.delete(key);
    },
  };
}

module.exports = { createLoginLimiter };
