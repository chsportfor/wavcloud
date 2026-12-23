'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');

const LIMITS = { playlists: 500, tracks: 10000, name: 200, id: 64 };

function invalid(message) {
  return Object.assign(new Error(message), { statusCode: 400 });
}

function normalizePlaylists(value) {
  if (!Array.isArray(value) || value.length > LIMITS.playlists) throw invalid('Invalid playlists');
  const names = new Set();
  return value.map((playlist) => {
    const name = typeof playlist?.name === 'string' ? playlist.name.trim() : '';
    if (!name || name.length > LIMITS.name || names.has(name)) throw invalid('Invalid playlist name');
    names.add(name);
    const { trackIds } = playlist;
    if (
      !Array.isArray(trackIds) ||
      trackIds.length > LIMITS.tracks ||
      !trackIds.every((id) => typeof id === 'string' && id && id.length <= LIMITS.id)
    ) {
      throw invalid('Invalid playlist tracks');
    }
    return { name, trackIds: [...new Set(trackIds)] };
  });
}

function createPlaylistStore(directory) {
  const writes = new Map();
  const fileFor = (username) =>
    path.join(directory, `playlists-${createHash('sha256').update(username).digest('hex')}.json`);

  async function read(username) {
    let text;
    try {
      text = await fs.readFile(fileFor(username), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return { revision: 0, playlists: [] };
      throw error;
    }
    // A damaged file is an error: treating it as empty would erase every device's lists.
    const saved = JSON.parse(text);
    if (!Number.isSafeInteger(saved.revision) || saved.revision < 1) {
      throw new Error('Invalid playlist file');
    }
    return { revision: saved.revision, playlists: normalizePlaylists(saved.playlists) };
  }

  async function replace(username, baseRevision, playlists) {
    const current = await read(username);
    if (current.revision !== baseRevision) return { conflict: true, ...current };
    const next = { revision: current.revision + 1, playlists };
    await fs.mkdir(directory, { recursive: true });
    const file = fileFor(username);
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
      await fs.rename(temporary, file);
    } finally {
      await fs.rm(temporary, { force: true });
    }
    return { conflict: false, ...next };
  }

  return {
    read,
    // Writes for one account run in order, so two devices cannot both pass the revision check.
    write(username, baseRevision, value) {
      const playlists = normalizePlaylists(value);
      const task = (writes.get(username) || Promise.resolve())
        .catch(() => {})
        .then(() => replace(username, baseRevision, playlists));
      writes.set(username, task);
      const cleanup = () => {
        if (writes.get(username) === task) writes.delete(username);
      };
      task.then(cleanup, cleanup);
      return task;
    },
  };
}

module.exports = { createPlaylistStore, normalizePlaylists };
