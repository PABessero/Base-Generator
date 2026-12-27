// Builds docs/blocks.json and docs/textures.png: the block picker's list, with each block's texture and colour.
//
//   node tools/build_catalog.mjs MODS_DIR CLIENT_JAR
//
// What a block is (full, see-through, its light, its states) comes from the game: data/oneblock-blocks.jsonl.gz, written
// by tools/blockdump in a running copy of the pack. Names and textures come from the jars. Then tools/tiers.mjs adds
// the OneBlock tier at which each block can be made.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { openAssets, Models } from './lib/assets.mjs';
import { addTiers } from './tiers.mjs';

const ROOT = new URL('../', import.meta.url);
const [modsDir, clientJar] = process.argv.slice(2);
if (!clientJar) { console.error('node tools/build_catalog.mjs MODS_DIR CLIENT_JAR'); process.exit(1); }

const GROUPS = ['Concrete & colour', 'Stone & brick', 'Glass', 'Light sources', 'Metal & machines', 'Wood', 'Chisel', 'Chipped', 'Rechiseled', 'Xtones', 'Stairs, fences & bars', 'Other'];
const G = Object.fromEntries(GROUPS.map((g, i) => [g, i]));
const TRANSP = 1, APPROX = 2, PARTIAL = 4, TILE_ENTITY = 16, SIDES = 32, FALLS = 64, NO_FRAME = 128;

// left out: blocks that only work with something in them, that can't be had, or that nobody builds with
const SKIP = /^framedblocks:|^allthecompressed:.*_[2-9]x$|infested_|spawner|command_block|:(barrier|bedrock|jigsaw|structure_block|structure_void|light|end_portal_frame|reinforced_deepslate|budding_amethyst|petrified_oak_slab)$|creative|budding|^minecraft:.*shulker_box|trophy|_(head|skull)$|cake|:oneblock|seed_oneblock/;
// grass, leaves and water take their colour from the biome: a plains colour stands in
const TINT = [[/(^|:)(grass_block|short_grass|fern)|grass/, [0x91, 0xbd, 0x59]], [/birch_leaves/, [0x80, 0xa7, 0x55]], [/spruce_leaves/, [0x61, 0x99, 0x61]], [/^(minecraft|chipped|securitycraft):.*(leaves|vine)/, [0x77, 0xab, 0x2f]], [/^securitycraft:reinforced/, [0x99, 0x99, 0x99]]];

const DYE = '(white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)';
const groupOf = (r, partial, light) => {
  const [mod, name] = r.id.split(':');
  if (light >= 8) return G['Light sources'];
  if (['stairs', 'fence', 'wall', 'pane', 'ladder', 'chain'].includes(r.kind)) return G['Stairs, fences & bars'];
  if (/glass/.test(name)) return G.Glass;
  if (mod === 'chisel' || mod === 'chisel_chipped_integration') return G.Chisel;
  if (mod === 'chipped' || mod === 'create_chipped') return G.Chipped;
  if (mod === 'rechiseled') return G.Rechiseled;
  if (mod === 'xtonesreworked') return G.Xtones;
  if (r.be) return mod === 'productivetrees' || mod === 'productivebees' ? G.Other : G['Metal & machines'];
  if (/planks|_log$|_wood$|_stem$|_hyphae$|stripped|bamboo|bookshelf/.test(name)) return G.Wood;
  if (/concrete|terracotta|wool/.test(name) || mod === 'xycraft_override') return G['Concrete & colour'];
  if (/casing|sheetmetal|scaffold|coil|machine|storage|plating|_metal|metal_|girder|(iron|steel|copper|brass|gold|bronze|aluminum|lead|silver|nickel|tin|zinc|osmium|titanium|tungsten|netherite)(_block|$)|block_of|industrial/.test(name)) return G['Metal & machines'];
  if (/stone|brick|andesite|diorite|granite|deepslate|tuff|calcite|basalt|marble|limestone|quartz|sandstone|prismarine|purpur|slate|asurine|crimsite|veridium|ochrum|scoria|scorchia|tile|cobble|obsidian|abyssal|quarried|nether(rack)?/.test(name)) return G['Stone & brick'];
  return G.Other;
};

