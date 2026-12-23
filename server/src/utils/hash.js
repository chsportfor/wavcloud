'use strict';
const { createHash } = require('node:crypto');

const WAV = /\.wav$/i;

function generateFileId(filePath) {
  return createHash('sha256').update(filePath).digest('hex').substring(0, 12);
}

// A WAV is replaced by a FLAC with the same name. Giving it that FLAC's ID from
// the start keeps playlists, queues and offline files valid after conversion.
function generateId(filePath) {
  return generateFileId(filePath.replace(WAV, '.flac'));
}

// IDs this file had before WAV and FLAC shared one, so clients can repair playlists.
function previousIds(filePath) {
  if (WAV.test(filePath)) return [generateFileId(filePath)];
  if (!filePath.endsWith('.flac')) return [];
  const stem = filePath.slice(0, -'.flac'.length);
  return [generateFileId(`${stem}.wav`), generateFileId(`${stem}.WAV`)];
}

module.exports = { generateId, generateFileId, previousIds };
