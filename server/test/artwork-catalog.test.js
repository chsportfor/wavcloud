'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {
  parseAlbumQuery,
  findArtworkUrl,
  createArtworkCatalogService,
} = require('../dist/services/artwork-catalog');

async function withDirectory(action) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'wavcloud-artwork-'));
  try {
    await action(directory);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
}

test('parseAlbumQuery splits Artist - Album folder names', () => {
  assert.deepEqual(parseAlbumQuery('ARForest - The Umbra'), {
    artist: 'ARForest',
    album: 'The Umbra',
  });
  assert.deepEqual(parseAlbumQuery('V LIBERTY'), {
    artist: '',
    album: 'V LIBERTY',
  });
  assert.deepEqual(parseAlbumQuery('Artist - Part 1 - Deluxe'), {
    artist: 'Artist',
    album: 'Part 1 - Deluxe',
  });
});

test('findArtworkUrl prefers exact iTunes match and upgrades resolution', async () => {
  const url = await findArtworkUrl('ARForest - The Umbra', {
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({
        results: [
          {
            artistName: 'ARForest',
            collectionName: 'The Umbra',
            artworkUrl100: 'http://is1-ssl.mzstatic.com/image/thumb/x/100x100bb.jpg',
          },
        ],
      }),
    }),
  });
  assert.equal(url, 'https://is1-ssl.mzstatic.com/image/thumb/x/1200x1200bb.jpg');
});

test('findArtworkUrl falls back to MusicBrainz + Cover Art Archive on iTunes miss', async () => {
  const url = await findArtworkUrl('Cosmograph - WE ALIVE', {
    fetchImpl: async (target, options) => {
      if (target.startsWith('https://itunes.apple.com/')) {
        return { ok: true, json: async () => ({ results: [] }) };
      }
      if (target.startsWith('https://musicbrainz.org/')) {
        return {
          ok: true,
          json: async () => ({
            'release-groups': [
              {
                id: 'rg-123',
                score: 98,
                title: 'WE ALIVE',
                'artist-credit': [{ name: 'Cosmograph' }],
              },
            ],
          }),
        };
      }
      if (target === 'https://coverartarchive.org/release-group/rg-123/front-1200' && options.method === 'HEAD') {
        return { ok: true };
      }
      return { ok: false };
    },
  });
  assert.equal(url, 'https://coverartarchive.org/release-group/rg-123/front-1200');
});

test('findArtworkUrl ignores mismatched or low-score results', async () => {
  const url = await findArtworkUrl('EmoCosine - DEBUT!', {
    fetchImpl: async (target) => {
      if (target.startsWith('https://itunes.apple.com/')) {
        return {
          ok: true,
          json: async () => ({
            results: [
              {
                artistName: 'Someone Else',
                collectionName: 'DEBUT!',
                artworkUrl100: 'https://example.com/100x100bb.jpg',
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          'release-groups': [
            { id: 'rg-low', score: 60, title: 'DEBUT!', 'artist-credit': [{ name: 'EmoCosine' }] },
          ],
        }),
      };
    },
  });
  assert.equal(url, null);
});

test('createArtworkCatalogService deduplicates lookups, validates HTTPS, and persists', async () => {
  await withDirectory(async (directory) => {
    let calls = 0;
    let finish;
    const done = new Promise((resolve) => { finish = resolve; });

    const service = createArtworkCatalogService({
      cacheDir: directory,
      lookup: async () => {
        calls++;
        return 'https://example.test/cover-1200.jpg';
      },
      onResolved: () => finish(),
    });

    assert.equal(await service.set('Cat', 'Unsafe', 'http://insecure.test/a.jpg'), false);
    assert.equal(service.enqueueLookup('동인 음악 Album', 'ARForest - The Umbra'), true);
    assert.equal(service.enqueueLookup('동인 음악 Album', 'ARForest - The Umbra'), false);
    await done;
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(calls, 1);
    assert.equal(service.pendingCount, 0);
    assert.deepEqual(await service.getAll(), {
      '동인 음악 Album///ARForest - The Umbra': 'https://example.test/cover-1200.jpg',
    });

    // Already persisted -> subsequent enqueue is skipped
    assert.equal(service.enqueueLookup('동인 음악 Album', 'ARForest - The Umbra'), false);

    // Reloaded instance sees saved entry
    const reloaded = createArtworkCatalogService({ cacheDir: directory });
    assert.deepEqual(await reloaded.getAll(), {
      '동인 음악 Album///ARForest - The Umbra': 'https://example.test/cover-1200.jpg',
    });
  });
});
