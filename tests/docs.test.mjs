// The text pages beside the planner (tools/docs.mjs): made from the .md files, and every link between them leads somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pages } from '../tools/docs.mjs';

const docs = new URL('../docs/', import.meta.url);

test('the text pages are up to date with the guide, the colour how-to, the changelog and the credits (run npm run docs)', () => {
  const made = pages(), html = { ...made, 'index.html': readFileSync(new URL('index.html', docs), 'utf8') };
  for (const [f, text] of Object.entries(made)) assert.equal(readFileSync(new URL(f, docs), 'utf8').replace(/\r\n/g, '\n'), text, `docs/${f} is old`);
  for (const [f, text] of Object.entries(html)) for (const [, href] of text.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (/^(https?|data):|^\$|^js\//.test(href)) continue;
    const [path, hash] = href.split('#'), to = path || f;
    assert.ok(existsSync(new URL(to, docs)), `${f}: ${href}`);
    if (hash && made[to]) assert.ok(made[to].includes(`id="${hash}"`), `${f}: ${href} leads to a heading`);
  }
});
