// The core the page builds with (docs/js/pipeline.js, codec.js, schematic.js), which also runs outside a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { utf8 } from '../docs/js/schematic.js';
import { shareCode, readShare, codeIn } from '../docs/js/codec.js';

const root = new URL('../', import.meta.url);

test('shared core: no browser APIs in the modules that build a base', () => {
  const files = ['pipeline', 'themes', 'plans', 'layout', 'wheel', 'build', 'floors', 'shapes', 'massing', 'stairtowers', 'colour', 'check', 'randomize', 'turn', 'schematic', 'framed', 'ghosts', 'settings', 'parts', 'rooms', 'results', 'gradients'];
  // the API in use (a name followed by . or ( or new), not the word inside a string
  const BROWSER = /\b(document|window|localStorage|sessionStorage|navigator|location|performance)\s*\.|\b(fetch|requestAnimationFrame|atob|btoa)\s*\(|\bnew\s+(TextEncoder|TextDecoder|CompressionStream|DecompressionStream|Blob|Response|Image|Worker)\b/;
  const found = [];
  for (const f of files) {
    const lines = readFileSync(new URL(`docs/js/${f}.js`, root), 'utf8').split('\n');
    lines.forEach((l, n) => { const code = l.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, "''").replace(/\/\/.*$/, ''); if (BROWSER.test(code)) found.push(`${f}.js:${n + 1}: ${l.trim().slice(0, 80)}`); });
  }
  assert.deepEqual(found, []);
});

test('share codes: written and read back, read from a whole link, and the same as raw DEFLATE made elsewhere', async () => {
  const S = { style: 'castle', seed: 123, roomNames: { 'North Hall': 'Smeltery ⚒ Süd' }, palette: { wall: { id: 'minecraft:light_blue_concrete', meta: 0 } } };
  const code = await shareCode(S);
  assert.match(code, /^[\w-]+$/);
  assert.deepEqual(await readShare(code), S);
  assert.deepEqual(await readShare(`https://example.org/Base-Generator/#p=${code}`), S);
  // a code from another DEFLATE (Node's zlib here, any other program's) reads the same
  const other = deflateRawSync(Buffer.from(JSON.stringify(S))).toString('base64url');
  assert.deepEqual(await readShare(other), S);
  assert.equal(codeIn('not a code!'), null);
  await assert.rejects(readShare('nope nope'));
});

test('exported strings: UTF-8 exactly as TextEncoder writes it', () => {
  for (const s of ['abc', 'Glowing Lab Block (meta 3)', 'ü€𝄞', 'a\ud800b', '\udc00', '\ud83d\ude00x', 'é'.repeat(300)])
    assert.deepEqual([...utf8(s)], [...new TextEncoder().encode(s)], JSON.stringify(s));
});
