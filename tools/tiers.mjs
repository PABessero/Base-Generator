// Works out the earliest OneBlock tier at which each block can be made, and writes it into the block list.
//
//   node tools/tiers.mjs [--why ID]      redo the tiers in docs/blocks.json; --why shows the chain behind one block
//
// An item's tier is the lowest over the ways to get it: the lowest tier whose OneBlock drops it, or the cheapest of its
// recipes, where a recipe needs the highest tier among its ingredients and the machine it runs in. The recipes are the
// ones left after the pack's own changes (data/oneblock-recipes.json.gz, see tools/import_recipes.mjs); what recipes
// can't tell is in data/tier-overrides.json. It is a lower bound: it ignores quantities, power and quests.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
export const TIERS = ['Beginnings', 'Surface', 'Depths', 'Nether', 'Gemstones', 'Modded Metals', 'The End', 'Ancient', 'Monolium', 'Unununium', 'Storm', 'Singularium', 'Chaos', 'Ether', 'Stellar', 'Monolith'].map((n, i) => `T${i} ${n}`);
const NEVER = TIERS.length;                 // no way found to get it
const OUTPUT = /^(result|results|output|outputs|result_.*|output_.*|.*_outputs?|.*Outputs?|slag|secondar.*|tertiary|by_?products?|produces?|drops|primary.*)$/;
const NOT_INPUT = /^(type|group|category|icon|sound.*|transitional_item|display|flavour_text|ritual_dummy|ritual_type|pentacle_id|template_name|show_notification|residue|mode|effect.*|entity.*|spell.*|biome.*|advancement|name|id|description|entity)$/;
const title = s => s.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());

