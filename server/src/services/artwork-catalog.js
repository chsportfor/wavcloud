'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const CATALOG_FILENAME = 'artwork-catalog.json';
const USER_AGENT = 'WavCloudServer/1.0 (https://wavcloud.duckdns.org)';
const REQUEST_TIMEOUT_MS = 7000;
const MUSICBRAINZ_INTERVAL_MS = 1100;

function isValidHttpsUrl(value) {
  return typeof value === 'string' && /^https:\/\/\S+$/i.test(value.trim());
}

function makeCatalogKey(category, album) {
  const c = String(category || '').trim();
  const a = String(album || '').trim();
  return c && a ? `${c}///${a}` : '';
}

function normalizeMatchText(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, '');
}

function parseAlbumQuery(albumFolderName) {
  const raw = String(albumFolderName || '').trim();
  if (!raw) return { artist: '', album: '' };
  const parts = raw.split(/\s+-\s+/);
  if (parts.length >= 2) {
    return {
      artist: parts[0].trim(),
      album: parts.slice(1).join(' - ').trim(),
    };
  }
  return { artist: '', album: raw };
}

async function fetchWithTimeout(fetchImpl, url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetchImpl(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function lookupItunesArtwork({ artist, album }, fetchImpl = fetch) {
  const normalizedAlbum = normalizeMatchText(album);
  const normalizedArtist = normalizeMatchText(artist);
  if (!normalizedAlbum) return null;

  const term = artist ? `${artist} ${album}` : album;
  const endpoint =
    `https://itunes.apple.com/search?term=${encodeURIComponent(term)}` +
    '&entity=album&limit=5&country=jp';
  const response = await fetchWithTimeout(fetchImpl, endpoint, {
    headers: { Accept: 'application/json' },
  });
  if (!response || !response.ok) return null;
  const data = await response.json();
  const results = Array.isArray(data?.results) ? data.results : [];

  for (const item of results) {
    if (normalizeMatchText(item?.collectionName) !== normalizedAlbum) continue;
    if (normalizedArtist && normalizeMatchText(item?.artistName) !== normalizedArtist) continue;
    const rawUrl = typeof item?.artworkUrl100 === 'string' ? item.artworkUrl100 : '';
    if (!rawUrl) continue;
    const highResUrl = rawUrl
      .replace(/^http:\/\//i, 'https://')
      .replace(/\/100x100bb(\.[a-z0-9]+)$/i, '/1200x1200bb$1');
    if (isValidHttpsUrl(highResUrl)) return highResUrl;
  }
  return null;
}

async function lookupMusicBrainzArtwork({ artist, album }, fetchImpl = fetch) {
  const normalizedAlbum = normalizeMatchText(album);
  const normalizedArtist = normalizeMatchText(artist);
  if (!normalizedAlbum) return null;

  const query = artist
    ? `releasegroup:"${album}" AND artist:"${artist}"`
    : `releasegroup:"${album}"`;
  const endpoint =
    'https://musicbrainz.org/ws/2/release-group/?query=' +
    encodeURIComponent(query) +
    '&fmt=json&limit=5';
  const response = await fetchWithTimeout(fetchImpl, endpoint, {
    headers: { Accept: 'application/json' },
  });
  if (!response || !response.ok) return null;
  const data = await response.json();
  const groups = Array.isArray(data?.['release-groups']) ? data['release-groups'] : [];

  for (const group of groups) {
    if (Number(group?.score || 0) < 90) continue;
    if (normalizeMatchText(group?.title) !== normalizedAlbum) continue;
    if (normalizedArtist) {
      const credits = Array.isArray(group?.['artist-credit']) ? group['artist-credit'] : [];
      const resultArtist = normalizeMatchText(credits.map((c) => c?.name || '').join(''));
      if (!resultArtist || resultArtist !== normalizedArtist) continue;
    }
    const id = typeof group?.id === 'string' ? group.id.trim() : '';
    if (!id) continue;
    const coverUrl = `https://coverartarchive.org/release-group/${encodeURIComponent(id)}/front-1200`;
    const check = await fetchWithTimeout(fetchImpl, coverUrl, { method: 'HEAD' }).catch(() => null);
    if (check && check.ok) return coverUrl;
  }
  return null;
}

async function findArtworkUrl(albumFolderName, { fetchImpl = fetch, artist: artistHint = '' } = {}) {
  const parsed = parseAlbumQuery(albumFolderName);
  const query = {
    artist: parsed.artist || String(artistHint || '').trim(),
    album: parsed.album,
  };
  if (!query.album) return null;

  try {
    const itunesUrl = await lookupItunesArtwork(query, fetchImpl);
    if (itunesUrl) return itunesUrl;
  } catch {
    // Fall through to MusicBrainz on transient failure.
  }

  try {
    return await lookupMusicBrainzArtwork(query, fetchImpl);
  } catch {
    return null;
  }
}

function createArtworkCatalogService({
  cacheDir = path.resolve('.library-cache'),
  fetchImpl = fetch,
  lookup = findArtworkUrl,
  onError = (error, job) =>
    console.warn(`[Artwork] Lookup failed for ${job.key}: ${error.message}`),
  onResolved = () => {},
} = {}) {
  const filePath = path.join(cacheDir, CATALOG_FILENAME);
  let entries = {};
  let loaded = false;
  let loadPromise = null;
  let writeChain = Promise.resolve();
  let lastLookupAt = 0;

  const queue = [];
  const pendingKeys = new Set();
  let running = false;

  async function ensureLoaded() {
    if (loaded) return;
    if (!loadPromise) {
      loadPromise = (async () => {
        try {
          const parsed = JSON.parse(await fs.readFile(filePath, 'utf8'));
          if (parsed && !Array.isArray(parsed) && typeof parsed === 'object') {
            const clean = {};
            for (const [key, url] of Object.entries(parsed)) {
              if (typeof key === 'string' && isValidHttpsUrl(url)) {
                clean[key] = url.trim();
              }
            }
            entries = clean;
          }
        } catch (error) {
          if (error.code !== 'ENOENT') {
            console.warn('[Artwork] Could not read runtime catalog:', error.message);
          }
        } finally {
          loaded = true;
          loadPromise = null;
        }
      })();
    }
    await loadPromise;
  }

  function persist() {
    const payload = JSON.stringify(entries, null, 2) + '\n';
    writeChain = writeChain
      .catch(() => {})
      .then(async () => {
        await fs.mkdir(cacheDir, { recursive: true });
        const temporary = `${filePath}.${randomUUID()}.tmp`;
        try {
          await fs.writeFile(temporary, payload, { mode: 0o600, flag: 'wx' });
          await fs.rename(temporary, filePath);
        } finally {
          await fs.rm(temporary, { force: true });
        }
      });
    return writeChain;
  }

  async function getAll() {
    await ensureLoaded();
    return { ...entries };
  }

  async function set(category, album, url) {
    const key = makeCatalogKey(category, album);
    if (!key || !isValidHttpsUrl(url)) return false;
    await ensureLoaded();
    const trimmed = url.trim();
    if (entries[key] === trimmed) return true;
    entries[key] = trimmed;
    await persist();
    return true;
  }

  async function drain() {
    if (running) return;
    running = true;
    try {
      while (queue.length > 0) {
        const job = queue.shift();
        try {
          await ensureLoaded();
          if (Object.prototype.hasOwnProperty.call(entries, job.key)) continue;

          const elapsed = Date.now() - lastLookupAt;
          if (lookup === findArtworkUrl && lastLookupAt > 0 && elapsed < MUSICBRAINZ_INTERVAL_MS) {
            await new Promise((resolve) => setTimeout(resolve, MUSICBRAINZ_INTERVAL_MS - elapsed));
          }
          lastLookupAt = Date.now();

          const url = await lookup(job.album, { fetchImpl, artist: job.artist });
          if (isValidHttpsUrl(url)) {
            entries[job.key] = url.trim();
            await persist();
            onResolved({ key: job.key, url: entries[job.key], category: job.category, album: job.album });
          }
        } catch (error) {
          onError(error, job);
        } finally {
          pendingKeys.delete(job.key);
        }
      }
    } finally {
      running = false;
    }
  }

  function enqueueLookup(category, album, { artist = '' } = {}) {
    const key = makeCatalogKey(category, album);
    if (!key) return false;
    if (loaded && Object.prototype.hasOwnProperty.call(entries, key)) return false;
    if (pendingKeys.has(key)) return false;
    pendingKeys.add(key);
    queue.push({ key, category: String(category).trim(), album: String(album).trim(), artist });
    void drain();
    return true;
  }

  return {
    getAll,
    set,
    enqueueLookup,
    get pendingCount() {
      return pendingKeys.size;
    },
  };
}

let defaultService = null;
function getArtworkCatalogService() {
  if (!defaultService) {
    const { config } = require('../config');
    defaultService = createArtworkCatalogService({ cacheDir: config.LIBRARY_CACHE_DIR });
  }
  return defaultService;
}

module.exports = {
  makeCatalogKey,
  normalizeMatchText,
  parseAlbumQuery,
  findArtworkUrl,
  createArtworkCatalogService,
  getArtworkCatalogService,
};
