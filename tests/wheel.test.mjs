// The tier wheel (wheel.js): a round platform with a wedge for each OneBlock tier, 5 × 5 spaces, machine floors and
// a power area. It is not one of layout.js's STYLES, so the tests that go through every style don't build it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogJson, pageSettings, lcg } from './lib/plans.mjs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { problems } from '../docs/js/check.js';
import { resultNotes } from '../docs/js/results.js';
import { wheelPlan, wheelText, TIER_COLOURS, TIERS } from '../docs/js/wheel.js';
import { FLOOR, STYLES, ALL_STYLES, MAX_PLOT } from '../docs/js/layout.js';
import { form } from '../docs/js/settings.js';
import { partGroups, materials } from '../docs/js/parts.js';
import { roomRows, setRoomBlock, renameRoom } from '../docs/js/rooms.js';
import { turnModel } from '../docs/js/turn.js';
import { structureNBT, spongeNBT } from '../docs/js/schematic.js';

const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
const wheel = o => adopt({ style: 'wheel', ...o });
const SIZES = [{}, { wheelPads: 1, wheelMachines: 5, wheelPower: 41 }, { wheelPads: 2, wheelRail: false }, { wheelPads: 3, wheelPower: 56, wheelColours: 'theme', preset: 'Timber hall' },
  { wheelPads: 6, perRoom: false }, { wheelPads: 8, wheelMachines: 30, wheelPower: 141 }];

test('tier wheel: every tier has its 5 × 5 spaces inside its own wedge, 3 blocks or more apart, and the power plots fit', () => {
  for (const o of SIZES) {
    const S = wheel(o), { plan, model: m, stats } = compute(S, cat), lay = plan.lays[0], w = lay.wheel, where = JSON.stringify(o);
    assert.deepEqual(problems(plan.lays, m, stats), [], where);
    assert.equal(m.W, w.size); assert.equal(m.L, w.size); assert.ok(m.W <= MAX_PLOT);
    assert.equal(w.pads.length, TIERS);
    const at = (x, z) => x + w.radius + (z + w.radius) * m.W, all = [];
    w.pads.forEach((l, t) => {
      assert.equal(l.length, S.wheelPads, `${where}: T${t}`);
      for (const [x, z] of l) {
        for (const [u, v] of all) assert.ok(Math.max(Math.abs(u - x), Math.abs(v - z)) >= 8, `${where}: T${t}'s spaces are 3 apart`);
        all.push([x, z]);
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) {
          const i = at(x + u, z + v);
          assert.equal(lay.type[i], FLOOR); assert.equal(lay.sid[i], t, `${where}: T${t}'s space is in its wedge`);
          assert.ok(m.vox[i] && !m.vox[i + m.W * m.L], `${where}: floor below and nothing on it`);
        }
      }
    });
    for (const p of w.plots) for (const [u, v] of [[0, 0], [p.side - 1, 0], [0, p.side - 1], [p.side - 1, p.side - 1]])
      assert.equal(lay.spaces[lay.sid[at(p.x + u, p.z + v)]].name, 'Power', where);
  }
  // the largest Mekanism fission reactor and induction matrix are 18 × 18
  assert.ok(wheelPlan(wheel()).plots[0].side >= 18);
});

test('tier wheel: the wedges run clockwise from the north in the tiers\' colours, all in blocks each tier has', () => {
  const S = wheel(), { plan, model: m } = compute(S, cat), lay = plan.lays[0], R = lay.wheel.radius;
  for (let t = 0; t < TIERS; t++) {
    const a = (t + 0.5) * 2 * Math.PI / TIERS, r = R - 0.5, i = Math.round(R + r * Math.sin(a)) + Math.round(R - r * Math.cos(a)) * m.W;
    assert.equal(m.pal[m.vox[i]].id, TIER_COLOURS[t][1], `T${t} on the rim`);
    assert.ok(cat.byKey.get(`${TIER_COLOURS[t][1]}|0`).tier <= t, `T${t}'s block can be made by then`);
    assert.equal(lay.spaces[t].name, cat.tiers[t]);
  }
  assert.equal(new Set(TIER_COLOURS.map(c => c[1])).size, TIERS);
});

