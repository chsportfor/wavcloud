'use strict';

exports.default = authRoutes;
const jsonwebtokenModule = require('jsonwebtoken');
const configModule = require('../config');
const authModule = require('../middleware/auth');
const { createHash, timingSafeEqual } = require('node:crypto');
const { validCredentials } = require('../utils/request-validation');
const { createLoginLimiter } = require('../utils/login-limiter');

const digest = (value) => createHash('sha256').update(value).digest();
const matches = (value, expected) =>
  expected !== '' && timingSafeEqual(digest(value), digest(expected));
const issueToken = (username) =>
  jsonwebtokenModule.sign({ username }, configModule.config.JWT_SECRET, {
    expiresIn: `${configModule.config.SESSION_DAYS}d`,
  });

async function authRoutes(fastify) {
  const limiter = createLoginLimiter();
  fastify.post('/login', async (request, reply) => {
    if (!validCredentials(request.body)) {
      return reply.status(400).send({ error: 'Username and password are required' });
    }
    const retryAfter = limiter.retryAfterSeconds(request.ip);
    if (retryAfter) {
      return reply
        .header('Retry-After', String(retryAfter))
        .status(429)
        .send({ error: '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.' });
    }
    const { username, password } = request.body;
    const checkUsername = username.toLowerCase();
    const isValidAdmin =
      checkUsername === configModule.config.AUTH_USERNAME.toLowerCase() &&
      matches(password, configModule.config.AUTH_PASSWORD);
    const isValidTest =
      checkUsername === configModule.config.AUTH_TEST_USERNAME.toLowerCase() &&
      matches(password, configModule.config.AUTH_TEST_PASSWORD);
    if (!isValidAdmin && !isValidTest) {
      limiter.fail(request.ip);
      return reply.status(401).send({ error: 'Invalid credentials' });
    }
    const normalizedUsername = isValidAdmin
      ? configModule.config.AUTH_USERNAME
      : configModule.config.AUTH_TEST_USERNAME;
    limiter.succeed(request.ip);
    fastify.log.info(`User ${normalizedUsername} logged in successfully`);
    return reply.send({ token: issueToken(normalizedUsername) });
  });
  // Apps exchange their token while it is still valid, so regular use never signs out.
  fastify.post('/refresh', { preHandler: [authModule.authMiddleware] }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const { username } = request.user;
    return reply.send({ token: issueToken(username), username });
  });
  fastify.get('/verify', { preHandler: [authModule.authMiddleware] }, async (request, reply) => {
    const user = request.user;
    return reply.send({ valid: true, username: user.username });
  });
}
