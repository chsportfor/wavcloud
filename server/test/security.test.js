'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const fastify = require('fastify');
const jwt = require('jsonwebtoken');
const { config, configProblems } = require('../dist/config');
const { createLoginLimiter } = require('../dist/utils/login-limiter');
const { serializeRequest } = require('../dist/utils/log-redaction');

const DAY = 24 * 60 * 60;

async function withSettings(settings, action) {
  const previous = { ...config };
  Object.assign(config, settings);
  try { await action(); } finally { Object.assign(config, previous); }
}
async function authApp() {
  const app = fastify();
  await app.register(require('../dist/routes/auth').default);
  return app;
}
const settings = { JWT_SECRET: 'unit-test-secret', AUTH_USERNAME: 'Owner', AUTH_PASSWORD: 'owner-pass',
  AUTH_TEST_USERNAME: 'guest', AUTH_TEST_PASSWORD: '' };

test('public default credentials are reported before the server starts', () => {
  assert.deepEqual(configProblems({ JWT_SECRET: 'x', AUTH_PASSWORD: 'y' }), []);
  assert.equal(configProblems({ JWT_SECRET: 'change-this-to-a-random-string', AUTH_PASSWORD: 'changeme' }).length, 2);
});

test('tokens in media URLs never reach request logs', async () => {
  let output = '';
  const app = fastify({ logger: { serializers: { req: serializeRequest }, stream: { write: line => { output += line; } } } });
  app.get('/api/stream/:id', async () => 'ok');
  await app.inject('/api/stream/song?a=1&token=SECRET.TOKEN&b=2');
  await app.close();
  assert.match(output, /\/api\/stream\/song\?a=1&token=\[redacted\]&b=2/);
  assert.doesNotMatch(output, /SECRET/);
});

test('logins issue renewable 90-day tokens and an unset test password disables that account', async () => {
  await withSettings({ ...settings, SESSION_DAYS: 90, REJECT_LEGACY_TOKENS: false }, async () => {
    const app = await authApp();
    const login = payload => app.inject({ method: 'POST', url: '/login', payload });
    assert.equal((await login({ username: 'guest', password: 'test1234' })).statusCode, 401);
    const { token } = (await login({ username: 'owner', password: 'owner-pass' })).json();
    const decoded = jwt.decode(token);
    assert.equal(decoded.username, 'Owner');
    assert.equal(decoded.exp - decoded.iat, 90 * DAY);

    const legacy = jwt.sign({ username: 'Owner' }, config.JWT_SECRET, { expiresIn: '3650d' });
    const refresh = value => app.inject({ method: 'POST', url: '/refresh', headers: { authorization: `Bearer ${value}` } });
    const renewed = await refresh(legacy);
    assert.equal(renewed.statusCode, 200);
    assert.equal(renewed.json().username, 'Owner');
    const next = jwt.decode(renewed.json().token);
    assert.equal(next.exp - next.iat, 90 * DAY);
    config.REJECT_LEGACY_TOKENS = true;
    assert.equal((await refresh(legacy)).statusCode, 401);
    assert.equal((await refresh(token)).statusCode, 200);
    await app.close();
  });
});

test('repeated failed logins are limited per address and expire', async () => {
  let time = 0;
  const limiter = createLoginLimiter({ maxFailures: 2, windowMs: 10000, now: () => time });
  limiter.fail('a');
  assert.equal(limiter.retryAfterSeconds('a'), 0);
  limiter.fail('a');
  assert.equal(limiter.retryAfterSeconds('a'), 10);
  assert.equal(limiter.retryAfterSeconds('b'), 0);
  time = 10000;
  assert.equal(limiter.retryAfterSeconds('a'), 0);

  await withSettings(settings, async () => {
    const app = await authApp();
    const login = (password, remoteAddress) => app.inject({ method: 'POST', url: '/login', remoteAddress, payload: { username: 'Owner', password } });
    for (let attempt = 0; attempt < 10; attempt++) assert.equal((await login('bad', '10.0.0.1')).statusCode, 401);
    const limited = await login('owner-pass', '10.0.0.1');
    assert.equal(limited.statusCode, 429);
    assert.ok(Number(limited.headers['retry-after']) > 0);
    assert.equal((await login('owner-pass', '10.0.0.2')).statusCode, 200);
    await app.close();
  });
});

test('playlists are private per account and reject stale or invalid writes', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'wavcloud-playlists-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  await withSettings({ ...settings, USER_DATA_DIR: directory }, async () => {
    const app = fastify();
    await app.register(require('../dist/routes/playlists').default);
    const headers = username => ({ authorization: `Bearer ${jwt.sign({ username }, config.JWT_SECRET, { expiresIn: '1h' })}` });
    const get = async username => (await app.inject({ url: '/', headers: headers(username) })).json();
    const put = (payload, username = 'Owner') => app.inject({ method: 'PUT', url: '/', headers: headers(username), payload });
    assert.equal((await app.inject('/')).statusCode, 401);
    assert.deepEqual(await get('Owner'), { revision: 0, playlists: [] });
    const first = [{ name: ' 밤 ', trackIds: ['a', 'a', 'b'] }];
    const results = await Promise.all([put({ baseRevision: 0, playlists: first }), put({ baseRevision: 0, playlists: [] })]);
    assert.deepEqual(results.map(result => result.statusCode), [200, 409]);
    const saved = { revision: 1, playlists: [{ name: '밤', trackIds: ['a', 'b'] }] };
    assert.deepEqual(results[1].json(), saved);
    assert.deepEqual(await get('Owner'), saved);
    assert.deepEqual(await get('guest'), { revision: 0, playlists: [] });
    for (const playlists of [null, [{ name: '', trackIds: [] }], [{ name: 'x', trackIds: [1] }],
      [{ name: 'x', trackIds: [] }, { name: 'x', trackIds: [] }]]) {
      assert.equal((await put({ baseRevision: 1, playlists })).statusCode, 400);
    }
    assert.equal((await put({ baseRevision: -1, playlists: [] })).statusCode, 400);
    const [file] = await fs.readdir(directory);
    await fs.writeFile(path.join(directory, file), '{broken');
    assert.equal((await app.inject({ url: '/', headers: headers('Owner') })).statusCode, 500);
    assert.equal((await put({ baseRevision: 0, playlists: [] })).statusCode, 500, 'a damaged file must not be overwritten');
    await app.close();
  });
});
