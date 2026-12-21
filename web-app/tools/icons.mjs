import { deflateSync } from 'node:zlib';

// Rasterize the WavCloud cloud-dark waveform icon without a build dependency.
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const tag = Buffer.from(type);
  const size = Buffer.alloc(4), crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, data])));
  return Buffer.concat([size, tag, data, crc]);
}
function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}
export function createIcon(size) {
  const rows = Buffer.alloc((size * 3 + 1) * size);
  const bars = [[128, 232, 280], [192, 188, 324], [256, 140, 372], [320, 188, 324], [384, 232, 280]];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) * 512 / size, py = (y + 0.5) * 512 / size;
      const bgT = Math.min(1, Math.max(0, (px + py) / 1024));
      const wave = bars.some(([bx, top, bottom]) => {
        const closest = Math.max(top, Math.min(bottom, py));
        return (px - bx) ** 2 + (py - closest) ** 2 <= 16 ** 2;
      });
      const offset = y * (size * 3 + 1) + 1 + x * 3;
      if (wave) {
        const wt = Math.min(1, Math.max(0, (px - 128 + py - 128) / 512));
        rows.set([lerp(90, 10, wt), lerp(200, 132, wt), lerp(250, 255, wt)], offset);
      } else {
        rows.set([lerp(12, 21, bgT), lerp(19, 34, bgT), lerp(34, 56, bgT)], offset);
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