const A = openAssets(clientJar, modsDir), M = new Models(A);
const recs = gunzipSync(readFileSync(new URL('data/oneblock-blocks.jsonl.gz', ROOT))).toString('utf8').trim().split('\n').map(l => JSON.parse(l));
const tiles = [], tileOf = new Map(), credits = new Map();
const addTile = px => {
  const k = createHash('sha1').update(px).digest('base64');
  if (!tileOf.has(k)) { tileOf.set(k, tiles.length); tiles.push(px); }
  return tileOf.get(k);
};
// the layers of a side drawn over each other, biome colours applied
function paint(id, layers) {
  let out = null, guess = false;
  for (const { tex, tint } of layers) {
    const im = M.image(tex);
    if (!im) continue;
    const t = tint >= 0 ? TINT.find(([re]) => re.test(id)) : null;
    if (tint >= 0 && !t) guess = true;
    const px = Uint8Array.from(im);
    if (t) for (let i = 0; i < 1024; i += 4) for (let c = 0; c < 3; c++) px[i + c] = px[i + c] * t[1][c] / 255;
    if (!out) out = px;
    else for (let i = 0; i < 1024; i += 4) {
      const a = px[i + 3] / 255;
      for (let c = 0; c < 3; c++) out[i + c] = px[i + c] * a + out[i + c] * (1 - a);
      out[i + 3] = Math.max(out[i + 3], px[i + 3]);
    }
    const [ns, p] = tex.split(':'), jar = A.from.get(`assets/${ns}/textures/${p}.png`);
    if (!credits.has(jar)) credits.set(jar, new Set());
    credits.get(jar).add(tex);
  }
  return out && { px: out, guess };
}
const colour = px => {
  let r = 0, g = 0, b = 0, a = 0;
  for (let i = 0; i < 1024; i += 4) { const w = px[i + 3]; r += px[i] * w; g += px[i + 1] * w; b += px[i + 2] * w; a += w; }
  return a ? [r, g, b].map(c => Math.round(c / a).toString(16).padStart(2, '0')).join('') : '8a8f94';
};
const title = s => s.replace(/[_/]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

const rows = [], tops = [], states = {}, noTex = [];
for (const r of recs) {
  if (!r.item || SKIP.test(r.id)) continue;
  const full = !!r.full && !!r.shape;
  const shaped = ['stairs', 'fence', 'wall', 'pane', 'ladder', 'chain'].includes(r.kind);
  const lamp = r.light >= 10 && !r.be && /lantern|lamp|light|glow|candle/.test(r.id) && !/wall_|torch|strip/.test(r.id);
  if (!full && !shaped && !lamp && r.id !== 'minecraft:dirt_path') continue;
  const m = M.ofBlock(r.id, r.def), side = paint(r.id, M.side(m, 'north')), up = full && paint(r.id, M.side(m, 'up'));
  if (!side && r.be) continue;                             // a machine drawn by code: nothing to show for it
  if (!side) noTex.push(r.id);
  let flags = 0;
  if (r.lightBlock < 15 && !r.solidRender) flags |= TRANSP;
  if (!side || side.guess) flags |= APPROX;
  if (!full) flags |= PARTIAL;
  if (r.be) flags |= TILE_ENTITY;
  if (r.falls) flags |= FALLS;
  if (full && !r.camo && !(flags & TRANSP)) flags |= NO_FRAME;
  const tile = side ? addTile(side.px) : -1;
  if (side && up) { const t = addTile(up.px); if (t !== tile) { tops.push([r.id, 0, t]); flags |= SIDES; } }
  const name = (A.names[r.key] || title(r.id.split(':')[1])).replace(/§./g, '').replace(/%\d*\$?s/g, '').trim();
  rows.push([r.id, 0, name, groupOf(r, !full, r.light), side ? colour(side.px) : '8a8f94', flags, r.light, tile]);
  // what the export needs to know: how the block connects or turns, and default states that aren't the obvious ones
  if (r.kind && r.kind !== 'liquid') (states[r.kind] ||= []).push(r.id);
}
// blocks that share a name get their variant's id after it, so the picker can tell them apart
const seen = new Map();
for (const r of rows) seen.set(r[2], (seen.get(r[2]) || 0) + 1);
const modName = new Map([['minecraft', 'Minecraft']]);
for (const t of A.mods.values()) for (const m of t.matchAll(/modId\s*=\s*["']([^"']+)["'][\s\S]*?displayName\s*=\s*["']([^"']+)["']/g)) if (!modName.has(m[1])) modName.set(m[1], m[2]);
for (const r of rows) if (seen.get(r[2]) > 1) r[2] += ` (${modName.get(r[0].split(':')[0]) || r[0].split(':')[0]})`;
rows.sort((a, b) => a[3] - b[3] || a[2].localeCompare(b[2], 'en') || (a[0] < b[0] ? -1 : 1));

const cols = 64, png = new PNG({ width: cols * 16, height: Math.ceil(tiles.length / cols) * 16 });
tiles.forEach((px, i) => {
  const x = (i % cols) * 16, y = Math.floor(i / cols) * 16;
  for (let v = 0; v < 16; v++) for (let u = 0; u < 16; u++) for (let c = 0; c < 4; c++) png.data[((y + v) * png.width + x + u) * 4 + c] = px[(v * 16 + u) * 4 + c];
});
writeFileSync(new URL('docs/textures.png', ROOT), PNG.sync.write(png, { deflateLevel: 9 }));
const data = {
  version: 'Project OneBlock 0.1.7', groups: GROUPS, flags: { transparent: TRANSP, approx: APPROX, partial: PARTIAL, fakeglow: 8, tileEntity: TILE_ENTITY, sides: SIDES, falls: FALLS, noFrame: NO_FRAME },
  fields: ['id', 'meta', 'label', 'group', 'color', 'flags', 'light', 'tile', 'tier', 'via'], tiles: tiles.length, blocks: rows, tops, kinds: states,
};
addTiers(data);
writeFileSync(new URL('docs/blocks.json', ROOT), JSON.stringify(data));

// ---------------------------------------------------------------- texture credits
const lines = [...credits].sort((a, b) => b[1].size - a[1].size).map(([jar, set]) => {
  const n = `(${set.size} texture${set.size > 1 ? 's' : ''})`;
  if (jar === 'minecraft') return `- **Minecraft** by Mojang Studios ${n}: [minecraft.net](https://www.minecraft.net/), used under the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and [usage guidelines](https://www.minecraft.net/en-us/usage-guidelines)`;
  const t = A.mods.get(jar) || '', at = k => t.match(new RegExp(`^\\s*${k}\\s*=\\s*("""([\\s\\S]*?)"""|"([^"]*)"|'([^']*)')`, 'm')), val = k => { const m = at(k); return (m && (m[2] ?? m[3] ?? m[4]) || '').replace(/\s+/g, ' ').trim(); };
  const by = val('authors'), url = val('displayURL'), lic = val('license');
  return `- **${val('displayName') || jar}**${by ? ` by ${by}` : ''} ${n}${lic ? `, ${lic}` : ''}: ${/^https?:/.test(url) ? `[${url.replace(/^https?:\/\/(www\.)?|\/$/g, '')}](${url})` : `\`${jar}\``}`;
});
const readme = new URL('README.md', ROOT);
writeFileSync(readme, readFileSync(readme, 'utf8').replace(/(<!-- texture-credits -->\n)[\s\S]*?(<!-- \/texture-credits -->)/, (_, a, b) => a + lines.join('\n') + '\n' + b));
const count = rows.reduce((o, r) => (o[GROUPS[r[3]]] = (o[GROUPS[r[3]]] || 0) + 1, o), {});
console.log(rows.length, 'blocks;', tiles.length, 'textures;', noTex.length, 'without a texture', noTex.slice(0, +process.env.SHOW || 12).join(' '));
console.log(count);
