const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = (name) => fs.readFileSync(`android-app/web-src/scripts/${name}.js`, 'utf8');
const plain = (value) => JSON.parse(JSON.stringify(value));
const list = (name, ...trackIds) => ({ name, trackIds });

// Each device has its own storage; every device shares one server.
const server = { revision: 0, playlists: [], puts: 0 };
function device(account, stored = {}) {
  const storage = new Map(Object.entries(stored));
  const timers = [];
  const context = {
    console: { warn() {} },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, String(value)),
    },
    window: { addEventListener() {} },
    document: { addEventListener() {}, visibilityState: 'visible' },
    setTimeout: (callback) => timers.push(callback),
    clearTimeout() {},
    w: {
      account: () => account,
      refreshSession: async () => false,
      async requestJson(path, options) {
        assert.equal(path, '/api/playlists');
        if (context.offline) throw new Error('offline');
        if (options.method !== 'PUT') return plain({ revision: server.revision, playlists: server.playlists });
        await context.beforePut?.();
        const body = JSON.parse(options.body);
        if (body.baseRevision !== server.revision) throw Object.assign(new Error('conflict'), { status: 409 });
        server.puts++;
        server.revision++;
        server.playlists = body.playlists;
        return plain({ revision: server.revision, playlists: server.playlists });
      },
    },
  };
  vm.createContext(context);
  vm.runInContext(`${read('library-data')}\n${read('playlist-sync')}`, context);
  const library = {
    tracks: [], playlists: context.uiLoadPlaylists(), currentMenuTab: 'playlists', renders: 0,
    render() { this.renders++; },
    savePlaylists() {
      context.localStorage.setItem(context.uiPlaylistKey(), JSON.stringify(this.playlists));
    },
  };
  return { context, library, storage, timers, sync: () => context.uiSyncPlaylists(library), names: () => plain(library.playlists) };
}

(async () => {
  const merge = device('x').context.uiMergePlaylists;
  const base = [list('A', '1', '2'), list('B', '3')];
  assert.deepEqual(plain(merge(base, base, [list('A', '1')])), [list('A', '1')], 'remote edits and deletions apply');
  assert.deepEqual(plain(merge(base, [list('A', '2', '1')], base)), [list('A', '2', '1')], 'local order and deletion apply');
  assert.deepEqual(
    plain(merge([list('A', '1', '2')], [list('A', '2', '9')], [list('A', '1', '2', '7')])),
    [list('A', '2', '7', '9')], 'both additions stay and the removed song stays removed');
  assert.deepEqual(plain(merge([list('A', '1')], [], [list('A', '1', '2')])), [list('A', '1', '2')], 'an edit wins over a deletion');

  const phone = device('Owner', { cm_playlists: JSON.stringify([list('폰', '1')]) });
  const pc = device('Owner', { cm_playlists: JSON.stringify([list('PC', '2')]) });
  await phone.sync();
  await pc.sync();
  await phone.sync();
  assert.deepEqual(phone.names(), [list('폰', '1'), list('PC', '2')]);
  assert.deepEqual(pc.names(), phone.names());
  const puts = server.puts;
  await pc.sync();
  assert.equal(server.puts, puts, 'an unchanged library must not be uploaded again');

  // Another account on the same device must not see or upload the first account's lists.
  const guest = device('guest', Object.fromEntries(phone.storage));
  assert.deepEqual(guest.names(), []);
  assert.equal(phone.storage.get('cm_playlists_owner'), 'Owner');

  // Edits during a request and a competing device both survive.
  const held = phone.library.playlists[0];
  held.trackIds.push('3');
  let raced = false;
  phone.context.beforePut = () => {
    if (raced) return;
    raced = true;
    held.trackIds.push('4');
    server.revision++;
    server.playlists = [list('폰', '1', '8'), list('PC', '2')];
  };
  await phone.sync();
  assert.deepEqual(phone.names()[0], list('폰', '1', '8', '3', '4'));
  assert.equal(phone.library.playlists[0], held, 'an open sheet keeps editing the live playlist');

  phone.context.offline = true;
  phone.library.playlists = phone.library.playlists.filter((item) => item.name !== 'PC');
  phone.library.savePlaylists();
  await phone.sync();
  phone.context.offline = false;
  await phone.sync();
  await pc.sync();
  assert.deepEqual(pc.names().map((item) => item.name), ['폰'], 'an offline deletion reaches other devices');

  server.revision = 0;
  server.playlists = [];
  await pc.sync();
  assert.equal(pc.names().length, 1, 'a reset server copy must not erase device playlists');
  assert.equal(server.playlists.length, 1);

  pc.library.playlists = [list('변환', 'wav-id', 'flac-id', 'gone')];
  pc.library.tracks = [{ id: 'flac-id', previousIds: ['wav-id'] }, { id: 'new', previousIds: ['old'] }];
  assert.equal(pc.context.uiRepairPlaylistIds(pc.library), true);
  assert.deepEqual(pc.names(), [list('변환', 'flac-id', 'gone')]);
  assert.equal(pc.context.uiRepairPlaylistIds(pc.library), false);

  // Album saving: one at a time, cancellable, and stops after repeated failures.
  const saved = [], notices = [];
  const batch = {
    console: { warn() {} }, P: (message) => notices.push(message),
    uiButton: (text, cls, click) => ({ click, isConnected: true, setAttribute() {} }),
    A: { isTrackCached: async (id) => id === 'cached', downloadTrack: async ({ id }) => { if (id.startsWith('bad')) throw new Error('full'); saved.push(id); } },
  };
  vm.createContext(batch);
  vm.runInContext(`${read('album-offline')}\nglobalThis.batch = uiOfflineBatch;`, batch);
  const tracks = (...ids) => ids.map((id) => ({ id }));
  await batch.uiSaveTracksOffline('k', tracks('cached', 'a', 'b'));
  assert.deepEqual(saved, ['a', 'b']);
  assert.match(notices.at(-1), /3곡을 오프라인으로/);
  await batch.uiSaveTracksOffline('k', tracks('bad1', 'bad2', 'bad3', 'never'));
  assert.equal(saved.includes('never'), false);
  assert.match(notices.at(-1), /중단/);
  const button = batch.uiOfflineAllButton(tracks('c', 'd', 'e'));
  assert.equal(button.textContent, '모두 저장');
  button.click();
  button.click();
  assert.equal(button.textContent, '멈추는 중…');
  await new Promise(setImmediate);
  assert.equal(batch.batch.job, null);
  assert.equal(saved.includes('d'), false, 'cancelling stops before the next song');
  console.log('PASS: playlist merging, account separation, conflicts, offline edits and album saving');
})().catch((error) => { console.error(error); process.exitCode = 1; });
