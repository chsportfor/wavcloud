'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { parseTrackMetadata } = require('../src/services/metadata');

// The smallest FLAC the parser accepts: a stream header and a comment block.
function flac(comments) {
  const info = Buffer.alloc(34);
  info.writeUInt16BE(4096, 0);
  info.writeUInt16BE(4096, 2);
  info.writeBigUInt64BE((44100n << 44n) | (1n << 41n) | (15n << 36n) | 44100n, 10);
  const text = (value) => {
    const data = Buffer.from(value);
    const size = Buffer.alloc(4);
    size.writeUInt32LE(data.length);
    return Buffer.concat([size, data]);
  };
  const count = Buffer.alloc(4);
  count.writeUInt32LE(comments.length);
  const vorbis = Buffer.concat([text('test'), count, ...comments.map(text)]);
  const header = (type, length) => Buffer.from([type, length >> 16, (length >> 8) & 255, length & 255]);
  return Buffer.concat([Buffer.from('fLaC'), header(0, 34), info, header(0x84, vorbis.length), vorbis]);
}

test('a checked artist tag wins over the file name, an ordinary one does not', async () => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'wavcloud-artist-'));
  try {
    const read = async (name, comments) => {
      const file = path.join(folder, name);
      await fs.writeFile(file, flac(comments));
      return parseTrackMetadata(file);
    };
    const ordinary = await read('01 Pure 100_ - Emerge.flac', ['ARTIST=Other', 'TITLE=Emerge']);
    assert.equal(ordinary.artist, 'Pure 100_');
    const checked = await read('02 Pure 100_ - Emerge.flac', ['ARTIST=Other', 'WAVCLOUD_ARTIST=Pure 100%', 'TITLE=Emerge']);
    assert.equal(checked.artist, 'Pure 100%');
    assert.equal(checked.title, 'Emerge');
    assert.equal((await read('03 A - B.flac', ['WAVCLOUD_ARTIST= '])).artist, 'A');
  } finally {
    await fs.rm(folder, { recursive: true, force: true });
  }
});