test('tier wheel: the railing goes all the way round but for the ticked entrances, and can be left out', () => {
  const rails = S => { const { model: m } = compute(S, cat), up = m.vox.subarray(m.W * m.L); return { m, up, n: up.reduce((a, v) => a + !!v, 0) }; };
  const shut = rails(wheel({ entrances: [] })), open = rails(wheel({ entrances: ['N', 'E'] }));
  assert.equal(shut.n - open.n, 10);
  assert.equal(rails(wheel({ wheelRail: false })).n, 0);
  // from the centre, walking never leaves the platform
  const { m, up } = shut, W = m.W, seen = new Uint8Array(W * W), q = [(W >> 1) * (W + 1)];
  seen[q[0]] = 1;
  while (q.length) {
    const i = q.pop(), x = i % W, z = (i / W) | 0;
    assert.ok(x > 0 && z > 0 && x < W - 1 && z < W - 1 && m.vox[i], 'the railing has no hole');
    for (const j of [i - 1, i + 1, i - W, i + W]) if (!seen[j] && !up[j]) { seen[j] = 1; q.push(j); }
  }
});

test('tier wheel: with a progress set it uses only blocks the player can make', () => {
  for (const progress of [cat.tiers[0], cat.tiers[1], cat.tiers[3]]) {
    const S = wheel({ progress, floorLights: false, autoLight: false }), p = cat.tiers.indexOf(progress);
    const late = materials(compute(S, cat).model).filter(([b]) => (b.tier ?? 0) > p && b.id !== S.palette.rail.id).map(([b]) => b.id);
    assert.deepEqual(late, [], progress);
  }
});

test('tier wheel: its own settings show, those of buildings are hidden, and the notes and lists fit it', () => {
  const S = wheel(), f = form(S, cat.tiers), g = Object.fromEntries(f.panels.flatMap(p => p.groups.map(x => [x.label, x])));
  assert.equal(g['Tier wheel'].hidden, false);
  for (const k of ['Castle', 'Variation', 'Floors', 'Ceiling heights', 'Roof and defences', 'Slopes (FramedBlocks)']) assert.equal(g[k].hidden, true, k);
  const shown = f.panels[0].groups.flatMap(x => x.items).filter(i => !i.hidden && i.key && i.type !== 'hint').map(i => i.key);
  assert.deepEqual(shown, ['style', 'wheelPads', 'wheelMachines', 'wheelPower', 'wheelColours', 'wheelRail', 'entrances']);
  assert.match(wheelText(S), /^\d+ blocks across\. Each tier has 4 OneBlock spaces/);
  assert.equal(form(adopt({}), cat.tiers).panels[0].groups.find(x => x.id === 'wheelF').hidden, true);
  assert.deepEqual(partGroups(S).flatMap(([, rs]) => rs.map(r => r.key)), ['light']);
  assert.ok(!('wheel' in STYLES) && 'wheel' in ALL_STYLES);
  const r = compute(S, cat);
  assert.ok(!resultNotes(S, cat, r).some(n => /rooms fit/.test(n)));
  assert.equal(roomRows(S, r.plan)[0].rooms.length, TIERS + 1);
  assert.ok(roomRows(S, r.plan)[0].rooms.every(x => !x.sizable));
});

test('tier wheel: a tier renamed and recoloured under Rooms changes only its own wedge', () => {
  const S = wheel(), a = compute(S, cat), name = cat.tiers[4];
  setRoomBlock(S, 0, name, 'accent', { id: 'minecraft:diamond_block', meta: 0 });
  renameRoom(S, 0, name, name, 'Gems');
  const b = compute(S, cat), sid = b.plan.lays[0].sid;
  assert.equal(b.plan.lays[0].spaces[4].name, 'Gems');
  const ids = (r, i) => r.model.pal[r.model.vox[i]]?.id;
  let n = 0;
  for (let i = 0; i < sid.length; i++) if (ids(a, i) !== ids(b, i)) { assert.equal(ids(b, i), 'minecraft:diamond_block'); n++; if (sid[i] < TIERS) assert.equal(sid[i], 4); }
  assert.ok(n > 200);
});

test('tier wheel: it exports, turns with Facing, and Randomize goes back to a building', () => {
  const S = wheel({ wheelPads: 2 }), m = compute(S, cat).model, count = x => x.vox.reduce((a, v) => a + !!v, 0);
  for (const q of [0, 1, 2]) { const t = turnModel(m, q); assert.equal(count(t), count(m)); assert.ok(structureNBT(t).length > 1000 && spongeNBT(t).length > 1000); }
  const g = randomBase(S, cat, lcg(5));
  assert.ok(g.S && g.S.style in STYLES);
  const k = randomBase({ ...S, locks: ['style'] }, cat, lcg(6));
  assert.ok(k.S && k.S.style === 'wheel' && k.result.model.wheel, 'a locked tier wheel stays one');
});