export function solve() {
  const D = JSON.parse(gunzipSync(readFileSync(new URL('data/oneblock-recipes.json.gz', ROOT))));
  const O = JSON.parse(readFileSync(new URL('data/tier-overrides.json', ROOT), 'utf8'));
  const items = new Set(D.items), skip = new RegExp(O.skip), late = O.late.map(([re, t]) => [new RegExp(re), t]), byMod = new Map();
  for (const i of D.items) { const m = i.split(':')[0]; if (!byMod.has(m)) byMod.set(m, []); byMod.get(m).push(i); }
  const recipes = [];                        // { need: [[item, ...any of], ...], out: [item], via }
  const tag = (t, fluid) => (fluid ? (D.tags.fluids?.[t] || []).map(f => `fluid:${f}`) : D.tags.items[t] || []);

  // the items one ingredient accepts, or null when it isn't an ingredient
  const accepts = v => {
    if (typeof v === 'string') return v[0] === '#' ? tag(v.slice(1)) : items.has(v) ? [v] : null;
    if (!v || typeof v !== 'object') return null;
    if (Array.isArray(v)) { const a = v.map(accepts); return a.length && a.every(Boolean) ? a.flat() : null; }
    // (an amount goes with fluids, but Modern Industrialization's items have one too)
    if (typeof v.tag === 'string') return tag(v.tag, v.type === 'fluid_tag' || ('amount' in v && !D.tags.items[v.tag]));
    if (typeof v.fluid_tag === 'string') return tag(v.fluid_tag, true);
    // Mystical Agriculture grows a material from itself: its seeds need what they are named after
    if (v.component === 'material' && typeof v.crop === 'string') {
      const c = v.crop.split(':')[1], a = ['ingots', 'gems', 'dusts'].flatMap(k => D.tags.items[`c:${k}/${c}`] || []);
      return a.length ? a : D.items.filter(i => i.endsWith(`:${c}`) || i.endsWith(`:${c}_ingot`));
    }
    if (typeof v.chemical === 'string') return [`fluid:${v.chemical}`];
    if (typeof v.fluid === 'string') return v.fluid[0] === '#' ? tag(v.fluid.slice(1), true) : [`fluid:${v.fluid}`];
    for (const k of ['item', 'items', 'id', 'ingredient', 'children', 'base', 'block', 'stack']) if (v[k] != null && typeof v[k] !== 'boolean') { const a = accepts(v[k]); if (a) return a; }
    return null;
  };
  const needs = (v, all, out) => {
    if (Array.isArray(v) && all) { for (const x of v) needs(x, false, out); return; }
    const a = accepts(v);
    if (a) { out.push(a); return; }
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'pattern' && !NOT_INPUT.test(k)) needs(x, true, out);
  };
  const makes = (v, out) => {
    if (typeof v === 'string') { if (items.has(v)) out.push(v); return; }
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) makes(x, out); return; }
    if (typeof v.chemical === 'string') { out.push(`fluid:${v.chemical}`); return; }
    if (typeof v.fluid === 'string') { out.push(`fluid:${v.fluid}`); return; }
    if (typeof v.id === 'string') { out.push(items.has(v.id) ? v.id : `fluid:${v.id}`); return; }
    if (typeof v.tag === 'string') { const t = tag(v.tag); if (t.length) out.push(t[0]); return; }
    for (const x of Object.values(v)) makes(x, out);
  };
  const machines = new Map();
  const machine = type => {
    if (!machines.has(type)) {
      const [ns, p] = type.split(':'), stem = p.split('/').pop().replace(/(ing|ion|or|er)$/, '');
      const craft = /^crafting|^shape|shaped|shapeless|_craft|^dye$|upgrade|^kubejs/.test(p) || ns === 'kubejs';
      const list = O.machines[type] || (craft || stem.length < 4 ? [] : (byMod.get(ns) || []).filter(i => i.split(':')[1].includes(stem) && !/upgrade|module|catalyst|plan|part|overlay/.test(i)));
      machines.set(type, list);
    }
    return machines.get(type);
  };
  for (const r of D.recipes) {
    if (skip.test(r.type)) continue;
    const need = [], out = [];
    if (r.type === 'chipped:workbench') continue;
    for (const [k, v] of Object.entries(r)) {
      if (k === 'pattern' && typeof v === 'object' && !Array.isArray(v)) { for (const x of Object.values(v.key || {})) needs(x, false, need); continue; }
      if (OUTPUT.test(k)) makes(v, out);
      else if (k !== 'pattern' && !NOT_INPUT.test(k)) needs(v, /^(ingredients|.*inputs?|pedestalItems|sequence|additives|spirits|requirements|items|extra.*|key)$/i.test(k) && Array.isArray(v), need);
    }
    if (!out.length) continue;
    const m = machine(r.type);
    if (m.length) need.push(m);
    const own = new Set(out);
    const p = r.type.split(':')[1].split('/').pop();
    recipes.push({ need: need, out: [...own], via: /^crafting|^shape|_shape|shaped|shapeless/.test(p) || r.type.startsWith('kubejs') ? 'Crafting' : title(p), type: r.type, floor: late.find(([re]) => re.test(r.type))?.[1] || 0 });
  }
  // blocks that turn into each other at a Chipped workbench or with a Rechiseled chisel
  const family = (list, tool, via) => { const hub = `family:${via}:${list[0]}`; recipes.push({ need: [list, [tool]], out: [hub], via }, { need: [[hub]], out: list, via }); };
  for (const r of D.recipes) if (r.type === 'chipped:workbench') for (const i of r.ingredients) if (i.tag && !/unobtainable/.test(i.tag)) { const t = tag(i.tag); if (t.length > 1) family(t, 'chipped:mason_table', 'Chipped workbench'); }
  for (const [t, list] of Object.entries(D.tags.items)) if (t.startsWith('rechiseled:') && !/chisel$/.test(t) && list.length > 1) family([...list, ...(items.has(`minecraft:${t.slice(11)}`) ? [`minecraft:${t.slice(11)}`] : [])], 'rechiseled:chisel', 'Rechiseled chisel');
  for (const i of D.items) for (const [made, from, via] of O.world) {
    const re = new RegExp(made);
    if (!re.test(i)) continue;
    const f = i.replace(re, from);
    if (f !== i && items.has(f)) recipes.push({ need: via === 'Chisel' ? [[f], ['chisel:chisel', 'chisel:iron_chisel']] : [[f]], out: [i], via });
  }

  // settle items tier by tier; a recipe fires once each of its slots has one settled item
  const tier = new Map(), why = new Map(), queue = Array.from({ length: NEVER + 1 }, () => []);
  const give = (i, t, w) => { if (!tier.has(i)) queue[t].push([i, w]); };
  const made = new Set(recipes.flatMap(r => r.out));
  const users = new Map();
  for (const r of recipes) {
    // a fluid or chemical the recipes don't explain doesn't hold a recipe back
    r.need = r.need.filter(a => !(a.length && a.every(x => x.startsWith('fluid:') && !made.has(x) && !O.raw.some(([re]) => new RegExp(re).test(x)))));
    r.left = r.need.length; r.at = 0;
    r.need.forEach((a, s) => { for (const x of new Set(a)) { if (!users.has(x)) users.set(x, []); users.get(x).push([r, s]); } });
    r.met = new Array(r.need.length).fill(null);
  }
  for (const p of D.pools) for (const i of p.drops) give(i, Math.max(0, p.tier), { via: p.tier < 0 ? 'Seed OneBlock' : `Tier ${p.tier} OneBlock` });
  for (const i of [...D.items, ...D.fluids.map(f => `fluid:${f}`)]) for (const [re, t, note] of O.raw) if (new RegExp(re).test(i)) { give(i, t, { via: note }); break; }
  // a recipe with no readable ingredient says nothing, so it never fires
  for (let t = 0; t < NEVER; t++) for (let q = 0; q < queue[t].length; q++) {
    const [i, w] = queue[t][q];
    if (tier.has(i)) continue;
    tier.set(i, t); why.set(i, w);
    for (const [r, s] of users.get(i) || []) {
      if (r.met[s]) continue;
      r.met[s] = i;
      if (!--r.left) for (const o of r.out) give(o, Math.max(t, r.floor || 0), { via: r.via, type: r.type, from: r.met });
    }
  }
  return { tier, why };
}

