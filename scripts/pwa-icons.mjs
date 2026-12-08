import { deflateSync } from "node:zlib";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buffer) {
  let n = 0xffffffff;
  for (const b of buffer) n = table[(n ^ b) & 255] ^ (n >>> 8);
  return (n ^ 0xffffffff) >>> 0;
}
function chunk(name, data) {
  const type = Buffer.from(name),
    length = Buffer.alloc(4),
    checksum = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  checksum.writeUInt32BE(crc(Buffer.concat([type, data])));
  return Buffer.concat([length, type, data, checksum]);
}
function polygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i],
      [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const letter = [
  [0.31, 0.29],
  [0.46, 0.29],
  [0.455, 0.32],
  [0.409, 0.324],
  [0.35, 0.65],
  [0.48, 0.65],
  [0.51, 0.59],
  [0.54, 0.59],
  [0.52, 0.71],
  [0.245, 0.71],
  [0.25, 0.68],
  [0.29, 0.674],
  [0.349, 0.324],
  [0.304, 0.32],
];
export function iconPng(size, maskable = false) {
  if (![180, 192, 512].includes(size)) throw Error("Unsupported icon size");
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / size,
        py = (y + 0.5) / size,
        r = 0.2,
        dx = Math.max(r - px, 0, px - (1 - r)),
        dy = Math.max(r - py, 0, py - (1 - r));
      const opaque = maskable || dx * dx + dy * dy <= r * r;
      const ink = polygon(px, py, letter) || Math.hypot(px - 0.63, py - 0.674) < 0.038;
      const color = ink ? [243, 233, 222] : [38, 35, 49];
      const i = y * (size * 4 + 1) + 1 + x * 4;
      raw[i] = color[0];
      raw[i + 1] = color[1];
      raw[i + 2] = color[2];
      raw[i + 3] = opaque ? 255 : 0;
    }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
export async function generateIcons(directory) {
  await Promise.all(
    [
      [192, "icon-192.png", false],
      [512, "icon-512.png", false],
      [512, "icon-maskable.png", true],
      [180, "apple-touch-icon.png", true],
    ].map(([size, file, maskable]) => writeFile(join(directory, file), iconPng(size, maskable))),
  );
}
