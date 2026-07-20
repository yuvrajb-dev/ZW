// Build the site's icon set from the single source logo.
//
// Run with `npm run icons` after changing src/assets/zw_icon.png.
//
// WHY THIS EXISTS
// The source logo is 3014x2221 — landscape, ~600 KB, transparent background.
// Google's favicon crawler only accepts a *square* icon served from a *stable*
// URL, and Vite content-hashes anything imported from src/, so the favicon URL
// changed on every build. Both problems are fixed by emitting square icons into
// public/, which Vite copies to the dist root verbatim.
//
// Everything here is pure Node (zlib is the only dependency) so the repo does
// not grow a native image toolchain just to regenerate a handful of PNGs.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync, deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'src', 'assets', 'zw_icon.png');
const PUBLIC = join(ROOT, 'public');

// Brand surface (--bg-deep in src/index.css). Used wherever transparency is a
// liability: iOS composites apple-touch-icon over black, and social cards get
// an arbitrary background from whichever platform renders them.
const BG = [0x0b, 0x11, 0x19, 0xff];

/* ---------------------------------------------------------------- decoding */

const PNG_SIG = '89504e470d0a1a0a';

// Minimal PNG reader: 8-bit, non-interlaced, colour types 0/2/4/6. That is all
// the source file uses, and refusing anything else beats silently mis-decoding.
function decodePNG(buf) {
  if (buf.subarray(0, 8).toString('hex') !== PNG_SIG) throw new Error('not a PNG');

  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  const interlace = buf[28];

  if (bitDepth !== 8) throw new Error(`unsupported bit depth ${bitDepth}`);
  if (interlace !== 0) throw new Error('interlaced PNG unsupported');

  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`unsupported colour type ${colorType}`);

  const idat = [];
  for (let o = 8; o < buf.length; ) {
    const len = buf.readUInt32BE(o);
    const type = buf.toString('ascii', o + 4, o + 8);
    if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }

  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const planar = Buffer.alloc(height * stride);

  // Undo the per-scanline filters (PNG spec 9.2). `prev` is the already
  // reconstructed row above, which is why this must run top-to-bottom.
  for (let y = 0, p = 0; y < height; y++) {
    const filter = raw[p++];
    const row = raw.subarray(p, p + stride);
    p += stride;
    const cur = planar.subarray(y * stride, (y + 1) * stride);
    const prevOffset = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = y > 0 ? planar[prevOffset + x] : 0;
      const c = y > 0 && x >= channels ? planar[prevOffset + x - channels] : 0;
      let v = row[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p0 = a + b - c;
        const pa = Math.abs(p0 - a);
        const pb = Math.abs(p0 - b);
        const pc = Math.abs(p0 - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      cur[x] = v & 0xff;
    }
  }

  // Normalise every colour type up to RGBA so the rest of the pipeline is
  // uniform.
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, s = 0, d = 0; i < width * height; i++, s += channels, d += 4) {
    if (colorType === 6) {
      planar.copy(data, d, s, s + 4);
    } else if (colorType === 2) {
      planar.copy(data, d, s, s + 3);
      data[d + 3] = 255;
    } else if (colorType === 4) {
      data[d] = data[d + 1] = data[d + 2] = planar[s];
      data[d + 3] = planar[s + 1];
    } else {
      data[d] = data[d + 1] = data[d + 2] = planar[s];
      data[d + 3] = 255;
    }
  }

  return { width, height, data };
}

/* ---------------------------------------------------------------- encoding */

function chunk(type, payload) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(payload.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), payload]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return c ^ -1;
}

