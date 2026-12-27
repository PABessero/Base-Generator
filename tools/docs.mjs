// Makes the page's text pages (docs/guide.html, colours.html, changelog.html, credits.html) from the .md files, so
// they can be read beside the planner wherever it is hosted: npm run docs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Marked } from 'marked';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n');
const PAGES = {
  'guide.html': () => read('GUIDE.md'), 'colours.html': () => read('COLOURS.md'), 'changelog.html': () => read('CHANGELOG.md'),
  'credits.html': () => { const s = read('README.md'); return `# Credits\n\n${s.slice(s.indexOf('## Credits') + '## Credits'.length).trim()}\n`; },
};
const LINKS = { 'GUIDE.md': 'guide.html', 'COLOURS.md': 'colours.html', 'CHANGELOG.md': 'changelog.html' };
const NAV = [['index.html', 'Planner'], ['guide.html', 'Guide'], ['colours.html', 'Colours'], ['changelog.html', "What's new"], ['credits.html', 'Credits']];
// a heading's link name, as GitHub makes it, so links between the .md files work here too
const slug = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&#39;|&quot;|&amp;/g, '').replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s/g, '-');
const STYLE = `:root{color-scheme:light dark}body{margin:0;background:light-dark(#f4f4f2,#1d2027);color:light-dark(#1b1b1b,#dde1e8);font:16px/1.6 "IBM Plex Sans",system-ui,sans-serif}
main,nav{max-width:860px;margin:0 auto;padding:0 20px}main{padding-bottom:60px}nav{display:flex;flex-wrap:wrap;gap:6px 18px;padding-top:16px}a{color:light-dark(#0b6b78,#7fd6e2)}nav a[aria-current]{color:inherit;font-weight:600;text-decoration:none}
h1,h2,h3{line-height:1.2;scroll-margin-top:12px}h2{margin-top:2em}table{border-collapse:collapse;display:block;overflow-x:auto}th,td{border:1px solid light-dark(#bbb,#3d4350);padding:5px 10px;text-align:left;vertical-align:top}
code{background:light-dark(#e4e4e0,#2a2e38);padding:1px 4px;border-radius:3px;overflow-wrap:anywhere}img{max-width:100%;height:auto}hr{border:0;border-top:1px solid light-dark(#bbb,#3d4350);margin:2em 0}li{overflow-wrap:anywhere}`;

export function pages() {
  const out = {};
  for (const [file, text] of Object.entries(PAGES)) {
    const seen = new Map(), md = new Marked({ gfm: true });
    md.use({ renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens), base = slug(html), n = seen.get(base) || 0;
        seen.set(base, n + 1);
        return `<h${depth} id="${n ? `${base}-${n}` : base}">${html}</h${depth}>\n`;
      },
      link({ href, tokens }) {
        const [path, hash] = href.split('#'), to = LINKS[path] ? LINKS[path] + (hash ? `#${hash}` : '') : /^(https?:|#)/.test(href) ? href : null;
        const html = this.parser.parseInline(tokens);
        return to ? `<a href="${to.replace(/"/g, '%22')}">${html}</a>` : html;      // (files that aren't on the page stay plain text)
      },
    } });
    const src = text().replace(/<!--[\s\S]*?-->/g, '').replace(/(src="|\]\()docs\//g, '$1');
    const title = src.match(/^# (.*)$/m)[1];
    out[file] = `<!doctype html>\n<!-- made from the .md files by tools/docs.mjs: change those, then npm run docs -->\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${STYLE}</style></head>\n<body><nav>${NAV.map(([f, t]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>\n<main>\n${md.parse(src)}</main></body></html>\n`;
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  for (const [f, html] of Object.entries(pages())) { writeFileSync(new URL(`docs/${f}`, root), html); console.log(f, html.length); }
