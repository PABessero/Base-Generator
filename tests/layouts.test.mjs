// The ready-made layouts (docs/layouts), opened by a link such as #layout=square-ring, and the pad size of a single
// room, which they use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { catalogJson, pageSettings } from './lib/plans.mjs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { problems } from '../docs/js/check.js';
import { PLAN_KEYS } from '../docs/js/themes.js';
import { FLOOR, WALL } from '../docs/js/layout.js';
import { materials, needTier } from '../docs/js/parts.js';
import { setRoomFloor } from '../docs/js/rooms.js';

const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
const dir = new URL('../docs/layouts/', import.meta.url);
const open = name => JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
// the pads of a room on the ground floor
const padsOf = (r, s) => r.model.pads.filter(p => r.plan.lays[0].sid[p.x + p.z * r.model.W] === s.id);

test('ready-made layouts: each opens as the page opens it and passes every check', () => {
  const files = readdirSync(dir).filter(f => f.endsWith('.json'));
  assert.ok(files.length);
  for (const f of files) {
    const plan = open(f), keys = PLAN_KEYS();
    assert.deepEqual(Object.keys(plan).filter(k => !keys.includes(k)), [], f);
    const S = adopt(plan), r = compute(S, cat);
    assert.deepEqual(problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric }), [], f);
    assert.ok(materials(r.model).every(([b]) => needTier(cat, b) <= 2), f);
  }
});

test('square ring: every tier has a room with four 5 × 5 spaces or more and 90 blocks of straight wall, and the power hall four 19 × 19 pads', () => {
  const r = compute(adopt(open('square-ring.json')), cat), m = r.model, l = r.plan.lays[0], { W, L } = l;
  const T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? 0 : l.type[x + z * W];
  let last = -1;
  for (const name of cat.tiers.slice(0, 16)) {
    const s = l.spaces.find(q => q.name === name), b = s.box, inside = (x, z) => T(x, z) === FLOOR && l.sid[x + z * W] === s.id;
    assert.ok(b.x1 - b.x0 >= 24 && b.z1 - b.z0 >= 24, name);
    const pads = padsOf(r, s);
    assert.ok(pads.length >= 4 && pads.every(p => p.w === 5 && p.l === 5), `${name}: ${pads.length} pads`);
    let wall = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let a = dx ? b.x0 : b.z0; a <= (dx ? b.x1 : b.z1); a++) for (let c = dx ? b.z0 : b.x0, run = 0; c <= (dx ? b.z1 : b.x1) + 1; c++) {
      const [x, z] = dx ? [a, c] : [c, a];
      if (inside(x, z) && T(x + dx, z + dz) === WALL) run++;
      else { if (run >= 5) wall += run; run = 0; }
    }
    assert.ok(wall >= 90, `${name}: ${wall} blocks of wall`);
    const turn = (Math.atan2(b.x0 + b.x1 - W + 1, -(b.z0 + b.z1 - L + 1)) + 2 * Math.PI) % (2 * Math.PI);
    assert.ok(turn > last, `${name} follows clockwise`);
    last = turn;
  }
  const power = padsOf(r, l.spaces.find(q => q.name === 'Power'));
  assert.equal(power.length, 4);
  for (const p of power) {
    assert.deepEqual([p.w, p.l], [19, 19]);
    for (let y = 1; y <= 18; y++) for (let z = p.z; z < p.z + p.l; z++) for (let x = p.x; x < p.x + p.w; x++) assert.ok(!m.vox[x + W * (z + L * (p.y + y))], 'clear above the pad');
  }
});

test('a floor design set for one room, with its own pad size, is the one built there', () => {
  const S = adopt({ style: 'grid', rooms: 4, width: 72, length: 72, floorStyle: 'plain' }), rooms = compute(S, cat).plan.lays[0].spaces.filter(s => s.kind === 'room' && s.area);
  assert.equal(compute(S, cat).model.pads.length, 0);
  setRoomFloor(S, 0, rooms[0].name, 'pads:3');
  const r = compute(S, cat);
  assert.ok(r.model.pads.length > 1);
  assert.equal(padsOf(r, rooms[0]).length, r.model.pads.length);
  assert.ok(r.model.pads.every(p => p.w <= 4 && p.l <= 4));
});
