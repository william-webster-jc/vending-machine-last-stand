// tools/guide-check.mjs — proves every GAME GUIDE page fits the screen.
//   node tools/guide-check.mjs [--dump]
// Checks: no character the pixel font cannot draw, no sheet taller than the
// page, no line wider than the screen. --dump prints every page as text.
import { pathToFileURL } from 'node:url';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const load = (p) => import(pathToFileURL(join(root, p)).href);
const { SECTION_BUILDERS, buildGuideSheets } = await load('src/features/guide-content.js');
const { PAGE, findBadCharacters, sheetHeight } = await load('src/features/guide-text.js');
await load('src/features/registry.js');

let problems = 0;
const fail = (message) => { problems++; console.error('FAIL  ' + message); };

// 1. Raw text must only use letters the font has (the screen would otherwise
//    silently swap them).
for (const build of SECTION_BUILDERS) {
  const section = build();
  const texts = [section.title];
  for (const block of section.blocks) {
    for (const part of [block.text, block.name].flat()) {
      texts.push(typeof part === 'object' && part ? part.text : part);
    }
  }
  for (const text of texts.filter(Boolean)) {
    const bad = findBadCharacters(text);
    if (bad.length) fail(`${section.title}: unsupported characters ${JSON.stringify(bad)} in "${text.slice(0, 50)}"`);
  }
}

// 2. Every sheet fits.
const sheets = buildGuideSheets();
sheets.forEach((sheet, index) => {
  const height = sheetHeight(sheet.lines);
  if (height > PAGE.maxLines) fail(`sheet ${index + 1} (${sheet.title}) is ${height} lines, limit ${PAGE.maxLines}`);
  for (const line of sheet.lines) {
    const right = line.x + line.text.length * PAGE.charWidth;
    if (!line.spacer && right > PAGE.width - 12) fail(`sheet ${index + 1}: line runs off the page: ${line.text}`);
    if (line.label && line.label.length * PAGE.charWidth + PAGE.marginX > line.x) fail(`sheet ${index + 1}: label "${line.label}" collides with its text`);
  }
});

if (process.argv.includes('--dump')) {
  sheets.forEach((sheet, index) => {
    console.log(`\n=== ${index + 1}/${sheets.length} ${sheet.title} (${sheet.partNumber}/${sheet.partCount}) ===`);
    for (const line of sheet.lines) console.log(line.spacer ? '' : (line.label ? line.label.padEnd((line.x - PAGE.marginX) / PAGE.charWidth) : ' '.repeat((line.x - PAGE.marginX) / PAGE.charWidth)) + line.text);
  });
}
console.log(problems ? `\n${problems} problem(s).` : `ok    ${sheets.length} guide sheets fit the screen`);
process.exit(problems ? 1 : 0);