export function addTiers(data, solved = solve()) {
  const vias = [''], at = new Map([['', 0]]);
  data.tiers = [...TIERS, 'No recipe found'];
  for (const r of data.blocks) {
    const t = solved.tier.get(r[0]) ?? NEVER, v = solved.why.get(r[0])?.via || '';
    if (!at.has(v)) { at.set(v, vias.length); vias.push(v); }
    r[8] = t; r[9] = at.get(v);
  }
  data.vias = vias;
  data.framed = { saw: solved.tier.get('framedblocks:framing_saw') ?? NEVER, glow: solved.tier.get('minecraft:glowstone_dust') ?? NEVER };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const f = new URL('docs/blocks.json', ROOT), data = JSON.parse(readFileSync(f, 'utf8')), s = solve(), k = process.argv.indexOf('--why');
  if (k > 0) {
    const seen = new Set(), show = (i, d) => {
      const w = s.why.get(i), t = s.tier.get(i);
      console.log(`${'  '.repeat(d)}${i}: ${t == null ? 'no way found' : TIERS[t]}${w ? ` (${w.via}${w.type ? `, ${w.type}` : ''})` : ''}`);
      if (w?.from && !seen.has(i) && d < 12) { seen.add(i); for (const x of new Set(w.from)) if (s.tier.get(x) === t) show(x, d + 1); }
    };
    show(process.argv[k + 1], 0);
  } else {
    addTiers(data, s);
    writeFileSync(f, JSON.stringify(data));
    const n = data.tiers.map(() => 0); for (const r of data.blocks) n[r[8]]++;
    console.log(data.tiers.map((t, i) => `${t}: ${n[i]}`).join('\n'));
  }
}
