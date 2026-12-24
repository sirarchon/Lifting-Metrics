// Draws the home screen icon, a loaded barbell, and writes it at each size.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const BACK = [0xee, 0x4f, 0x12];
const INK = [0x16, 0x19, 0x1a];
// x, y, width, height as parts of the whole
const SHAPES = [
  [0.14, 0.47, 0.72, 0.06],
  [0.29, 0.27, 0.09, 0.46], [0.62, 0.27, 0.09, 0.46],
  [0.20, 0.35, 0.065, 0.30], [0.735, 0.35, 0.065, 0.30],
];

function png(size) {
  const boxes = SHAPES.map(([x, y, w, h]) => [x, y, x + w, y + h].map((v) => Math.round(v * size)));
  const rows = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ink = boxes.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b);
      rows.set(ink ? INK : BACK, y * (size * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [length, crc] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [180, 192, 512]) {
  writeFileSync(fileURLToPath(new URL(`../icons/icon-${size}.png`, import.meta.url)), png(size));
}
