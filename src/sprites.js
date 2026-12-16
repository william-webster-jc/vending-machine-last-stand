// =============================================================================
// sprites.js — pixel art you can read.
//
// A sprite is drawn as a grid of characters, one character per pixel. Each
// character stands for a colour. You can see the picture right in the source,
// and redraw it by editing it:
//
//   defineSprite('mug', {
//     palette: { 'o': '#2a1a10', 'c': '#c98a4b', 'w': '#ffffff' },   // '.' = clear
//     outline: '#0d0a14',               // optional: auto keyline around the art
//     frames: {
//       idle: [
//         '.oooo.',
//         'occcco',
//         'owwwco',
//         '.oooo.',
//       ],
//     },
//   });
//
//   drawSprite(ctx, 'mug', 'idle', x, y, { flip: false, flash: false });
//
// WHY: the first art in this game was code like fillRect(left+3, top+12, 12, 2).
// That is fine for a block and hopeless for a face. A grid lets an artist think
// in pixels, shade properly, and animate with a few extra frames.
//
// WHERE IT GOES: x is the CENTRE of the feet and y is the FLOOR LINE — the same
// meaning a character's position has everywhere else in the game.
//
// LATER: real PNG art can slot in behind the same drawSprite call, so nothing
// that draws a sprite has to change.
// =============================================================================

const definitions = new Map();
const cache = new Map();

const TRANSPARENT = new Set(['.', ' ']);

// -----------------------------------------------------------------------------
// DEFINING
// -----------------------------------------------------------------------------

export function defineSprite(id, definition) {
  const frameNames = Object.keys(definition.frames || {});
  if (frameNames.length === 0) throw new Error(`sprite '${id}' has no frames`);

  const firstRows = definition.frames[frameNames[0]];
  const width = Math.max(...firstRows.map((row) => row.length));
  const height = firstRows.length;

  definitions.set(id, {
    id,
    palette: definition.palette || {},
    frames: definition.frames,
    outline: definition.outline || null,
    width,
    height,
    // Where the feet are: bottom-centre unless told otherwise.
    anchorX: definition.anchorX !== undefined ? definition.anchorX : Math.floor(width / 2),
    anchorY: definition.anchorY !== undefined ? definition.anchorY : height,
  });

  // A redefinition (hot reload, tests) must not serve stale pictures.
  for (const key of [...cache.keys()]) {
    if (key.startsWith(`${id}|`)) cache.delete(key);
  }
}

export function hasSprite(id) {
  return definitions.has(id);
}

export function getSpriteSize(id) {
  const sprite = definitions.get(id);
  return sprite ? { width: sprite.width, height: sprite.height } : null;
}

export function getFrameNames(id) {
  const sprite = definitions.get(id);
  return sprite ? Object.keys(sprite.frames) : [];
}

export function listSprites() {
  return [...definitions.values()].map((s) => ({
    id: s.id,
    width: s.width,
    height: s.height,
    frames: Object.keys(s.frames),
    outline: s.outline,
  }));
}

// Pick which frame of a looping animation to show. names is an array of frame
// names, seconds is the running time, framesPerSecond is how fast to cycle.
export function animationFrame(names, seconds, framesPerSecond = 6) {
  return names[Math.floor(seconds * framesPerSecond) % names.length];
}

// Problems an artist can fix: ragged rows, characters with no colour. The
// automated checks run this over every sprite so a typo can't ship.
export function validateSprite(id) {
  const sprite = definitions.get(id);
  if (!sprite) return [`sprite '${id}' is not defined`];

  const problems = [];
  for (const [frameName, rows] of Object.entries(sprite.frames)) {
    if (rows.length !== sprite.height) {
      problems.push(`${id}.${frameName}: ${rows.length} rows, expected ${sprite.height}`);
    }
    rows.forEach((row, y) => {
      if (row.length !== sprite.width) {
        problems.push(`${id}.${frameName} row ${y}: width ${row.length}, expected ${sprite.width}`);
      }
      for (const ch of row) {
        if (!TRANSPARENT.has(ch) && !(ch in sprite.palette)) {
          problems.push(`${id}.${frameName} row ${y}: '${ch}' is not in the palette`);
          break;
        }
      }
    });
  }
  return problems;
}

