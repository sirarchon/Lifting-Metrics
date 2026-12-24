// Writes the list of app files and a fingerprint of them into sw.js.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const inside = (dir) => readdirSync(root + dir, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').slice(root.length));

export function stamped() {
  const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'icons'].flatMap(inside)].sort();
  const sw = readFileSync(`${root}sw.js`, 'utf8').replaceAll('\r\n', '\n');
  const hash = createHash('sha256');
  for (const file of files) {
    const bytes = readFileSync(root + file);
    // Git may change line endings on Windows. That is not a change to the app.
    hash.update(file).update(file.endsWith('.png') ? bytes : bytes.toString('utf8').replaceAll('\r\n', '\n'));
  }
  hash.update(sw.replace(/^const (VERSION|FILES) = .*$/gm, ''));
  const list = ['./', ...files.filter((f) => f !== 'index.html')];
  return {
    current: sw,
    next: sw
      .replace(/^const VERSION = .*$/m, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`)
      .replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(list)};`),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { current, next } = stamped();
  writeFileSync(`${root}sw.js`, next);
  console.log(current === next ? 'Already up to date' : 'sw.js updated');
}
