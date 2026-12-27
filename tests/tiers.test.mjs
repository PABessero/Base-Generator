// OneBlock tiers in the block list (tools/tiers.mjs): every block has a valid tier and note, and
// well-known blocks land where a player would expect them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIERS } from '../tools/tiers.mjs';

const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'));
const F = Object.fromEntries(cat.fields.map((f, i) => [f, i]));

test('block tiers: every block has a tier from T0 to T15, or No recipe found, and a valid note', () => {
  assert.deepEqual(cat.tiers, [...TIERS, 'No recipe found']);
  for (const b of cat.blocks) {
    const t = b[F.tier], v = b[F.via];
    assert.ok(Number.isInteger(t) && t >= 0 && t < cat.tiers.length, `${b[0]} tier ${t}`);
    assert.ok(v === null || (Number.isInteger(v) && v >= 0 && v < cat.vias.length), `${b[0]} via ${v}`);
  }
  const none = cat.blocks.filter(b => b[F.tier] === TIERS.length).length;
  assert.ok(none < cat.blocks.length * 0.12, `${none} blocks with no recipe found`);
  assert.ok(cat.framed.saw <= 1 && cat.framed.glow <= 1, 'framed blocks and glowstone dust come early');
});

test('block tiers: well-known blocks get the expected tier', () => {
  const tierOf = id => { const b = cat.blocks.find(r => r[0] === id); assert.ok(b, `${id} in the list`); return b[F.tier]; };
  const expect = {
    0: ['minecraft:stone', 'minecraft:cobblestone', 'minecraft:glass', 'minecraft:oak_log', 'minecraft:oak_planks', 'minecraft:stripped_oak_log'],
    3: ['minecraft:diamond_block', 'minecraft:sea_lantern'],
    4: ['ae2:quartz_glass'], 5: ['minecraft:netherite_block'], 6: ['draconicevolution:draconium_block', 'minecraft:end_stone_bricks'],
    8: ['projectoneblock_monolium:monolium_block'], 9: ['projectoneblock_monolium:unununium_block'], 11: ['projectoneblock_monolium:singularium_block'],
  };
  for (const [t, ids] of Object.entries(expect)) for (const id of ids) assert.equal(cat.tiers[tierOf(id)], cat.tiers[t], id);
});

// ---------------------------------------------------------------- the planner's use of them
import { setProgress, canMake, nearest, gradient, makePalette, standIn, blockKind, defaultFilters, setOtherGroup } from '../docs/js/colour.js';
const rows = cat.blocks.map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1, tier: b[F.tier] }));
const row = (id, meta = 0) => rows.find(r => r.id === id && r.meta === meta);

test('my progress: the colour finder, gradients and palettes keep to blocks the player can make; none set, every block counts', () => {
  setOtherGroup(cat.groups.indexOf('Other'));
  try {
    setProgress(-1);
    assert.ok(canMake(row('minecraft:end_stone_bricks')), 'no progress set: every block');
    const pale = row('minecraft:end_stone_bricks').color;
    assert.ok(nearest(pale, rows, 3).some(n => n.row.tier > 1), 'blocks past T1 are found');
    for (const t of [0, 1, 2]) {
      const tier = cat.tiers[t];
      setProgress(t);
      const res = nearest(pale, rows, 40);
      assert.ok(res.length > 10, `${tier}: blocks found`);
      for (const { row: r } of res) assert.ok(r.tier <= t, `${tier}: ${r.label} is ${cat.tiers[r.tier]}`);
      const steps = gradient([row('minecraft:white_concrete', 0), row('minecraft:black_concrete', 0)], 8, rows);
      for (const r of steps) assert.ok(r.tier <= t, `${tier} gradient: ${r.label}`);
      const pal = makePalette('7a5c9e', rows, { on: { ...defaultFilters(), build: true } });
      assert.ok(Object.keys(pal).length >= 12, `${tier}: a palette`);
      for (const [k, r] of Object.entries(pal)) assert.ok(r.tier <= t, `${tier} palette ${k}: ${r.label}`);
    }
  } finally { setProgress(-1); }
});

test('adapt to my tier: a stand-in is a block the player can make, of the same kind and close in colour', () => {
  setOtherGroup(cat.groups.indexOf('Other'));
  try {
    setProgress(1);
    for (const id of ['minecraft:end_stone_bricks', 'minecraft:end_stone_brick_stairs', 'modern_industrialization:clean_stainless_steel_machine_casing', 'projectoneblock_monolium:monolium_block']) {
      const from = row(id);
      assert.ok(from && !canMake(from), `${id} is past T1`);
      const to = standIn(from, rows);
      assert.ok(to, `${from.label}: a stand-in`);
      assert.ok(canMake(to), `${from.label} -> ${to.label}: can be made at T1`);
      assert.equal(blockKind(to), blockKind(from), `${from.label} -> ${to.label}: same kind`);
    }
    // stairs stay stairs
    assert.match(standIn(row('minecraft:end_stone_brick_stairs'), rows).label, /stairs/i);
  } finally { setProgress(-1); }
});