export function validateAllSprites() {
  return [...definitions.keys()].flatMap(validateSprite);
}

// -----------------------------------------------------------------------------
// DRAWING
// -----------------------------------------------------------------------------

function makeCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  throw new Error('drawSprite needs a canvas; it cannot run in Node.');
}

// Turn a frame's text rows into a grid of colours (null = clear), adding the
// outline ring if the sprite has one.
function buildGrid(sprite, rows) {
  const pad = sprite.outline ? 1 : 0;
  const width = sprite.width + pad * 2;
  const height = sprite.height + pad * 2;

  const grid = Array.from({ length: height }, () => new Array(width).fill(null));

  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (TRANSPARENT.has(ch)) continue;
      grid[y + pad][x + pad] = sprite.palette[ch] || null;
    }
  });

  if (sprite.outline) {
    const ring = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (grid[y][x]) continue;
        const touching =
          (y > 0 && grid[y - 1][x]) ||
          (y < height - 1 && grid[y + 1][x]) ||
          (x > 0 && grid[y][x - 1]) ||
          (x < width - 1 && grid[y][x + 1]);
        if (touching) ring.push([x, y]);
      }
    }
    for (const [x, y] of ring) grid[y][x] = sprite.outline;
  }

  return { grid, width, height, pad };
}

// Paint a grid onto a canvas, merging runs of the same colour into single
// rectangles so a 30x60 sprite is a few hundred fillRects, once, then cached.
function paintGrid(grid, width, height) {
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');

  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      const color = grid[y][x];
      if (!color) { x++; continue; }
      let end = x + 1;
      while (end < width && grid[y][end] === color) end++;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, end - x, 1);
      x = end;
    }
  }
  return canvas;
}

function getBase(sprite, frameName) {
  const key = `${sprite.id}|${frameName}|base`;
  if (!cache.has(key)) {
    const rows = sprite.frames[frameName];
    if (!rows) throw new Error(`sprite '${sprite.id}' has no frame '${frameName}'`);
    const { grid, width, height, pad } = buildGrid(sprite, rows);
    cache.set(key, { canvas: paintGrid(grid, width, height), width, height, pad });
  }
  return cache.get(key);
}

// A flipped or flashed copy, made once and reused.
function getVariant(sprite, frameName, flip, flash) {
  const key = `${sprite.id}|${frameName}|${flip ? 'f' : ''}${flash ? 'w' + flash : ''}`;
  if (cache.has(key)) return cache.get(key);

  const base = getBase(sprite, frameName);
  const canvas = makeCanvas(base.width, base.height);
  const ctx = canvas.getContext('2d');

  if (flip) {
    ctx.translate(base.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(base.canvas, 0, 0);

  if (flash) {
    // Keep only the sprite's own silhouette, then fill it with one colour.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = typeof flash === 'string' ? flash : '#ffffff';
    ctx.fillRect(0, 0, base.width, base.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  const variant = { canvas, width: base.width, height: base.height, pad: base.pad };
  cache.set(key, variant);
  return variant;
}

// Draw one frame of a sprite with its feet at (x, y).
//
// options:
//   flip   mirror left-right (the same art serves both facings)
//   flash  true for a white hit-flash, or a colour string for a tinted one
//   scale  whole-number scale-up (default 1)
//   alpha  0..1
export function drawSprite(ctx, id, frameName, x, y, options = {}) {
  const sprite = definitions.get(id);
  if (!sprite) return false;

  const { flip = false, flash = false, scale = 1, alpha = 1 } = options;
  const variant = getVariant(sprite, frameName, flip, flash);

  // Mirror the anchor too, so a flipped sprite stays planted on the same spot.
  const anchorX = flip ? sprite.width - 1 - sprite.anchorX : sprite.anchorX;
  const left = Math.round(x - (anchorX + variant.pad) * scale);
  const top = Math.round(y - (sprite.anchorY + variant.pad) * scale);

  const previousAlpha = ctx.globalAlpha;
  const previousSmoothing = ctx.imageSmoothingEnabled;
  ctx.globalAlpha = previousAlpha * alpha;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(variant.canvas, left, top, variant.width * scale, variant.height * scale);
  ctx.imageSmoothingEnabled = previousSmoothing;
  ctx.globalAlpha = previousAlpha;
  return true;
}
