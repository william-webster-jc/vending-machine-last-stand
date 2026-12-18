// =============================================================================
// guide-text.js — turns the guide's content into pages that fit the screen.
//
// Pure functions, no drawing, so a Node test can prove nothing overflows.
//
// A section is a list of BLOCKS:
//   { kind: 'head', text }                       a coloured sub-heading
//   { kind: 'text', text, color? }               a wrapped paragraph
//   { kind: 'item', name, text, color?, nameColor? }
//                                                a name in a left column with
//                                                its description wrapped beside it
//   { kind: 'gap' }                              half a blank line
//
// layoutSection() wraps every block into lines, then deals the blocks onto
// sheets. A block is never split across two sheets (a half-read rule is worse
// than a short page), so overflow simply starts a new sheet.
// =============================================================================

// The font draws only these characters (see font.js). Anything else would show
// as an ugly box, so cleanText() swaps it for something safe.
export const FONT_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:-/!?'$%()+|><";

const REPLACEMENTS = { '"': '', '&': 'AND', ';': ',', '=': '-', '*': 'X', '#': 'NO.', '[': '(', ']': ')', '_': ' ', '~': '-', '\u2019': "'" };

export function cleanText(text) {
  let out = '';
  for (const character of String(text).toUpperCase()) {
    if (FONT_CHARACTERS.includes(character)) out += character;
    else out += REPLACEMENTS[character] ?? ' ';
  }
  return out;
}

// Characters that would have been swapped. Used by the check script to catch
// a typo in the content rather than silently "fixing" it on screen.
export function findBadCharacters(text) {
  const bad = new Set();
  for (const character of String(text).toUpperCase()) {
    if (!FONT_CHARACTERS.includes(character)) bad.add(character);
  }
  return [...bad];
}

// Greedy word wrap by character count (the font is fixed-width: 6px a letter).
export function wrapText(text, maxChars) {
  const words = cleanText(text).split(' ').filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (!line) line = word;
    else if (line.length + 1 + word.length <= maxChars) line += ` ${word}`;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export const PAGE = {
  width: 384,
  marginX: 12,
  charWidth: 6,
  lineHeight: 9,
  maxLines: 17,      // text lines that fit between the title and the dots
};

// Turn one block into drawable lines: { text, x, color, bold }.
function blockToLines(block, nameColumnChars) {
  const maxChars = Math.floor((PAGE.width - PAGE.marginX * 2) / PAGE.charWidth);

  if (block.kind === 'gap') return [{ text: '', x: 0, spacer: true }];

  if (block.kind === 'head') {
    return [{ text: cleanText(block.text), x: PAGE.marginX, color: block.color || 'head', bold: true }];
  }

  if (block.kind === 'text') {
    return wrapText(block.text, maxChars).map((text) => ({ text, x: PAGE.marginX, color: block.color || 'body' }));
  }

  // item: name column, then description lines beside it. `text` may be one
  // string, or a list of strings / { text, color } so each starts a new line.
  const name = cleanText(block.name);
  const column = Math.max(name.length + 1, block.column || nameColumnChars);
  const descriptionChars = maxChars - column;
  const descriptionX = PAGE.marginX + column * PAGE.charWidth;
  const parts = (Array.isArray(block.text) ? block.text : [block.text])
    .map((part) => (typeof part === 'string' ? { text: part } : part));

  const lines = [];
  for (const part of parts) {
    for (const text of wrapText(part.text, descriptionChars)) {
      lines.push({
        text,
        x: descriptionX,
        color: part.color || block.color || 'body',
        label: lines.length === 0 ? name : null,
        labelColor: block.nameColor || 'name',
      });
    }
  }
  return lines;
}

// Split a section into sheets. Returns an array of sheets; each sheet is an
// array of lines.
export function layoutSection(section) {
  const column = section.nameColumn || 14;
  const sheets = [[]];
  let used = 0;

  const startSheet = () => { sheets.push([]); used = 0; };

  for (const block of section.blocks) {
    let lines = blockToLines(block, column);
    const cost = (list) => list.reduce((sum, line) => sum + (line.spacer ? 0.5 : 1), 0);

    // A heading must never be stranded at the bottom of a sheet on its own.
    const needed = block.kind === 'head' ? cost(lines) + 2 : cost(lines);
    if (block.kind === 'gap' && used === 0) continue;   // no blank line at the top

    // Long paragraphs and entries may run over onto the next sheet, as long as
    // at least two lines stay on each side (no lonely widow or orphan lines).
    const room = Math.floor(PAGE.maxLines - used);
    const splittable = block.kind === 'text' || block.kind === 'item';
    if (used > 0 && used + needed > PAGE.maxLines && splittable && lines.length >= 4 && room >= 2) {
      const take = Math.min(room, lines.length - 2);
      sheets[sheets.length - 1].push(...lines.slice(0, take));
      lines = lines.slice(take);
      startSheet();
    } else if (used > 0 && used + needed > PAGE.maxLines) {
      startSheet();
    }

    sheets[sheets.length - 1].push(...lines);
    used += cost(lines);
  }

  // Drop an empty trailing sheet.
  while (sheets.length > 1 && sheets[sheets.length - 1].length === 0) sheets.pop();
  return sheets;
}

export function sheetHeight(sheet) {
  return sheet.reduce((sum, line) => sum + (line.spacer ? 0.5 : 1), 0);
}

// Small number formatters shared by the content files.
export const percent = (fraction) => `${Math.round(fraction * 100)}%`;
export const money = (amount) => `$${amount}`;
// 1.10 -> "1.1", 2 -> "2"
export const plain = (number) => String(Math.round(number * 100) / 100);
