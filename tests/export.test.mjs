// The files the page exports (docs/js/schematic.js, framed.js), read back: block states as Minecraft 1.21.1 names
// them, FramedBlocks pieces with the same solid part as the planner's shapes, and the block each piece looks like.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { structureNBT, spongeNBT, setblockCommands, blockState, stateText, setKinds, DATA_VERSION } from '../docs/js/schematic.js';
import { framedShape, framedState, isFramed } from '../docs/js/framed.js';
import { SHAPE, solidAt } from '../docs/js/shapes.js';
import { computeLight } from '../docs/js/build.js';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { turnModel } from '../docs/js/turn.js';
import { readNBT } from '../tools/lib/nbt.mjs';
import { catalogJson, mixedPlans, pageSettings } from './lib/plans.mjs';

const json = catalogJson(), cat = catalogFrom(json);
const model = (W, H, L, blocks) => {
  const pal = [null], vox = new Uint16Array(W * H * L);
  for (const [x, y, z, p] of blocks) vox[x + W * (z + L * y)] = pal.push(p) - 1;
  return { W, L, H, vox, pal, floorY: 0 };
};
const b = (id, meta = 0, extra = {}) => ({ id, meta, flags: 0, light: 0, ...extra });

test('export: every sloped shape, in every orientation, is a framed block with the same solid part in the game', () => {
  // tests/data/framed-shapes.json: each framed state sampled at 8 x 8 x 8 points, in the game (tools/blockdump)
  const seen = JSON.parse(readFileSync(new URL('./data/framed-shapes.json', import.meta.url), 'utf8'));
  // how the sample names a state: the piece, then its properties
  const name = ({ name, props }) => `${name.replace('framedblocks:framed_', '')} ${Object.values(props).join(' ')}`;
  let n = 0;
  for (const shape of Object.values(SHAPE)) for (let side = 0; side < (shape === SHAPE.slab ? 2 : 6); side++) for (let turn = 0; turn < 4; turn++) {   // (slabs only lie flat)
    const p = { id: 'minecraft:stone', shape, side, turn }, mine = name(framedShape(p));
    assert.ok(seen[mine], `${mine} was sampled`);
    const want = [];
    for (let y = 0; y < 8; y++) for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) want.push(solidAt(p, (x + 0.5) / 8 - 0.5, (y + 0.5) / 8 - 0.5, (z + 0.5) / 8 - 0.5));
    // (the game's collision boxes are stepped, so points along the slope differ: of all the piece's states, the one
    // exported is the nearest, with no other as near)
    const off = bits => want.reduce((k, v, i) => k + (v !== !!((parseInt(bits[i >> 2], 16) >> (3 - (i & 3))) & 1)), 0), own = off(seen[mine]);
    assert.ok(own <= 128, `shape ${shape} side ${side} turn ${turn}: ${own} of 512 points differ`);
    for (const [k, bits] of Object.entries(seen)) if (k !== mine && k.split(' ')[0] === mine.split(' ')[0] && bits !== seen[mine]) assert.ok(off(bits) > own, `shape ${shape} side ${side} turn ${turn}: ${k} fits better than ${mine}`);
    n++;
  }
  assert.ok(n > 100);
});

test('export: stairs, ladders, logs, fences, panes, walls and leaves get the block states the game would give them', () => {
  const text = (p, near = {}) => stateText(blockState(p, (x, y, z) => near[`${x},${y},${z}`] || null));
  const S = m => b('minecraft:quartz_stairs', m), stone = b('minecraft:stone');
  assert.equal(text(S(0)), 'minecraft:quartz_stairs[facing=east,half=bottom,shape=straight]');
  assert.equal(text(S(7)), 'minecraft:quartz_stairs[facing=north,half=top,shape=straight]');
  // corners: a stair rising east, with one rising north in front of it or behind it
  assert.match(text(S(0), { '1,0,0': S(3) }), /shape=outer_left/);
  assert.match(text(S(0), { '1,0,0': S(2) }), /shape=outer_right/);
  assert.match(text(S(0), { '-1,0,0': S(3) }), /shape=inner_left/);
  assert.match(text(S(0), { '-1,0,0': S(2) }), /shape=inner_right/);
  assert.match(text(S(0), { '1,0,0': S(7) }), /shape=straight/, 'an upside-down stair makes no corner');
  for (const [m, f] of [[2, 'north'], [3, 'south'], [4, 'west'], [5, 'east']]) assert.equal(text(b('minecraft:ladder', m)), `minecraft:ladder[facing=${f}]`);
  for (const [m, a] of [[0, 'y'], [4, 'x'], [8, 'z']]) assert.equal(text(b('minecraft:oak_log', m)), `minecraft:oak_log[axis=${a}]`);
  assert.equal(text(b('minecraft:oak_leaves')), 'minecraft:oak_leaves[persistent=true]');
  assert.equal(text(stone), 'minecraft:stone');
  const fence = b('minecraft:oak_fence');
  assert.equal(text(fence, { '1,0,0': fence, '0,0,1': stone, '-1,0,0': b('minecraft:oak_leaves') }), 'minecraft:oak_fence[east=true,north=false,south=true,west=false]');
  const pane = b('minecraft:glass_pane');
  assert.equal(text(pane, { '1,0,0': pane, '-1,0,0': stone }), 'minecraft:glass_pane[east=true,north=false,south=false,west=true]');
  const wall = b('minecraft:cobblestone_wall');
  assert.equal(text(wall, { '1,0,0': wall, '-1,0,0': wall }), 'minecraft:cobblestone_wall[east=low,north=none,south=none,up=false,west=low]');
  assert.equal(text(wall, { '1,0,0': wall }), 'minecraft:cobblestone_wall[east=low,north=none,south=none,up=true,west=none]');
  assert.equal(text(wall, { '1,0,0': wall, '-1,0,0': wall, '0,1,0': stone }), 'minecraft:cobblestone_wall[east=tall,north=none,south=none,up=false,west=tall]');
});