function encodePNG({ width, height, data }) {
  const stride = width * 4;
  // Filter type 0 (None) on every row. These images are tiny and flat, so the
  // bytes saved by adaptive filtering are not worth the complexity.
  const rawWithFilters = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    rawWithFilters[y * (stride + 1)] = 0;
    data.copy(rawWithFilters, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from(PNG_SIG, 'hex'),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rawWithFilters, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ------------------------------------------------------------- compositing */

// Area-average resampler. Alpha is premultiplied before averaging and undone
// afterwards: the transparent pixels around the mark are (0,0,0,0), so naive
// per-channel averaging would drag the cyan edges toward black and leave a dark
// halo at favicon sizes.
function resample(src, dw, dh) {
  const { width: sw, height: sh, data } = src;
  const out = Buffer.alloc(dw * dh * 4);
  const xRatio = sw / dw;
  const yRatio = sh / dh;

  for (let y = 0; y < dh; y++) {
    const y0 = y * yRatio;
    const y1 = Math.min(sh, (y + 1) * yRatio);
    for (let x = 0; x < dw; x++) {
      const x0 = x * xRatio;
      const x1 = Math.min(sw, (x + 1) * xRatio);

      let r = 0, g = 0, b = 0, a = 0, weight = 0;
      for (let sy = Math.floor(y0); sy < y1; sy++) {
        const wy = Math.min(sy + 1, y1) - Math.max(sy, y0);
        if (wy <= 0) continue;
        for (let sx = Math.floor(x0); sx < x1; sx++) {
          const wx = Math.min(sx + 1, x1) - Math.max(sx, x0);
          if (wx <= 0) continue;
          const w = wx * wy;
          const i = (sy * sw + sx) * 4;
          const alpha = data[i + 3] / 255;
          r += data[i] * alpha * w;
          g += data[i + 1] * alpha * w;
          b += data[i + 2] * alpha * w;
          a += data[i + 3] * w;
          weight += w;
        }
      }

      const o = (y * dw + x) * 4;
      if (weight === 0) continue;
      const outA = a / weight;
      out[o + 3] = Math.round(outA);
      if (outA > 0) {
        const unpremul = weight * (outA / 255);
        out[o] = Math.min(255, Math.round(r / unpremul));
        out[o + 1] = Math.min(255, Math.round(g / unpremul));
        out[o + 2] = Math.min(255, Math.round(b / unpremul));
      }
    }
  }

  return { width: dw, height: dh, data: out };
}

function cropToContent(src) {
  const { width, height, data } = src;
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    data.copy(out, y * w * 4, ((y + minY) * width + minX) * 4, ((y + minY) * width + minX + w) * 4);
  }
  return { width: w, height: h, data: out };
}

// Scale `logo` to occupy `coverage` of a `w`x`h` canvas and centre it. `bg` is
// null for a transparent result, or an [r,g,b,a] plate to composite over.
function layout(logo, w, h, coverage, bg) {
  const maxW = w * coverage;
  const maxH = h * coverage;
  const scale = Math.min(maxW / logo.width, maxH / logo.height);
  const dw = Math.max(1, Math.round(logo.width * scale));
  const dh = Math.max(1, Math.round(logo.height * scale));
  const scaled = resample(logo, dw, dh);

  const canvas = Buffer.alloc(w * h * 4);
  if (bg) {
    for (let i = 0; i < w * h; i++) canvas.set(bg, i * 4);
  }

  const ox = Math.round((w - dw) / 2);
  const oy = Math.round((h - dh) / 2);
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const s = (y * dw + x) * 4;
      const d = ((y + oy) * w + x + ox) * 4;
      const sa = scaled.data[s + 3] / 255;
      if (sa === 0) continue;
      const da = canvas[d + 3] / 255;
      const outA = sa + da * (1 - sa);
      for (let c = 0; c < 3; c++) {
        canvas[d + c] = Math.round(
          (scaled.data[s + c] * sa + canvas[d + c] * da * (1 - sa)) / outA,
        );
      }
      canvas[d + 3] = Math.round(outA * 255);
    }
  }

  return { width: w, height: h, data: canvas };
}

/* ------------------------------------------------------------------ .ico */

// ICO carrying uncompressed 32-bit BMP frames. PNG-compressed frames are
// smaller but only understood by Vista-era and newer decoders; at 16-48px the
// size difference is a few KB and universal compatibility is worth more.
function encodeICO(images) {
  const frames = images.map(({ width, height, data }) => {
    const maskStride = ((width + 31) >> 5) * 4;
    const header = Buffer.alloc(40);
    header.writeUInt32LE(40, 0);
    header.writeInt32LE(width, 4);
    header.writeInt32LE(height * 2, 8); // XOR bitmap + AND mask
    header.writeUInt16LE(1, 12);
    header.writeUInt16LE(32, 14);
    header.writeUInt32LE(width * height * 4 + maskStride * height, 20);

    // BMP rows run bottom-up and store BGRA rather than RGBA.
    const pixels = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) {
      const src = (height - 1 - y) * width * 4;
      for (let x = 0; x < width; x++) {
        const s = src + x * 4;
        const d = (y * width + x) * 4;
        pixels[d] = data[s + 2];
        pixels[d + 1] = data[s + 1];
        pixels[d + 2] = data[s];
        pixels[d + 3] = data[s + 3];
      }
    }

    // AND mask is left all-zero: the 32-bit alpha channel is authoritative.
    return Buffer.concat([header, pixels, Buffer.alloc(maskStride * height)]);
  });

  const dir = Buffer.alloc(6);
  dir.writeUInt16LE(0, 0);
  dir.writeUInt16LE(1, 2);
  dir.writeUInt16LE(frames.length, 4);

  let offset = 6 + frames.length * 16;
  const entries = frames.map((frame, i) => {
    const e = Buffer.alloc(16);
    e[0] = images[i].width >= 256 ? 0 : images[i].width;
    e[1] = images[i].height >= 256 ? 0 : images[i].height;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(frame.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += frame.length;
    return e;
  });

  return Buffer.concat([dir, ...entries, ...frames]);
}

/* -------------------------------------------------------------------- run */

const logo = cropToContent(decodePNG(readFileSync(SRC)));
console.log(`source logo: ${logo.width}x${logo.height} (cropped to content)`);

function write(name, image) {
  const buf = name.endsWith('.ico') ? image : encodePNG(image);
  writeFileSync(join(PUBLIC, name), buf);
  console.log(`  ${name.padEnd(24)} ${(buf.length / 1024).toFixed(1)} KB`);
}

// Transparent marks — these sit on whatever background the browser tab, the
// bookmark bar, or the search result happens to use. Cyan reads on both.
const ico = [16, 32, 48].map((s) => layout(logo, s, s, 0.94, null));
write('favicon.ico', encodeICO(ico));
write('favicon-96x96.png', layout(logo, 96, 96, 0.94, null));

// schema.org Organization.logo and the og:image fallback. Was advertised as
// /logo.png and 404ing, which is why no logo ever appeared in search.
write('logo.png', layout(logo, 512, 512, 0.9, null));

// Solid-background variants: iOS flattens transparency to black, and Android
// homescreen icons are masked, so both need their own plate.
write('apple-touch-icon.png', layout(logo, 180, 180, 0.72, BG));
write('icon-192.png', layout(logo, 192, 192, 0.72, BG));
write('icon-512.png', layout(logo, 512, 512, 0.72, BG));

// Social card. 1200x630 is the aspect every major platform crops toward.
write('og-image.png', layout(logo, 1200, 630, 0.52, BG));

console.log('done');
