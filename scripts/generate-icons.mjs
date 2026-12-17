import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BUILD_DIR = path.resolve('build');
fs.mkdirSync(BUILD_DIR, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(size, rgba) {
  const rawScanlines = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    rawScanlines[rowStart] = 0;
    rgba.copy(rawScanlines, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodeIco(pngBuffers) {
  // pngBuffers: Array<{ size: number, buf: Buffer }>
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO type
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(count * 16);
  let offset = 6 + count * 16;
  for (let i = 0; i < count; i++) {
    const { size, buf } = pngBuffers[i];
    const entryOffset = i * 16;
    dir[entryOffset] = size >= 256 ? 0 : size;
    dir[entryOffset + 1] = size >= 256 ? 0 : size;
    dir[entryOffset + 2] = 0; // palette
    dir[entryOffset + 3] = 0; // reserved
    dir.writeUInt16LE(1, entryOffset + 4); // planes
    dir.writeUInt16LE(32, entryOffset + 6); // bpp
    dir.writeUInt32LE(buf.length, entryOffset + 8);
    dir.writeUInt32LE(offset, entryOffset + 12);
    offset += buf.length;
  }

  return Buffer.concat([header, dir, ...pngBuffers.map((p) => p.buf)]);
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// Signed distance to a rounded box centered at (0,0) with half-extents (bx, by) and corner radius r
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  const outX = Math.max(qx, 0);
  const outY = Math.max(qy, 0);
  return Math.hypot(outX, outY) + Math.min(Math.max(qx, qy), 0) - r;
}

// Signed distance to a rounded line segment from (ax, ay) to (bx, by) with radius r
function sdCapsule(px, py, ax, ay, bx, by, r) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay || 1;
  const h = clamp01((pax * bax + pay * bay) / denom);
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
}

// Signed distance to a softly rounded play triangle centered slightly right-shifted
function sdPlayTriangle(px, py) {
  const vx = [
    [-0.17, -0.23],
    [-0.17, 0.23],
    [0.24, 0.0],
  ];
  let minD2 = Infinity;
  let inside = true;
  for (let i = 0; i < 3; i++) {
    const [x1, y1] = vx[i];
    const [x2, y2] = vx[(i + 1) % 3];
    const ex = x2 - x1;
    const ey = y2 - y1;
    const wx = px - x1;
    const wy = py - y1;
    const t = clamp01((wx * ex + wy * ey) / (ex * ex + ey * ey));
    const dx = wx - ex * t;
    const dy = wy - ey * t;
    minD2 = Math.min(minD2, dx * dx + dy * dy);
    if (ex * wy - ey * wx > 0) {
      // keep winding check consistent
    }
  }
  // Exact barycentric / half-plane test for CW/CCW
  const c0 = (vx[1][0] - vx[0][0]) * (py - vx[0][1]) - (vx[1][1] - vx[0][1]) * (px - vx[0][0]);
  const c1 = (vx[2][0] - vx[1][0]) * (py - vx[1][1]) - (vx[2][1] - vx[1][1]) * (px - vx[1][0]);
  const c2 = (vx[0][0] - vx[2][0]) * (py - vx[2][1]) - (vx[0][1] - vx[2][1]) * (px - vx[2][0]);
  inside = (c0 >= 0 && c1 >= 0 && c2 >= 0) || (c0 <= 0 && c1 <= 0 && c2 <= 0);
  const dist = Math.sqrt(minD2);
  return (inside ? -dist : dist) - 0.028; // round corners by 0.028
}

function samplePixel(nx, ny) {
  // Normalized coordinates [-1, 1]
  // Background squircle: half-extent 0.88, corner radius 0.34
  const dSquircle = sdRoundedBox(nx, ny, 0.88, 0.88, 0.34);
  if (dSquircle > 0.04) {
    return [0, 0, 0, 0];
  }

  // Deep aurora navy base + rich indigo / cyan / magenta radial glows
  const tDiag = clamp01((nx + ny + 1.6) / 3.2);
  let r = 13 + 18 * (1 - tDiag);
  let g = 18 + 22 * tDiag;
  let b = 38 + 30 * (1 - tDiag * 0.4);

  // Top-left indigo-violet orb
  const dIndigo = Math.hypot(nx + 0.42, ny + 0.44);
  const gIndigo = Math.exp(-dIndigo * dIndigo * 2.1);
  r += gIndigo * 95;
  g += gIndigo * 88;
  b += gIndigo * 210;

  // Bottom-right cyan orb
  const dCyan = Math.hypot(nx - 0.46, ny - 0.46);
  const gCyan = Math.exp(-dCyan * dCyan * 2.2);
  r += gCyan * 26;
  g += gCyan * 172;
  b += gCyan * 215;

  // Soft center-top magenta shimmer
  const dPink = Math.hypot(nx - 0.16, ny + 0.35);
  const gPink = Math.exp(-dPink * dPink * 3.4);
  r += gPink * 135;
  g += gPink * 48;
  b += gPink * 145;

  // Subtle top glass sheen inside squircle
  const sheen = clamp01((-ny + 0.25) * 0.7) * Math.exp(-Math.pow(nx * 0.8, 2)) * 0.14;
  r += sheen * 255;
  g += sheen * 255;
  b += sheen * 255;

  // Crisp 1px-equivalent glass rim highlight along squircle inner border
  const rim = Math.exp(-Math.pow((dSquircle + 0.025) / 0.018, 2));
  const rimLight = rim * (0.28 + 0.22 * clamp01(-ny * 0.6 + 0.4));
  r += rimLight * 205;
  g += rimLight * 225;
  b += rimLight * 255;

  // Inner frosted ring disc around play emblem
  const dRingCenter = Math.hypot(nx, ny);
  const dInnerGlass = dRingCenter - 0.47;
  const innerFillAlpha = 1 - smoothstep(-0.012, 0.012, dInnerGlass);
  if (innerFillAlpha > 0) {
    const tint = 0.14;
    r = r * (1 - innerFillAlpha * tint) + 235 * (innerFillAlpha * tint);
    g = g * (1 - innerFillAlpha * tint) + 244 * (innerFillAlpha * tint);
    b = b * (1 - innerFillAlpha * tint) + 255 * (innerFillAlpha * tint);
  }
  const innerRim = Math.exp(-Math.pow(dInnerGlass / 0.016, 2)) * 0.36;
  r += innerRim * 225;
  g += innerRim * 238;
  b += innerRim * 255;

  // Acoustic wave bars flanking or clean center play triangle + subtle side pulse bars
  const dPlay = sdPlayTriangle(nx * 0.96, ny * 0.96);
  const dBarL = sdCapsule(nx, ny, -0.58, -0.11, -0.58, 0.11, 0.038);
  const dBarR = sdCapsule(nx, ny, 0.58, -0.11, 0.58, 0.11, 0.038);
  const dEmblem = Math.min(dPlay, Math.min(dBarL, dBarR));

  // Soft emblem glow
  if (dEmblem > 0 && dEmblem < 0.16) {
    const glow = Math.exp(-dEmblem * dEmblem * 140) * 0.32;
    r += glow * 165;
    g += glow * 210;
    b += glow * 255;
  }

  // Crisp pure white emblem
  const emblemCov = 1 - smoothstep(-0.012, 0.012, dEmblem);
  if (emblemCov > 0) {
    r = r * (1 - emblemCov) + 252 * emblemCov;
    g = g * (1 - emblemCov) + 253 * emblemCov;
    b = b * (1 - emblemCov) + 255 * emblemCov;
  }

  const alpha = 1 - smoothstep(-0.014, 0.014, dSquircle);
  return [
    Math.min(255, Math.max(0, r)),
    Math.min(255, Math.max(0, g)),
    Math.min(255, Math.max(0, b)),
    alpha * 255,
  ];
}

function renderIconRgba(size, supersample = 4) {
  const rgba = Buffer.alloc(size * size * 4);
  const invSize = 2 / size;
  const ssInv = 1 / supersample;
  const totalSamples = supersample * supersample;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      for (let sy = 0; sy < supersample; sy++) {
        const ny = (y + (sy + 0.5) * ssInv) * invSize - 1;
        for (let sx = 0; sx < supersample; sx++) {
          const nx = (x + (sx + 0.5) * ssInv) * invSize - 1;
          const [r, g, b, a] = samplePixel(nx, ny);
          sr += r * (a / 255);
          sg += g * (a / 255);
          sb += b * (a / 255);
          sa += a;
        }
      }
      const idx = (y * size + x) * 4;
      const outA = sa / totalSamples;
      if (outA > 0.5) {
        const factor = 255 / sa;
        rgba[idx] = Math.round(sr * factor);
        rgba[idx + 1] = Math.round(sg * factor);
        rgba[idx + 2] = Math.round(sb * factor);
        rgba[idx + 3] = Math.round(outA);
      } else {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      }
    }
  }
  return rgba;
}

const mainPng = encodePng(512, renderIconRgba(512, 3));
fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), mainPng);
console.log('Generated build/icon.png:', mainPng.length, 'bytes');

const icoSizes = [16, 32, 48, 64, 128, 256];
const icoFrames = icoSizes.map((s) => ({
  size: s,
  buf: encodePng(s, renderIconRgba(s, s <= 64 ? 4 : 3)),
}));
const icoBuf = encodeIco(icoFrames);
fs.writeFileSync(path.join(BUILD_DIR, 'icon.ico'), icoBuf);
console.log('Generated build/icon.ico:', icoBuf.length, 'bytes');
