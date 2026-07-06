'use strict';
/**
 * Generates all PWA icon PNGs and iOS splash screens using only Node.js
 * built-in modules (zlib + fs). No external dependencies.
 *
 * Output: public/icons/*.png  public/splash/*.png
 */

const zlib = require('node:zlib');
const fs   = require('node:fs');
const path = require('node:path');

/* ── PNG encoder ─────────────────────────────────────────────────────────── */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const t   = Buffer.from(type, 'ascii');
  const len = Buffer.allocUnsafe(4); len.writeUInt32BE(data.length);
  const crc = Buffer.allocUnsafe(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

/**
 * @param {number} w
 * @param {number} h
 * @param {function(number,number):[number,number,number,number]} pixel
 */
function encodePNG(w, h, pixel) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    const row = Buffer.allocUnsafe(1 + w * 4);
    row[0] = 0; // filter: None
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = pixel(x, y);
      row[1 + x * 4    ] = r;
      row[1 + x * 4 + 1] = g;
      row[1 + x * 4 + 2] = b;
      row[1 + x * 4 + 3] = a;
    }
    rows.push(row);
  }
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = ihdr[11] = ihdr[12] = 0;
  const idat = zlib.deflateSync(Buffer.concat(rows), { level: 6 });
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ── Drawing primitives ──────────────────────────────────────────────────── */

/** Point-in-polygon (ray-casting) for polygon in [0,100] coordinate space. */
function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / (yj - yi) + xi))
      inside = !inside;
  }
  return inside;
}

/** Is (px,py) in [0,100] inside a rounded-corner square? */
function inRoundedSquare(px, py, cornerR) {
  const cx = Math.max(cornerR, Math.min(100 - cornerR, px));
  const cy = Math.max(cornerR, Math.min(100 - cornerR, py));
  return Math.hypot(px - cx, py - cy) <= cornerR;
}

/**
 * Lightning bolt: two overlapping parallelograms forming a ⚡ in [0,100].
 * Upper half slants right-to-left, lower half slants right-to-left.
 * They overlap near y=50 so the shape is continuous.
 */
const BOLT_UPPER = [[70,4],[32,4],[18,54],[56,54]];
const BOLT_LOWER = [[82,46],[44,46],[30,96],[68,96]];

function inBolt(px, py) {
  return inPoly(px, py, BOLT_UPPER) || inPoly(px, py, BOLT_LOWER);
}

/* ── Brand colours ───────────────────────────────────────────────────────── */
// Gradient: #863bff (top) → #5a1db5 (bottom)
function brandGrad(t) {
  return [
    Math.round(0x86 + (0x5a - 0x86) * t),
    Math.round(0x3b + (0x1d - 0x3b) * t),
    Math.round(0xff + (0xb5 - 0xff) * t),
  ];
}

/* ── Icon pixel functions ────────────────────────────────────────────────── */

/**
 * Regular icon: rounded-square background, white bolt, transparent corners.
 * maskable=true fills corners solid (safe-zone padding applied to bolt).
 */
function makeIconPixel(size, maskable) {
  return function pixel(x, y) {
    const nx = x / size * 100; // normalise → [0,100]
    const ny = y / size * 100;
    const t  = ny / 100;
    const [bgR, bgG, bgB] = brandGrad(t);

    const cornerR = maskable ? 0 : 22; // maskable = full bleed
    const inside  = maskable || inRoundedSquare(nx, ny, cornerR);
    if (!inside) return [0, 0, 0, 0]; // transparent

    // Bolt content area (with safe-zone padding for maskable)
    const pad = maskable ? 22 : 12;
    const bx  = (nx - pad) / (100 - 2 * pad) * 100;
    const by  = (ny - pad) / (100 - 2 * pad) * 100;

    if (bx >= 0 && bx <= 100 && by >= 0 && by <= 100 && inBolt(bx, by)) {
      return [255, 255, 255, 255]; // white bolt
    }
    return [bgR, bgG, bgB, 255];
  };
}

/**
 * Splash pixel: full-bleed purple gradient, centred bolt occupying ~35% width.
 */
function makeSplashPixel(w, h) {
  return function pixel(x, y) {
    const t  = y / h;
    const [bgR, bgG, bgB] = brandGrad(t);

    // Bolt occupies center 35% of width, centred vertically
    const boltSize = Math.min(w, h) * 0.35;
    const ox = (w - boltSize) / 2;
    const oy = (h - boltSize) / 2;

    if (x >= ox && x < ox + boltSize && y >= oy && y < oy + boltSize) {
      const bx = (x - ox) / boltSize * 100;
      const by = (y - oy) / boltSize * 100;
      if (inBolt(bx, by)) return [255, 255, 255, 255];
    }
    return [bgR, bgG, bgB, 255];
  };
}

/* ── File generation ─────────────────────────────────────────────────────── */

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function write(filePath, buf) {
  fs.writeFileSync(filePath, buf);
  const kb = (buf.length / 1024).toFixed(1);
  console.log(`  ✓  ${path.relative(process.cwd(), filePath).replace(/\\/g,'/')}  (${kb} KB)`);
}

const ICONS_DIR   = path.join(__dirname, '..', 'public', 'icons');
const SPLASH_DIR  = path.join(__dirname, '..', 'public', 'splash');

// Standard PWA icon sizes
const ICON_SIZES = [72, 96, 128, 144, 152, 180, 192, 256, 384, 512];

// iOS splash sizes [width, height, description]
const SPLASH_SIZES = [
  [640,  1136, 'iphone-se'],
  [750,  1334, 'iphone-8'],
  [1170, 2532, 'iphone-14'],
  [1242, 2688, 'iphone-11-pro-max'],
  [1536, 2048, 'ipad-air'],
  [2048, 2732, 'ipad-pro-12'],
];

function main() {
  ensureDir(ICONS_DIR);
  ensureDir(SPLASH_DIR);

  console.log('\nGenerating regular icons...');
  for (const size of ICON_SIZES) {
    const buf = encodePNG(size, size, makeIconPixel(size, false));
    write(path.join(ICONS_DIR, `icon-${size}.png`), buf);
  }

  console.log('\nGenerating maskable icons...');
  for (const size of [192, 512]) {
    const buf = encodePNG(size, size, makeIconPixel(size, true));
    write(path.join(ICONS_DIR, `maskable-${size}.png`), buf);
  }

  console.log('\nGenerating iOS splash screens...');
  for (const [w, h, name] of SPLASH_SIZES) {
    const buf = encodePNG(w, h, makeSplashPixel(w, h));
    write(path.join(SPLASH_DIR, `splash-${name}.png`), buf);
  }

  console.log('\nDone. All icons and splash screens generated.\n');
}

main();