test('export: a framed block is lit when it, or the block it looks like, gives light', () => {
  const lit = p => framedState(p).props.glowing === 'true', slope = { shape: SHAPE.roof, side: 0, turn: 0 };
  assert.ok(!lit(b('minecraft:stone', 0, slope)));
  assert.ok(lit(b('minecraft:stone', 0, { ...slope, glow: true })) && lit(b('minecraft:stone', 0, { glow: true })));
  assert.ok(lit(b('minecraft:glowstone', 0, { ...slope, light: 15 })), 'a slope that looks like a lamp');
  // the pieces that have no `solid` in the game don't get one
  for (const shape of Object.values(SHAPE)) assert.equal('solid' in framedState(b('minecraft:stone', 0, { shape, side: 0, turn: 0 })).props, shape !== SHAPE.bevelOuter && shape !== SHAPE.pillar, `shape ${shape}`);
});

test('light: slopes and stairs let light through their open sides only, as in the game', () => {
  // a closed row of three cells: a lamp, the block tested, air
  const past = p => {
    const stone = b('minecraft:stone'), cells = [];
    for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) for (let x = 0; x < 5; x++) cells.push([x, y, z, stone]);
    const at = (x, q) => { cells.find(c => c[0] === x && c[1] === 1 && c[2] === 1)[3] = q; };
    at(1, b('minecraft:glowstone', 0, { light: 15 })); at(2, p);
    const m = model(5, 3, 3, cells.filter(c => c[3] && !(c[0] === 3 && c[1] === 1 && c[2] === 1)));
    return computeLight(m)[3 + 5 * (1 + 3 * 1)];
  };
  const slope = (side, turn, extra) => b('minecraft:stone', 0, { flags: 5, shape: SHAPE.roof, side, turn, ...extra });
  const faces = (side, turn) => ['west', 'east'].includes(framedState(slope(side, turn)).props.facing);
  assert.equal(past(null), 13); assert.equal(past(b('minecraft:glass', 0, { flags: 1 })), 13);
  let open = 0, shut = 0;
  for (let turn = 0; turn < 4; turn++) {            // the four slopes that lie on the floor: two have their back to the row
    const lit = past(slope(0, turn));
    assert.equal(lit, faces(0, turn) ? 0 : 13, `turn ${turn}`); lit ? open++ : shut++;
    assert.equal(past(slope(0, turn, { glow: true })), 14, 'a lit slope is a lamp itself');
  }
  assert.deepEqual([open, shut], [2, 2]);
  for (const [meta, want] of [[0, 0], [1, 0], [2, 13], [3, 13], [4, 0], [6, 13]]) assert.equal(past(b('minecraft:oak_stairs', meta, { flags: 5 })), want, `stairs ${meta}`);
});

