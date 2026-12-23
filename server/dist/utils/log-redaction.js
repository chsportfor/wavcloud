'use strict';

// Media elements cannot send an Authorization header, so their URLs carry the token.
function redactUrl(url) {
  return String(url || '').replace(/([?&]token=)[^&#]*/gi, '$1[redacted]');
}

function serializeRequest(request) {
  return {
    method: request.method,
    url: redactUrl(request.url),
    hostname: request.hostname,
    remoteAddress: request.ip,
  };
}

module.exports = { redactUrl, serializeRequest };
