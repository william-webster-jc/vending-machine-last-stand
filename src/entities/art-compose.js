// =============================================================================
// art-compose.js — small helpers for building ASCII sprites out of parts.
//
// Writing every walk frame of every enemy by hand would be hundreds of rows of
// near-identical text. Instead each enemy is a BODY (hand-drawn text) plus LEGS
// (drawn by a tiny generator below) plus optional arm/prop overlays, and these
// helpers glue them into the full-size text rows that sprites.js wants.
//
// Everything here works on arrays of strings, '.' meaning "see-through".
// =============================================================================

export function blankRows(width, height) {
  return Array.from({ length: height }, () => '.'.repeat(width));
}

// Stack parts top to bottom. Each part must be the same width.
export function stack(...parts) {
  return parts.flat();
}

// Paste `layer` over `base` with its top-left corner at (dx, dy). '.' in the
// layer is see-through, and anything hanging off the edge is simply dropped.
export function overlay(base, layer, dx = 0, dy = 0) {
  const rows = base.map((row) => row.split(''));
  layer.forEach((layerRow, ly) => {
    const y = ly + dy;
    if (y < 0 || y >= rows.length) return;
    for (let lx = 0; lx < layerRow.length; lx++) {
      const x = lx + dx;
      if (x < 0 || x >= rows[y].length) continue;
      if (layerRow[lx] !== '.') rows[y][x] = layerRow[lx];
    }
  });
  return rows.map((row) => row.join(''));
}

// Move the whole picture down (bob) or sideways, keeping the same size.
export function shift(rows, dx, dy) {
  return overlay(blankRows(rows[0].length, rows.length), rows, dx, dy);
}

// Replace one letter with another everywhere (a cheap re-colour, e.g. to show
// a damaged state or a different crowd member).
export function swapLetter(rows, from, to) {
  return rows.map((row) => row.split(from).join(to));
}

// -----------------------------------------------------------------------------
// LEGS
//
// Draws two legs as slanted bars from the hip down to a foot. Because it is a
// generator, a walk cycle is just four calls with different foot positions.
//
//   width, height   size of the leg block
//   hipFront/hipBack    x of each leg at the top (front = toward the LEFT)
//   footFront/footBack  x of each foot's heel-end at the bottom
//   liftFront/liftBack  how many rows that foot is raised off the floor
//   thickness       leg width in pixels
//   shoeLength      how long the foot is (toes point left)
//   chars           { front, back, shoe, sole }   letters from the palette
// -----------------------------------------------------------------------------
export function makeLegs(options) {
  const {
    width, height, hipFront, hipBack, footFront, footBack,
    liftFront = 0, liftBack = 0, thickness = 3, shoeLength = 4,
    chars = { front: 'd', back: 'D', shoe: 'w', sole: 'g' },
  } = options;

  const grid = blankRows(width, height).map((row) => row.split(''));
  const put = (x, y, ch) => {
    if (y >= 0 && y < height && x >= 0 && x < width) grid[y][x] = ch;
  };

  const drawLeg = (hipX, footX, lift, legChar) => {
    const footTop = height - 2 - lift;          // first row of the shoe
    const span = Math.max(1, footTop);
    for (let y = 0; y < footTop; y++) {
      const t = y / span;
      const x = Math.round(hipX + (footX - hipX) * t);
      for (let i = 0; i < thickness; i++) put(x + i, y, legChar);
    }
    for (let i = 0; i < shoeLength; i++) {
      put(footX + i - (shoeLength - thickness), footTop, chars.shoe);
      put(footX + i - (shoeLength - thickness), footTop + 1, chars.sole);
    }
  };

  // Back leg first so the front leg overlaps it.
  drawLeg(hipBack, footBack, liftBack, chars.back);
  drawLeg(hipFront, footFront, liftFront, chars.front);
  return grid.map((row) => row.join(''));
}

// -----------------------------------------------------------------------------
// DEATH ANIMATION
//
// Every enemy dies the same way, in four beats: a white-hot hit, a stagger
// backward, a topple, and lying flat. Rather than hand-draw twelve poses, we
// take the standing sprite and bend it with two tricks:
//   lean  — slide each row sideways a little more the higher it is (a shear)
//   lie   — turn the whole picture a quarter-turn so it ends up on the floor
// The enemy falls BACKWARDS (to the right), away from the thing they were
// attacking, which also keeps the crumpled shape out of the guard's line.
// -----------------------------------------------------------------------------

// Quarter turn clockwise: the top of the picture ends up pointing right.
export function rotateClockwise(rows) {
  const height = rows.length;
  const width = rows[0].length;
  const result = [];
  for (let x = 0; x < width; x++) {
    let row = '';
    for (let y = height - 1; y >= 0; y--) row += rows[y][x];
    result.push(row);
  }
  return result;
}

// Slide rows right in proportion to their height above the floor.
export function leanBack(rows, totalShift) {
  const height = rows.length;
  const width = rows[0].length;
  return rows.map((row, y) => {
    const above = (height - 1 - y) / (height - 1);
    const dx = Math.round(above * totalShift);
    return ('.'.repeat(dx) + row).slice(0, width + dx).padEnd(width + dx, '.');
  });
}

// Centre a picture on a bigger transparent canvas, feet/bottom aligned.
export function padToCanvas(rows, canvasWidth, canvasHeight, centerOffsetX = 0) {
  const width = rows.reduce((m, row) => Math.max(m, row.length), 0);
  const dx = Math.floor((canvasWidth - width) / 2) + centerOffsetX;
  const dy = canvasHeight - rows.length;
  const normalised = rows.map((row) => row.padEnd(width, '.'));
  return overlay(blankRows(canvasWidth, canvasHeight), normalised, dx, dy);
}

// Build the death frames from a standing frame. Returns { hit, stagger,
// topple, flat } all the SAME size, ready to drop into one sprite.
export function makeDeathFrames(standing) {
  const height = standing.length;
  const canvasWidth = height + 4;
  const canvasHeight = height;

  const stagger = leanBack(standing, Math.round(height * 0.12));
  const topple = leanBack(standing, Math.round(height * 0.32));
  // Lying down, the figure is `height` long but only as thick as it was wide.
  const flat = rotateClockwise(standing);

  return {
    hit: padToCanvas(standing, canvasWidth, canvasHeight),
    stagger: padToCanvas(stagger, canvasWidth, canvasHeight),
    topple: padToCanvas(topple, canvasWidth, canvasHeight, 1),
    flat: padToCanvas(flat, canvasWidth, canvasHeight),
  };
}

// Lean FORWARD (toward the left): the mirror image of leanBack. The picture
// needs empty margin on its left for the shifted rows to land in.
export function leanForward(rows, totalShift) {
  const width = rows[0].length;
  const height = rows.length;
  return rows.map((row, y) => {
    const above = (height - 1 - y) / (height - 1);
    const dx = Math.round(above * totalShift);
    return row.slice(dx).padEnd(width, '.');
  });
}

// Cut every row back to a fixed width (leanBack makes rows longer).
export function clipWidth(rows, width) {
  return rows.map((row) => row.slice(0, width).padEnd(width, '.'));
}