test('export: a sloped or glowing block is a framed block that keeps the block it looks like, in all three exports', () => {
  const m = model(2, 1, 2, [[0, 0, 0, b('minecraft:stone')], [1, 0, 0, b('minecraft:white_concrete', 0, { shape: SHAPE.roof, side: 0, turn: 0 })], [0, 0, 1, b('minecraft:gray_concrete', 0, { glow: true })]]);
  const { value: s } = readNBT(Buffer.from(structureNBT(m)));
  assert.equal(s.DataVersion, DATA_VERSION); assert.deepEqual(s.size, [2, 1, 2]);
  const at = new Map(s.blocks.map(q => [q.pos.join(), q]));
  assert.equal(s.blocks.length, 3, 'air is left out');
  assert.equal(s.palette[at.get('0,0,0').state].Name, 'minecraft:stone'); assert.equal(at.get('0,0,0').nbt, undefined);
  assert.deepEqual(s.palette[at.get('1,0,0').state], { Name: 'framedblocks:framed_slope', Properties: { facing: 'south', type: 'bottom', solid: 'true' } });
  assert.deepEqual(at.get('1,0,0').nbt.camo, { type: 'framedblocks:block', state: { Name: 'minecraft:white_concrete' } });
  assert.equal(at.get('1,0,0').nbt.glowing, 0);
  assert.equal(at.get('0,0,1').nbt.glowing, 1); assert.equal(at.get('0,0,1').nbt.id, 'framedblocks:framed_tile');
  assert.equal(s.palette[at.get('0,0,1').state].Name, 'framedblocks:framed_cube');

  const { name, value: w } = readNBT(Buffer.from(spongeNBT(m)));
  assert.equal(name, 'Schematic'); assert.equal(w.Version, 2); assert.deepEqual([w.Width, w.Height, w.Length], [2, 1, 2]);
  assert.deepEqual([...w.Offset], [0, -1, 0], 'pasted, the main floor takes the place of the block underfoot');
  const names = Object.fromEntries(Object.entries(w.Palette).map(([k, i]) => [i, k]));
  assert.deepEqual([...w.BlockData].map(i => names[i]), ['minecraft:stone', 'framedblocks:framed_slope[facing=south,solid=true,type=bottom]', 'framedblocks:framed_cube[glowing=true,solid=true]', 'minecraft:air']);
  assert.equal(w.PaletteMax, Object.keys(w.Palette).length);
  assert.deepEqual(w.BlockEntities.map(e => [e.Id, [...e.Pos].join(), e.camo.state.Name]), [['framedblocks:framed_tile', '1,0,0', 'minecraft:white_concrete'], ['framedblocks:framed_tile', '0,0,1', 'minecraft:gray_concrete']]);

  assert.deepEqual(setblockCommands(m, 10, 64, -5), ['setblock 10 64 -5 minecraft:stone replace',
    'setblock 11 64 -5 framedblocks:framed_slope[facing=south,solid=true,type=bottom]{camo:{type:"framedblocks:block",state:{Name:"minecraft:white_concrete"}},glowing:0b,updated:0b} replace',
    'setblock 10 64 -4 framedblocks:framed_cube[glowing=true,solid=true]{camo:{type:"framedblocks:block",state:{Name:"minecraft:gray_concrete"}},glowing:1b,updated:0b} replace']);
});

test('export (random bases, every theme): both files hold every block of the build, all of them blocks the pack has', () => {
  setKinds(json.kinds);
  const { adopt } = pageSettings(json), themes = new Set();
  for (const plan of mixedPlans(24, json)) {
    const S = adopt(plan), m = turnModel(compute(S, cat).model, S.facing & 3), where = `${S.style} seed ${S.seed} (${S.preset})`;
    themes.add(S.preset);
    let n = 0, framed = 0;
    for (const v of m.vox) if (v) { n++; if (isFramed(m.pal[v])) framed++; }
    const { value: s } = readNBT(Buffer.from(structureNBT(m))), { value: w } = readNBT(Buffer.from(spongeNBT(m)));
    assert.equal(s.blocks.length, n, `${where}: every block`);
    assert.equal(s.blocks.filter(q => q.nbt).length, framed, `${where}: what each framed block looks like`);
    assert.equal(w.BlockEntities.length, framed);
    const known = id => id.startsWith('framedblocks:') || id === 'minecraft:water' || cat.byKey.has(`${id}|0`);
    for (const p of m.pal) if (p?.shape === SHAPE.slab) assert.ok((p.side | 0) < 2, `${where}: slabs lie flat`);
    for (const p of s.palette) assert.ok(known(p.Name), `${where}: ${p.Name}`);
    for (const q of s.blocks) if (q.nbt) assert.ok(known(q.nbt.camo.state.Name), `${where}: ${q.nbt.camo.state.Name}`);
    let air = 0, cells = 0;
    for (let i = 0; i < w.BlockData.length; cells++) { let v = 0, k = 0, c; do { c = w.BlockData[i++] & 255; v |= (c & 127) << k; k += 7; } while (c > 127); if (!v) air++; }
    assert.equal(cells, m.W * m.H * m.L, where); assert.equal(cells - air, n, where);
  }
  assert.ok(themes.size > 8, `${themes.size} themes`);
});
