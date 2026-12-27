// Packs a recipe export from the game into data/oneblock-recipes.json.gz, which tools/tiers.mjs reads.
//
//   node tools/import_recipes.mjs INSTANCE_DIR
//
// INSTANCE_DIR is the pack's folder. The export in local/kubejs/export comes from /mcc_export (a KubeJS script that
// writes every recipe left after the pack's own changes), the OneBlock's drops from config/projectoneblock/tiers.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = process.argv[2];
if (!dir) { console.error('node tools/import_recipes.mjs INSTANCE_DIR'); process.exit(1); }
const read = p => JSON.parse(readFileSync(p, 'utf8')), ex = join(dir, 'local/kubejs/export'), td = join(dir, 'config/projectoneblock/tiers');
const recipes = readdirSync(ex).filter(f => /^mcc_recipes_\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(12)) - parseInt(b.slice(12))).flatMap(f => read(join(ex, f)).recipes.map(r => r.json));
const { items, fluids } = read(join(ex, 'mcc_items.json')), tags = read(join(ex, 'mcc_tags.json'));
const pools = readdirSync(td).filter(f => f.endsWith('.json')).map(f => { const t = read(join(td, f)); return { tier: t.tier, drops: [...new Set([...t.entries.flatMap(e => [e.item, e.silk_touch]), ...(t.guaranteed || []).map(e => e.item)].filter(Boolean))] }; }).sort((a, b) => a.tier - b.tier);
writeFileSync(new URL('../data/oneblock-recipes.json.gz', import.meta.url), gzipSync(JSON.stringify({ items, fluids, tags, pools, recipes }), { level: 9 }));
console.log(recipes.length, 'recipes,', items.length, 'items,', pools.length, 'drop pools');
