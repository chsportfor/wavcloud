'use strict';

exports.default = playlistRoutes;
const authModule = require('../middleware/auth');
const { config } = require('../config');
const { createPlaylistStore } = require('../services/playlist-store');

async function playlistRoutes(fastify) {
  const store = createPlaylistStore(config.USER_DATA_DIR);
  fastify.addHook('preHandler', authModule.authMiddleware);

  fastify.get('/', async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    return reply.send(await store.read(request.user.username));
  });

  // The client sends the revision it last merged. A mismatch returns the newer
  // lists so the client can merge again instead of overwriting another device.
  fastify.put('/', { bodyLimit: 8 * 1024 * 1024 }, async (request, reply) => {
    const { baseRevision, playlists } = request.body || {};
    if (!Number.isSafeInteger(baseRevision) || baseRevision < 0) {
      return reply.status(400).send({ error: 'Invalid playlist revision' });
    }
    let result;
    try {
      result = await store.write(request.user.username, baseRevision, playlists);
    } catch (error) {
      if (error.statusCode === 400) return reply.status(400).send({ error: error.message });
      throw error;
    }
    const { conflict, ...saved } = result;
    reply.header('Cache-Control', 'no-store');
    return reply.status(conflict ? 409 : 200).send(saved);
  });
}
