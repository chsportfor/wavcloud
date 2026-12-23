// Playlists stay usable offline. The server copy is merged with the last copy this
// device saw, so edits and deletions made on different devices are both kept.
const uiSamePlaylists = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const uiCopyPlaylists = (playlists) =>
  playlists.map(({ name, trackIds }) => ({ name, trackIds: [...trackIds] }));

function uiMergePlaylists(base, local, remote) {
  const index = (playlists) => new Map(playlists.map((item) => [item.name, item.trackIds]));
  const before = index(base),
    mine = index(local),
    theirs = index(remote);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const merged = [];
  for (const name of new Set([...theirs.keys(), ...mine.keys()])) {
    const old = before.get(name),
      here = mine.get(name),
      there = theirs.get(name);
    let trackIds;
    if (same(here, old)) trackIds = there;
    else if (same(there, old)) trackIds = here;
    else if (!here || !there) trackIds = here || there; // An edit wins over a deletion.
    else {
      const removed = new Set((old || []).filter((id) => !here.includes(id)));
      const known = new Set([...(old || []), ...there]);
      trackIds = [
        ...there.filter((id) => !removed.has(id)),
        ...here.filter((id) => !known.has(id)),
      ];
    }
    if (trackIds) merged.push({ name, trackIds: [...trackIds] });
  }
  return merged;
}

function uiReadPlaylistSync(account) {
  try {
    const saved = JSON.parse(localStorage.getItem(`cm_playlists_sync:${account}`));
    if (Number.isSafeInteger(saved?.revision) && Array.isArray(saved.playlists)) return saved;
  } catch {
    /* A damaged record only means the next merge keeps everything. */
  }
  return { revision: 0, playlists: [] };
}

// Keep playlist objects: an open sheet may still hold one of them.
function uiAdoptPlaylists(library, playlists) {
  const existing = new Map(library.playlists.map((item) => [item.name, item]));
  library.playlists = playlists.map(({ name, trackIds }) =>
    Object.assign(existing.get(name) || { name }, { trackIds: [...trackIds] }),
  );
}

async function uiExchangePlaylists(library, account) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await w.requestJson('/api/playlists', { cache: 'no-store' });
    if (w.account() !== account) return;
    const saved = uiReadPlaylistSync(account);
    // A lower revision means the server copy was reset: never read that as deletions.
    const base = remote.revision < saved.revision ? [] : saved.playlists;
    const sent = uiCopyPlaylists(library.playlists);
    const merged = uiMergePlaylists(base, sent, remote.playlists);
    let result = remote;
    if (!uiSamePlaylists(merged, remote.playlists)) {
      try {
        result = await w.requestJson('/api/playlists', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ baseRevision: remote.revision, playlists: merged }),
        });
      } catch (error) {
        if (error.status === 409) continue;
        throw error;
      }
      if (w.account() !== account) return;
    }
    // Include edits made on this device while the request was running.
    const current = uiCopyPlaylists(library.playlists);
    const next = uiMergePlaylists(sent, current, result.playlists);
    uiAdoptPlaylists(library, next);
    localStorage.setItem(uiPlaylistKey(), JSON.stringify(next));
    localStorage.setItem(
      `cm_playlists_sync:${account}`,
      JSON.stringify({ revision: result.revision, playlists: result.playlists }),
    );
    if (!uiSamePlaylists(current, next) && library.currentMenuTab === 'playlists') library.render();
    if (!uiSamePlaylists(next, result.playlists)) uiSchedulePlaylistSync(library);
    return;
  }
}

function uiSyncPlaylists(library) {
  if (library.playlistSync) {
    library.playlistSyncAgain = true;
    return library.playlistSync;
  }
  const account = w.account();
  if (!account) return Promise.resolve();
  library.playlistSync = uiExchangePlaylists(library, account)
    .catch((error) => console.warn('[Playlists] Sync will be retried:', error.message))
    .finally(() => {
      library.playlistSync = null;
      if (library.playlistSyncAgain) {
        library.playlistSyncAgain = false;
        uiSchedulePlaylistSync(library);
      }
    });
  return library.playlistSync;
}

function uiSchedulePlaylistSync(library) {
  clearTimeout(library.playlistSyncTimer);
  library.playlistSyncTimer = setTimeout(() => uiSyncPlaylists(library), 800);
}

// Songs converted from WAV used to get a new ID and drop out of playlists.
function uiRepairPlaylistIds(library) {
  const current = new Set(library.tracks.map((track) => track.id));
  const renamed = new Map();
  for (const track of library.tracks) {
    for (const id of track.previousIds || []) if (!current.has(id)) renamed.set(id, track.id);
  }
  let changed = false;
  for (const playlist of library.playlists) {
    if (!playlist.trackIds.some((id) => renamed.has(id))) continue;
    playlist.trackIds = [...new Set(playlist.trackIds.map((id) => renamed.get(id) || id))];
    changed = true;
  }
  return changed;
}

function uiLibraryLoaded(library) {
  if (uiRepairPlaylistIds(library)) library.savePlaylists();
  if (!library.playlistSyncReady) {
    library.playlistSyncReady = true;
    window.addEventListener('online', () => uiSyncPlaylists(library));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') uiSyncPlaylists(library);
    });
  }
  void uiSyncPlaylists(library);
  void w.refreshSession();
}
