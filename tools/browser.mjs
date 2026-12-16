// tools/browser.mjs — drive headless Chrome against the game, no setup.
//   node tools/browser.mjs shot out.png [--page index.html] [--size 960x540] [--wait 1500]
//   node tools/browser.mjs dom [--page tools/render-check.html]    (prints the page's final HTML)
// Starts its own throwaway static server on a free port, so it never fights serve.py.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.json': 'application/json' };

const [mode, ...rest] = process.argv.slice(2);
const flag = (name, fallback) => { const i = rest.indexOf('--' + name); return i >= 0 ? rest[i + 1] : fallback; };
const out = mode === 'shot' ? rest.find((a) => !a.startsWith('--') && rest[rest.indexOf(a) - 1] !== '--page' && rest[rest.indexOf(a) - 1] !== '--size' && rest[rest.indexOf(a) - 1] !== '--wait') : null;

const server = createServer(async (req, res) => {
  try {
    const path = join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+$/, '/index.html'));
    if (!path.startsWith(root)) throw new Error('outside');
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404); res.end('not found'); }
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const page = flag('page', 'index.html');
const url = `http://127.0.0.1:${port}/${page}`;
const wait = flag('wait', '1500');
const size = flag('size', '960x540').replace('x', ',');
const common = ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${size}`, `--virtual-time-budget=${wait}`, '--user-data-dir=' + join(root, '.chrome-tmp')];
const args = mode === 'shot' ? [...common, `--screenshot=${resolve(out)}`, url] : [...common, '--dump-dom', url];

execFile(CHROME, args, { maxBuffer: 64 * 1024 * 1024, timeout: 60000 }, (err, stdout, stderr) => {
  server.close();
  if (mode === 'dom') console.log(stdout);
  else console.log(err ? 'shot failed: ' + err.message : 'saved ' + out);
  process.exit(err && mode === 'shot' ? 1 : 0);
});
