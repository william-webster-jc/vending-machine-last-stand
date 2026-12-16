// =============================================================================
// art-grid.js — a scratch pad you draw on with letters.
//
// For BIG sprites (the boss is 60x88) hand-typing every row is slow and
// error-prone, so this is a tiny drawing surface: rectangles, ellipses, thick
// lines and pasted-in ASCII chunks. The result is still plain text rows, handed
// to sprites.js exactly like a hand-typed sprite.
// =============================================================================

export class Grid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: height }, () => new Array(width).fill('.'));
  }

  set(x, y, ch) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.cells[y][x] = ch;
  }

  get(x, y) {
    return this.cells[y] && this.cells[y][x] !== undefined ? this.cells[y][x] : '.';
  }

  rect(x, y, w, h, ch) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, ch);
  }

  ellipse(cx, cy, rx, ry, ch) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, ch);
      }
    }
  }

  // A fat line: a square brush dragged from one point to another.
  line(x0, y0, x1, y1, thickness, ch) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const half = Math.floor(thickness / 2);
    for (let s = 0; s <= steps; s++) {
      const x = x0 + ((x1 - x0) * s) / steps;
      const y = y0 + ((y1 - y0) * s) / steps;
      this.rect(Math.round(x) - half, Math.round(y) - half, thickness, thickness, ch);
    }
  }

  // Paste hand-typed rows with the top-left at (x, y). '.' is see-through.
  stamp(rows, x, y) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] !== '.') this.set(x + i, y + j, row[i]);
    });
  }

  // Fill a row-by-row shape: widthAt(y) gives [left, right] for each row.
  shape(yFrom, yTo, edgesAt, ch) {
    for (let y = yFrom; y <= yTo; y++) {
      const [left, right] = edgesAt(y);
      this.rect(left, y, right - left + 1, 1, ch);
    }
  }

  rows() {
    return this.cells.map((row) => row.join(''));
  }
}
